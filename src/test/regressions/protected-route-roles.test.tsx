import "../mocks/supabase";

import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Route, Routes, useLocation } from "react-router-dom";

import { renderWithTestRouter } from "../utils/renderWithTestRouter";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import type { AppRole } from "@/hooks/useAuth";

/**
 * E134 — proteção de rotas por papel com o ProtectedRoute REAL (sem o mock
 * global de `../mocks/auth`, que troca o componente por um passthrough).
 *
 * O único dublê é o hook `useAuth`: o contexto do AuthProvider depende de
 * sessão do Supabase, então controlamos apenas o que o componente consome.
 */
type AuthState = {
  user: { id: string } | null;
  loading: boolean;
  roles: AppRole[];
  rolesLoaded: boolean;
  loadError: boolean;
};

const { authState, refreshProfile } = vi.hoisted(() => ({
  authState: {
    user: null as { id: string } | null,
    loading: false,
    roles: [] as AppRole[],
    rolesLoaded: true,
    loadError: false,
  },
  refreshProfile: vi.fn(async () => {}),
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    ...authState,
    session: authState.user ? { user: authState.user } : null,
    profile: null,
    signOut: vi.fn(async () => {}),
    hasRole: (role: AppRole) => authState.roles.includes(role),
    refreshProfile,
  }),
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() },
}));

function setAuth(state: Partial<AuthState>) {
  Object.assign(authState, state);
}

function LocationProbe() {
  const location = useLocation();
  return (
    <div data-testid="probe-pathname" data-pathname={location.pathname}>
      {location.pathname}
    </div>
  );
}

function FromProbe() {
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? "";
  return <div data-testid="probe-from">{from}</div>;
}

function renderGuarded(path: string, requiredRole?: AppRole, initialPath = path) {
  return renderWithTestRouter(
    <Routes>
      <Route
        path="/auth"
        element={
          <div>
            <h1>Auth</h1>
            <FromProbe />
            <LocationProbe />
          </div>
        }
      />
      <Route path="/" element={<div data-testid="home">Home</div>} />
      <Route
        path={path}
        element={
          <ProtectedRoute requiredRole={requiredRole}>
            <h1>Conteúdo protegido</h1>
          </ProtectedRoute>
        }
      />
    </Routes>,
    { route: initialPath },
  );
}

const ADMIN_STATE: AuthState = {
  user: { id: "u-admin" },
  loading: false,
  roles: ["admin"],
  rolesLoaded: true,
  loadError: false,
};

const COLABORADOR_STATE: AuthState = {
  user: { id: "u-colab" },
  loading: false,
  roles: ["colaborador"],
  rolesLoaded: true,
  loadError: false,
};

beforeEach(() => {
  setAuth({
    user: null,
    loading: false,
    roles: [],
    rolesLoaded: true,
    loadError: false,
  });
  refreshProfile.mockClear();
});

describe("ProtectedRoute real: sessão e atraso do carregamento", () => {
  it("sem sessão redireciona para /auth e preserva o caminho original", async () => {
    const { findByText, getByTestId, queryByText } = renderGuarded(
      "/metas/*",
      undefined,
      "/metas/123",
    );

    await findByText("Auth");
    expect(queryByText("Conteúdo protegido")).toBeNull();
    expect(getByTestId("probe-pathname").dataset.pathname).toBe("/auth");
    expect(getByTestId("probe-from").textContent).toBe("/metas/123");
  });

  it("enquanto loading=true mostra skeleton e não decide permissão", () => {
    setAuth({ ...ADMIN_STATE, loading: true });
    const { container, queryByText } = renderGuarded("/dashboard");

    expect(container.querySelector('.animate-pulse')).toBeTruthy();
    expect(queryByText("Auth")).toBeNull();
    expect(queryByText("Conteúdo protegido")).toBeNull();
  });

  it("com sessão e sem papel exigido mostra o conteúdo", async () => {
    setAuth(COLABORADOR_STATE);
    const { findByText } = renderGuarded("/dashboard");

    await findByText("Conteúdo protegido");
  });

  it("com papel exigido aguarda os papéis carregarem antes de decidir", () => {
    setAuth({ ...ADMIN_STATE, roles: [], rolesLoaded: false });
    const { container, queryByText } = renderGuarded("/status", "admin");

    expect(container.querySelector('.animate-pulse')).toBeTruthy();
    expect(queryByText("Conteúdo protegido")).toBeNull();
    expect(queryByText("Home")).toBeNull();
  });
});

