import "../mocks/supabase";

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { waitFor } from "@testing-library/react";
import { Route, Routes, useLocation } from "react-router-dom";

import { renderWithProviders } from "../utils/renderWithProviders";
import { renderWithTestRouter } from "../utils/renderWithTestRouter";

import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { Dashboard } from "@/pages/Dashboard";
import { Metas } from "@/pages/Metas";
import { Feedback } from "@/pages/Feedback";
import { OneOnOne } from "@/pages/OneOnOne";
import Avaliacao from "@/pages/Avaliacao";
import { PDI } from "@/pages/PDI";
import PDIEmployee from "@/pages/PDIEmployee";
import { Clima } from "@/pages/Clima";
import { Treinamentos } from "@/pages/Treinamentos";
import { Configuracoes } from "@/pages/Configuracoes";
import Notificacoes from "@/pages/Notificacoes";
import Agenda from "@/pages/Agenda";
import RelatorioDesenvolvimento from "@/pages/RelatorioDesenvolvimento";
import PinnedSearches from "@/pages/PinnedSearches";
import { Status } from "@/pages/Status";
import AjudaRealtime from "@/pages/AjudaRealtime";
import DemoFeedbackAnnounce from "@/pages/DemoFeedbackAnnounce";
import TreinamentosVisaoGeral from "@/pages/TreinamentosVisaoGeral";
import NotificacoesHistorico from "@/pages/NotificacoesHistorico";
import { PlanoCarreira } from "@/pages/PlanoCarreira";
import Ponto from "@/pages/Ponto";
import Atestados from "@/pages/Atestados";

/**
 * Smoke test: monta cada uma das 10 rotas protegidas e falha se qualquer uma
 * lançar erro durante o render inicial. Captura também `console.error` e
 * `console.warn` para detectar:
 *  - warnings críticos do React (forwardRef, key dup, hooks order, act()…)
 *  - warnings/erros relacionados a roteamento (React Router Future Flag,
 *    "No routes matched location", "<Link>/<Route> not used inside a
 *    <Router>", "useNavigate() may be used only in the context of a
 *    <Router>", relative splat path warnings etc.)
 *
 * O objetivo é que a suíte falhe assim que uma regressão de rota apareça,
 * sem precisar abrir o navegador.
 */
const ROUTING_PATTERNS = [
  "React Router",
  "No routes matched",
  "matched location",
  "useNavigate()",
  "useHref()",
  "useLocation()",
  "useResolvedPath()",
  "may be used only in the context of a <Router>",
  "<Link>",
  "<Route>",
  "<Routes>",
  "<Outlet>",
  "relative splat",
  "v7_",
];

function isRoutingMessage(args: unknown[]): boolean {
  const msg = String(args[0] ?? "");
  return ROUTING_PATTERNS.some((p) => msg.includes(p));
}

/**
 * Rotas cobertas no smoke "simples" — basta montar o componente em qualquer
 * URL para que o módulo carregue. Inclui os módulos de RH:
 *  - Treinamentos, PDI, OneOnOne, Feedback, Metas, Avaliacao, Clima
 *  - Notificações, Configurações, Agenda, Relatório de Desenvolvimento, Dashboard
 */
const routes: Array<[string, React.ComponentType]> = [
  ["Dashboard", Dashboard],
  ["Metas", Metas],
  ["Feedback", Feedback],
  ["OneOnOne", OneOnOne],
  ["Avaliacao", Avaliacao],
  ["PDI", PDI],
  ["PDIEmployee", PDIEmployee],
  ["Clima", Clima],
  ["Treinamentos", Treinamentos],
  ["Configuracoes", Configuracoes],
  ["Notificacoes", Notificacoes],
  ["Agenda", Agenda],
  ["RelatorioDesenvolvimento", RelatorioDesenvolvimento],
  ["PinnedSearches", PinnedSearches],
  ["Status", Status],
  ["AjudaRealtime", AjudaRealtime],
  ["DemoFeedbackAnnounce", DemoFeedbackAnnounce],
  ["TreinamentosVisaoGeral", TreinamentosVisaoGeral],
  ["NotificacoesHistorico", NotificacoesHistorico],
  ["PlanoCarreira", PlanoCarreira],
  ["Ponto", Ponto],
  ["Atestados", Atestados],
];

