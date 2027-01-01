import "../mocks/supabase";
import "../mocks/auth";

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { waitFor } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  Link,
  Outlet,
  Route,
  Routes,
  useLocation,
  useResolvedPath,
} from "react-router-dom";

import { renderWithTestRouter } from "../utils/renderWithTestRouter";

/**
 * Regressão: comportamento de splat aninhado após `v7_relativeSplatPath: true`.
 *
 * Sem a flag (legacy v6), uma rota declarada como `<Route path="/parent/*">`
 * fazia com que `useResolvedPath("./child")` ou `<Link to="./child">` dentro
 * do componente filho resolvesse RELATIVO AO PADRÃO `/parent/*` — o que gera
 * paths quebrados como `/parent` (o splat era ignorado), ou pior, mantinha
 * o `*` literal em alguns casos.
 *
 * Com a flag ligada (v7 behavior), a resolução acontece relativa ao
 * **caminho efetivamente casado** — então estando em `/one-on-one/abc/edit`
 * dentro de uma rota `<Route path="/one-on-one/*">`, `useResolvedPath("./x")`
 * resolve para `/one-on-one/abc/edit/x` (e não `/one-on-one/x`).
 *
 * Este arquivo cobre cen?rios equivalentes ?s rotas reais da app que usam
 * splat: a lista ? derivada do pr?prio `src/App.tsx` (todas as rotas
 * terminadas em `/*`), para n?o divergir da app. Usamos
 * componentes sintéticos para isolar a checagem do contrato do Router — o
 * smoke principal já valida que cada página real monta sob essas rotas.
 */

// ─── helpers ──────────────────────────────────────────────────────────────
function PathProbe({ scope }: { scope: string }) {
  const location = useLocation();
  return (
    <span data-testid={`probe-pathname-${scope}`} data-path={location.pathname}>
      {location.pathname}
    </span>
  );
}

function ResolvedProbe({ to, id }: { to: string; id: string }) {
  const resolved = useResolvedPath(to);
  return (
    <span data-testid={`resolved-${id}`} data-resolved={resolved.pathname}>
      {resolved.pathname}
    </span>
  );
}

/** Componente filho típico de um módulo: renderiza dentro de `<Route path="/x/*">`. */
function ModuleShell({ moduleName }: { moduleName: string }) {
  return (
    <div>
      <h1>{moduleName} root</h1>
      <Link to="detail" data-testid={`${moduleName}-link-rel`}>
        ir para detalhe
      </Link>
      <ResolvedProbe to="detail" id={`${moduleName}-rel`} />
      <ResolvedProbe to="./settings" id={`${moduleName}-dotrel`} />
      <ResolvedProbe to="../sibling" id={`${moduleName}-up`} />
      <PathProbe scope="shell" />
    </div>
  );
}

function NestedDetail({ moduleName }: { moduleName: string }) {
  return (
    <div>
      <h2>{moduleName} detail</h2>
      <ResolvedProbe to="edit" id={`${moduleName}-detail-rel`} />
      <PathProbe scope="detail" />
    </div>
  );
}

// ─── matriz de splats reais da app ────────────────────────────────────────
function readSplatModulesFromApp(): string[] {
  const appSource = readFileSync(resolve(process.cwd(), "src/App.tsx"), "utf8");
  const modules: string[] = [];
  for (const match of appSource.matchAll(/path="\/([^"/]+)\/\*"/g)) {
    if (!modules.includes(match[1])) modules.push(match[1]);
  }
  return modules;
}

const SPLAT_MODULES = readSplatModulesFromApp();

describe("rotas splat derivadas de src/App.tsx", () => {
  it("a lista de rotas /* nao esta vazia", () => {
    expect(SPLAT_MODULES.length).toBeGreaterThan(0);
  });
});