describe("ProtectedRoute real: bloqueio por papel", () => {
  it("colaborador sem o papel é redirecionado para /", async () => {
    setAuth(COLABORADOR_STATE);
    const { findByTestId, queryByText } = renderGuarded("/status", "admin");

    await findByTestId("home");
    expect(queryByText("Conteúdo protegido")).toBeNull();
    expect(queryByText("Auth")).toBeNull();
  });

  it("usuário que tem o papel vê o conteúdo", async () => {
    setAuth(ADMIN_STATE);
    const { findByText } = renderGuarded("/status", "admin");

    await findByText("Conteúdo protegido");
  });

  it("falha ao carregar papéis avisa e oferece nova tentativa em vez de bloquear", async () => {
    setAuth({ ...COLABORADOR_STATE, loadError: true });
    const { findByRole, queryByText } = renderGuarded("/status", "admin");

    await findByRole("alert");
    await findByRole("button", { name: "Tentar de novo" });
    expect(queryByText("Conteúdo protegido")).toBeNull();
    expect(queryByText("Home")).toBeNull();
  });
});

/**
 * Contrato das rotas declaradas em `src/App.tsx`: toda rota `/admin/*` exige
 * papel e cada rota com `role` bloqueia quem não tem o papel.
 */
type AppRoute = { path: string; roles: AppRole[] };

function loadAppRoutes(): AppRoute[] {
  const source = readFileSync(resolve(__dirname, "../../App.tsx"), "utf8");
  const routes: AppRoute[] = [];
  const routeRe = /<Route\s+path="([^"]+)"\s+element=\{<Protected\b([^>]*)>/g;
  for (const match of source.matchAll(routeRe)) {
    const [, path, protectedProps] = match;
    const roles = [...protectedProps.matchAll(/role="(admin|gestor|colaborador)"/g)].map(
      (m) => m[1] as AppRole,
    );
    routes.push({ path, roles });
  }
  return routes;
}

const APP_ROUTES = loadAppRoutes();
const ROLE_ROUTES = APP_ROUTES.filter((r) => r.roles.length > 0);
const ADMIN_PREFIX_ROUTES = APP_ROUTES.filter((r) => r.path.startsWith("/admin"));

function materialize(path: string): string {
  return path.replace(/\/\*$/, "").replace(/:(\w+)/g, "amostra-$1");
}

describe("App.tsx: rotas protegidas por papel", () => {
  it("encontra as rotas com papel e as rotas /admin", () => {
    expect(ROLE_ROUTES.length).toBeGreaterThan(0);
    expect(ADMIN_PREFIX_ROUTES.length).toBeGreaterThan(0);
  });

  it.each(ROLE_ROUTES.map((r) => [r.path, r.roles.join(",")] as const))(
    "%s (papel %s): colaborador é bloqueado e quem tem o papel acessa",
    async (path, requiredRole) => {
      const url = materialize(path);

      setAuth(COLABORADOR_STATE);
      const bloqueado = renderGuarded(path, requiredRole as AppRole, url);
      await bloqueado.findByTestId("home");
      expect(bloqueado.queryByText("Conteúdo protegido")).toBeNull();
      bloqueado.unmount();

      setAuth({ ...ADMIN_STATE, roles: [requiredRole as AppRole] });
      const liberado = renderGuarded(path, requiredRole as AppRole, url);
      await liberado.findByText("Conteúdo protegido");
      liberado.unmount();
    },
  );

  it.each(ADMIN_PREFIX_ROUTES.map((r) => r.path))("%s exige papel", (path) => {
    const route = APP_ROUTES.find((r) => r.path === path);
    expect(route?.roles.length).toBeGreaterThan(0);
  });
});