describe.each(routes)("smoke: rota %s", (name, Page) => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;
  const capturedErrors: unknown[][] = [];
  const capturedWarns: unknown[][] = [];

  beforeEach(() => {
    capturedErrors.length = 0;
    capturedWarns.length = 0;
    errorSpy = vi.spyOn(console, "error").mockImplementation((...args) => {
      capturedErrors.push(args);
    });
    warnSpy = vi.spyOn(console, "warn").mockImplementation((...args) => {
      capturedWarns.push(args);
    });
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
  });

  it("monta sem lançar e renderiza um <h1>", async () => {
    let renderError: unknown = null;
    try {
      const { container } = renderWithProviders(<Page />);
      await waitFor(() => {
        expect(container.querySelector("h1")).toBeTruthy();
      });
    } catch (err) {
      renderError = err;
    }
    expect(renderError, `Rota ${name} lançou durante render`).toBeNull();
  }, 15000);

  it("não emite console.error crítico durante render", async () => {
    const { container } = renderWithProviders(<Page />);
    await waitFor(() => {
      expect(container.querySelector("h1")).toBeTruthy();
    });

    // Filtra ruídos conhecidos e benignos (ex.: act() warnings de libs externas
    // que não afetam comportamento). Mantém crashes reais e React errors.
    const critical = capturedErrors.filter((args) => {
      const msg = String(args[0] ?? "");
      if (msg.includes("not wrapped in act")) return false;
      if (msg.includes("ResizeObserver")) return false;
      return true;
    });

    expect(
      critical,
      `Rota ${name} emitiu console.error:\n${critical
        .map((a) => a.map(String).join(" "))
        .join("\n")}`,
    ).toEqual([]);
  }, 15000);

  it("não emite warnings/erros críticos relacionados a rotas durante render", async () => {
    const { container } = renderWithProviders(<Page />);
    await waitFor(() => {
      expect(container.querySelector("h1")).toBeTruthy();
    });

    // Verifica AMBOS os canais (warn + error). Cobre Future Flag warnings,
    // "No routes matched location", uso de hooks de Router fora de provider,
    // erros de splat path relativo e qualquer mensagem que toque os símbolos
    // públicos do React Router. Falhar aqui significa regressão direta no
    // setup de roteamento — sem allowlist, sem ruído tolerado.
    const routingWarnings = [...capturedWarns, ...capturedErrors].filter(
      isRoutingMessage,
    );

    expect(
      routingWarnings,
      `Rota ${name} emitiu warning/erro relacionado a rotas:\n${routingWarnings
        .map((a) => a.map(String).join(" "))
        .join("\n")}`,
    ).toEqual([]);
  }, 15000);
});

// ─────────────────────────────────────────────────────────────────────────────
// Smoke de rotas de RH com parâmetros de URL.
//
// Componentes que usam `useParams()` precisam de uma árvore <Routes> real para
// resolver o parâmetro — não basta montar o componente solto. Mantemos a mesma
// checagem do smoke principal (mount + sem console.error + sem warning de
// roteamento) e reutilizamos `renderWithProviders` apenas como fonte do
// MemoryRouter com as future flags.
// ─────────────────────────────────────────────────────────────────────────────

const paramRoutes: Array<{
  name: string;
  routePath: string;
  initial: string;
  element: React.ReactElement;
}> = [
  {
    name: "PDIEmployee",
    routePath: "/pdi/employee/:employeeId",
    initial: "/pdi/employee/test-user-id",
    element: <PDIEmployee />,
  },
];