describe.each(SPLAT_MODULES)(
  "splat aninhado: /%s/*  (v7_relativeSplatPath)",
  (moduleName) => {
    let warnSpy: ReturnType<typeof vi.spyOn>;
    let errorSpy: ReturnType<typeof vi.spyOn>;
    const warnings: unknown[][] = [];
    const errors: unknown[][] = [];

    beforeEach(() => {
      warnings.length = 0;
      errors.length = 0;
      warnSpy = vi.spyOn(console, "warn").mockImplementation((...a) => {
        warnings.push(a);
      });
      errorSpy = vi.spyOn(console, "error").mockImplementation((...a) => {
        errors.push(a);
      });
    });

    afterEach(() => {
      warnSpy.mockRestore();
      errorSpy.mockRestore();
    });

    function renderTree(initial: string) {
      return renderWithTestRouter(
        <Routes>
          <Route
            path={`/${moduleName}/*`}
            element={
              <>
                <ModuleShell moduleName={moduleName} />
                <Outlet />
              </>
            }
          >
            <Route path="detail" element={<NestedDetail moduleName={moduleName} />} />
            <Route
              path=":id/edit"
              element={
                <div>
                  <h2>{moduleName} edit</h2>
                  <ResolvedProbe to="../detail" id={`${moduleName}-edit-up`} />
                  <ResolvedProbe to="./extra" id={`${moduleName}-edit-rel`} />
                  <PathProbe scope="edit" />
                </div>
              }
            />
          </Route>
        </Routes>,
        { route: initial },
      );
    }

    it("resolve paths relativos a partir do match efetivo na raiz do splat", async () => {
      const { getByTestId } = renderTree(`/${moduleName}`);

      await waitFor(() => {
        expect(getByTestId("probe-pathname-shell").dataset.path).toBe(`/${moduleName}`);
      });

      // Com v7_relativeSplatPath, "detail" resolve para /<module>/detail.
      // Sem a flag, resolveria para /<module> (perdendo o segmento) ou
      // manteria o "*" literal no path em alguns cenários.
      expect(
        getByTestId(`resolved-${moduleName}-rel`).dataset.resolved,
      ).toBe(`/${moduleName}/detail`);
      expect(
        getByTestId(`resolved-${moduleName}-dotrel`).dataset.resolved,
      ).toBe(`/${moduleName}/settings`);
      // ".." sobe um nível a partir do path casado, não do padrão.
      expect(
        getByTestId(`resolved-${moduleName}-up`).dataset.resolved,
      ).toBe("/sibling");
    });

    it("renderiza filho aninhado em /<module>/detail e resolve relativos ao detail", async () => {
      const { getByTestId } = renderTree(`/${moduleName}/detail`);

      await waitFor(() => {
        expect(getByTestId("probe-pathname-detail").dataset.path).toBe(
          `/${moduleName}/detail`,
        );
      });

      // Shell (pai) e detail (filho) coexistem via <Outlet>.
      expect(getByTestId("probe-pathname-shell").dataset.path).toBe(
        `/${moduleName}/detail`,
      );
      // "edit" relativo dentro do filho resolve a partir do match efetivo
      // (/<module>/detail), não a partir do padrão pai (/<module>/*).
      expect(
        getByTestId(`resolved-${moduleName}-detail-rel`).dataset.resolved,
      ).toBe(`/${moduleName}/detail/edit`);
    });

    it("resolve relativos corretamente em rota com param dinâmico", async () => {
      const { getByTestId } = renderTree(`/${moduleName}/abc-123/edit`);

      await waitFor(() => {
        expect(getByTestId("probe-pathname-edit").dataset.path).toBe(
          `/${moduleName}/abc-123/edit`,
        );
      });

      // ".." em rota com `path=":id/edit"` sobe na hierarquia DE ROTAS
      // (não por segmento de URL): com v7_relativeSplatPath o "up" pousa
      // no match do pai (/<module>) — comportamento estável e previsível.
      expect(
        getByTestId(`resolved-${moduleName}-edit-up`).dataset.resolved,
      ).toBe(`/${moduleName}/detail`);
      expect(
        getByTestId(`resolved-${moduleName}-edit-rel`).dataset.resolved,
      ).toBe(`/${moduleName}/abc-123/edit/extra`);
    });

    it("não emite warnings/erros de Router (Future Flag, splat) durante render", async () => {
      const { getByTestId } = renderTree(`/${moduleName}/detail`);
      await waitFor(() => {
        expect(getByTestId("probe-pathname-detail").dataset.path).toBe(
          `/${moduleName}/detail`,
        );
      });

      const noisy = [...warnings, ...errors].filter((args) => {
        const msg = String(args[0] ?? "");
        return (
          /Future Flag Warning/i.test(msg) ||
          /v7_relativeSplatPath/.test(msg) ||
          /relative splat path/i.test(msg) ||
          /No routes matched location/i.test(msg)
        );
      });

      expect(
        noisy,
        `Splat /${moduleName}/* emitiu warning de Router:\n${noisy
          .map((a) => a.map(String).join(" "))
          .join("\n")}`,
      ).toEqual([]);
    });
  },
);
