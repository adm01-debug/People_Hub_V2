/**
 * Regressão (E062): páginas que ficavam fora do layout principal.
 *
 * `AusenciasWorkflow`, `ReportRunner` e `AdminFeatureFlags` eram renderizadas
 * sem `<AppLayout>`, perdendo menu lateral, cabeçalho e landmarks de navegação.
 * Este teste garante que cada página (incluindo os retornos antecipados do
 * ReportRunner) aparece dentro do AppLayout real.
 */
import { describe, it, expect, afterEach, vi } from "vitest";
import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import "@/test/mocks/supabase";
import "@/test/mocks/auth";
import { supabaseMock } from "@/test/mocks/supabase";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import AusenciasWorkflow from "@/pages/AusenciasWorkflow";
import AdminFeatureFlags from "@/pages/AdminFeatureFlags";
import ReportRunner from "@/pages/ReportRunner";

let originalFromImpl: ((...args: unknown[]) => unknown) | undefined;

function setReportDefinition(result: { data: unknown; error: unknown } | "pending") {
  supabaseMock.from.mockImplementation(((table: string) => {
    const originalFrom = originalFromImpl!;
    const base = originalFrom(table) as Record<string, unknown>;
    if (table !== "report_definitions") return base;
    const reportBuilder: Record<string, unknown> = {};
    for (const method of ["select", "eq", "order", "limit", "range"]) {
      reportBuilder[method] = () => reportBuilder;
    }
    reportBuilder.maybeSingle = () =>
      result === "pending" ? new Promise(() => {}) : Promise.resolve(result);
    reportBuilder.then = (resolve: (v: unknown) => unknown) =>
      Promise.resolve({ data: [], error: null, count: 0 }).then(resolve);
    return reportBuilder;
  }) as never);
}

function expectInsideAppLayout() {
  expect(document.querySelector("aside")).toBeTruthy();
  expect(document.querySelector("#app-sidebar-nav")).toBeTruthy();
  expect(document.querySelector("main#main-content")).toBeTruthy();
}

originalFromImpl = (supabaseMock.from as unknown as { getMockImplementation: () => ((...args: unknown[]) => unknown) | undefined }).getMockImplementation();

const authMock = supabaseMock.auth as unknown as Record<string, unknown>;
authMock.getUser = vi.fn().mockResolvedValue({
  data: { user: { id: "test-user-id", email: "test@example.com" } },
  error: null,
});

afterEach(() => {
  supabaseMock.from.mockImplementation(originalFromImpl!);
});

describe("Páginas renderizadas dentro do AppLayout (E062)", () => {
  it("Ausências e Aprovações aparece dentro do AppLayout", async () => {
    renderWithProviders(<AusenciasWorkflow />, { route: "/ausencias" });
    expect(
      await screen.findByRole("heading", { name: /Aus[eê]ncias e Aprova/i, level: 1 }),
    ).toBeTruthy();
    expectInsideAppLayout();
  });

  it("Funcionalidades (feature flags) aparece dentro do AppLayout", async () => {
    renderWithProviders(<AdminFeatureFlags />, { route: "/admin/feature-flags" });
    expect(
      await screen.findByRole("heading", { name: /Funcionalidades/i, level: 1 }),
    ).toBeTruthy();
    expectInsideAppLayout();
  });

  it("ReportRunner: relatório não encontrado mantém o AppLayout", async () => {
    setReportDefinition({ data: null, error: null });
    renderWithProviders(
      <Routes>
        <Route path="/admin/relatorios/:code" element={<ReportRunner />} />
      </Routes>,
      { route: "/admin/relatorios/INEXISTENTE" },
    );
    expect(await screen.findByText(/Relat.rio n.o encontrado/i)).toBeTruthy();
    expectInsideAppLayout();
  });

  it("ReportRunner: fonte de dados inválida mantém o AppLayout", async () => {
    setReportDefinition({ data: { query_view: "tabela_proibida" }, error: null });
    renderWithProviders(
      <Routes>
        <Route path="/admin/relatorios/:code" element={<ReportRunner />} />
      </Routes>,
      { route: "/admin/relatorios/PERIGOSO" },
    );
    expect(await screen.findByText(/Fonte de dados inv.lida para este relat/i)).toBeTruthy();
    expectInsideAppLayout();
  });

  it("ReportRunner: carregando definição mantém o AppLayout", async () => {
    setReportDefinition("pending");
    renderWithProviders(
      <Routes>
        <Route path="/admin/relatorios/:code" element={<ReportRunner />} />
      </Routes>,
      { route: "/admin/relatorios/VENDAS" },
    );
    expect(await screen.findByText(/Carregando defini/i)).toBeTruthy();
    expectInsideAppLayout();
  });
});