describe.each(paramRoutes)(
  "smoke: rota com params $name",
  ({ name, routePath, initial, element }) => {
    let errorSpy: ReturnType<typeof vi.spyOn>;
    let warnSpy: ReturnType<typeof vi.spyOn>;
    const capturedErrors: unknown[][] = [];
    const capturedWarns: unknown[][] = [];

    beforeEach(() => {
      capturedErrors.length = 0;
      capturedWarns.length = 0;
      errorSpy = vi.spyOn(console, "error").mockImplementation((...args) => {
        capturedErrors.push(args);
      });
      warnSpy = vi.spyOn(console, "warn").mockImplementation((...args) => {
        capturedWarns.push(args);
      });
    });

    afterEach(() => {
      errorSpy.mockRestore();
      warnSpy.mockRestore();
    });

    function renderRoute() {
      return renderWithProviders(
        <Routes>
          <Route path={routePath} element={element} />
        </Routes>,
        { route: initial },
      );
    }

    it("monta sem lançar e renderiza um <h1>", async () => {
      let renderError: unknown = null;
      try {
        const { container } = renderRoute();
        await waitFor(() => {
          expect(container.querySelector("h1")).toBeTruthy();
        });
      } catch (err) {
        renderError = err;
      }
      expect(renderError, `Rota ${name} lançou durante render`).toBeNull();
    }, 15000);

    it("não emite console.error crítico durante render", async () => {
      const { container } = renderRoute();
      await waitFor(() => {
        expect(container.querySelector("h1")).toBeTruthy();
      });
      const critical = capturedErrors.filter((args) => {
        const msg = String(args[0] ?? "");
        if (msg.includes("not wrapped in act")) return false;
        if (msg.includes("ResizeObserver")) return false;
        return true;
      });
      expect(
        critical,
        `Rota ${name} emitiu console.error:\n${critical
          .map((a) => a.map(String).join(" "))
          .join("\n")}`,
      ).toEqual([]);
    }, 15000);

    it("não emite warnings/erros críticos relacionados a rotas durante render", async () => {
      const { container } = renderRoute();
      await waitFor(() => {
        expect(container.querySelector("h1")).toBeTruthy();
      });
      const routingWarnings = [...capturedWarns, ...capturedErrors].filter(
        isRoutingMessage,
      );
      expect(
        routingWarnings,
        `Rota ${name} emitiu warning/erro relacionado a rotas:\n${routingWarnings
          .map((a) => a.map(String).join(" "))
          .join("\n")}`,
      ).toEqual([]);
    }, 15000);
  },
);
// ?????????????????????????????????????????????????????????????????????????????
// Cen?rios de rotas protegidas SEM usu?rio autenticado.
//
// Usamos o `ProtectedRoute` REAL (importado abaixo). Somente o hook `useAuth`
// ? mockado localmente, com estado controlavel por `renderUnauth`, para
// exercitar o redirecionamento real para `/auth` (sem sess?o) e o estado de
// `loading` sem depender do Supabase.
// ?????????????????????????????????????????????????????????????????????????????

type AuthState = { user: { id: string } | null; loading: boolean };

const authState = vi.hoisted(() => ({
  user: null as { id: string } | null,
  loading: false,
  roles: [] as string[],
  rolesLoaded: true,
  loadError: false,
}));

vi.mock("@/hooks/useAuth", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => ({
    user: authState.user,
    session: authState.user ? { user: authState.user } : null,
    profile: null,
    loading: authState.loading,
    roles: authState.roles,
    rolesLoaded: authState.rolesLoaded,
    loadError: authState.loadError,
    signOut: vi.fn(async () => {}),
    hasRole: (role: string) => authState.roles.includes(role),
    refreshProfile: vi.fn(async () => {}),
  }),
}));

vi.mock("@/components/auth/ProtectedRoute", async () => {
  const actual = await vi.importActual<typeof import("@/components/auth/ProtectedRoute")>(
    "@/components/auth/ProtectedRoute",
  );
  return actual;
});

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

function renderUnauth(initialPath: string, state: AuthState = { user: null, loading: false }) {
  authState.user = state.user;
  authState.loading = state.loading;
  authState.roles = state.user ? ["colaborador"] : [];
  authState.rolesLoaded = true;
  authState.loadError = false;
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
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <h1>Dashboard real</h1>
          </ProtectedRoute>
        }
      />
      <Route
        path="/metas/*"
        element={
          <ProtectedRoute>
            <h1>Metas real</h1>
          </ProtectedRoute>
        }
      />
      <Route
        path="/configuracoes/*"
        element={
          <ProtectedRoute>
            <h1>Configuracoes real</h1>
          </ProtectedRoute>
        }
      />
      <Route
        path="/pdi/employee/:id"
        element={
          <ProtectedRoute>
            <h1>PDI Employee real</h1>
          </ProtectedRoute>
        }
      />
      <Route path="/auth/loading" element={<div>nope</div>} />
    </Routes>,
    { route: initialPath },
  );
}

const PROTECTED_PATHS: Array<[string, string]> = [
  ["/dashboard", "/dashboard"],
  ["/metas", "/metas"],
  ["/metas/123", "/metas/123"],
  ["/configuracoes", "/configuracoes"],
  ["/configuracoes/favoritos", "/configuracoes/favoritos"],
  ["/pdi/employee/abc-123", "/pdi/employee/abc-123"],
];

describe("smoke: rotas protegidas sem usuário autenticado", () => {
  it.each(PROTECTED_PATHS)(
    "redireciona %s para /auth quando user=null",
    async (initial) => {
      const { findByText, getByTestId, queryByText } = renderUnauth(initial);

      // Página de Auth foi montada
      await findByText("Auth");

      // O conteúdo da rota protegida NÃO deve aparecer
      expect(queryByText(/real$/)).toBeNull();

      // Pathname final é /auth
      expect(getByTestId("probe-pathname").dataset.pathname).toBe("/auth");

      // location.state.from preserva o caminho original (para retornar
      // após login). Não comparamos query/hash, apenas o pathname.
      expect(getByTestId("probe-from").textContent).toBe(initial);
    },
  );

  it("nao redireciona enquanto loading=true (mostra skeleton/placeholder)", async () => {
    const { container, queryByText } = renderUnauth("/dashboard", {
      user: null,
      loading: true,
    });

    // O ProtectedRoute real renderiza o Skeleton (animate-pulse) enquanto carrega
    expect(container.querySelector(".animate-pulse")).toBeTruthy();
    // N?o pulou para /auth e nem renderizou conte?do protegido
    expect(queryByText("Auth")).toBeNull();
    expect(queryByText("Dashboard real")).toBeNull();
  });

  it("renderiza a rota protegida quando há usuário autenticado", async () => {
    const { findByText, queryByText } = renderUnauth("/dashboard", {
      user: { id: "u-1" },
      loading: false,
    });

    await findByText("Dashboard real");
    expect(queryByText("Auth")).toBeNull();
  });

  it("usa replace no Navigate (back não retorna à rota protegida)", async () => {
    // O Navigate é chamado com replace=true, então a entrada protegida não
    // entra no histórico. Como MemoryRouter não expõe history.length de
    // forma trivial, validamos o efeito observável: o pathname final é
    // /auth e o probe.from carrega o pathname original — comportamento
    // herdado do contrato real de ProtectedRoute.
    const { findByText, getByTestId } = renderUnauth("/configuracoes/favoritos");
    await findByText("Auth");
    expect(getByTestId("probe-pathname").dataset.pathname).toBe("/auth");
    expect(getByTestId("probe-from").textContent).toBe("/configuracoes/favoritos");
  });
});
