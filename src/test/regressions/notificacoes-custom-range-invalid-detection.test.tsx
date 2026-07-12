import "../mocks/auth";
import "../mocks/supabase";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/hooks/useTheme";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import Notificacoes from "@/pages/Notificacoes";
import { sanitizeCustomRange } from "@/pages/notificacoes/filters";

import { ROUTER_FUTURE_FLAGS } from "../utils/routerFutureFlags";
const STORAGE_KEY = "notificacoes:filters:v1";

function renderPage(initialEntry = "/notificacoes") {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <TooltipProvider>
          <MemoryRouter initialEntries={[initialEntry]} future={ROUTER_FUTURE_FLAGS}>
            <LiveAnnouncer>
              <Notificacoes />
            </LiveAnnouncer>
          </MemoryRouter>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

/**
 * Garante que o filtro de intervalo personalizado SEMPRE detecta o caso
 * "De > Até" — em todos os caminhos: helper puro de sanitização (carga do
 * storage), runtime via URL e edição interativa pelos pickers. Cobre também
 * casos limites (mesmo dia, virada de ano, datas com horário, datas inválidas)
 * e a recuperação após correção.
 */
describe("Notificacoes — detecção de De > Até no intervalo personalizado", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => window.localStorage.clear());

  describe("sanitizeCustomRange (unitário)", () => {
    it("detecta De > Até em datas próximas e zera ambos", () => {
      const r = sanitizeCustomRange("custom", "2025-05-11", "2025-05-10");
      expect(r).toEqual({ customFrom: null, customTo: null, corrected: true });
    });

    it("detecta De > Até com diferença grande (virada de ano)", () => {
      const r = sanitizeCustomRange("custom", "2025-12-31", "2025-01-01");
      expect(r).toEqual({ customFrom: null, customTo: null, corrected: true });
    });

    it("aceita De == Até (mesmo dia) sem corrigir", () => {
      const r = sanitizeCustomRange("custom", "2025-05-10", "2025-05-10");
      expect(r).toEqual({ customFrom: "2025-05-10", customTo: "2025-05-10", corrected: false });
    });

    it("aceita De < Até sem corrigir", () => {
      const r = sanitizeCustomRange("custom", "2025-01-01", "2025-12-31");
      expect(r).toEqual({ customFrom: "2025-01-01", customTo: "2025-12-31", corrected: false });
    });

    it("não corrige quando dateRange != 'custom' mesmo com De > Até", () => {
      const r = sanitizeCustomRange("90d", "2025-12-31", "2025-01-01");
      expect(r).toEqual({ customFrom: "2025-12-31", customTo: "2025-01-01", corrected: false });
    });

    it("não corrige quando apenas um lado está preenchido", () => {
      expect(sanitizeCustomRange("custom", "2025-05-10", null)).toEqual({
        customFrom: "2025-05-10",
        customTo: null,
        corrected: false,
      });
      expect(sanitizeCustomRange("custom", null, "2025-05-10")).toEqual({
        customFrom: null,
        customTo: "2025-05-10",
        corrected: false,
      });
    });

    it("não corrige quando ambos os lados são null", () => {
      const r = sanitizeCustomRange("custom", null, null);
      expect(r).toEqual({ customFrom: null, customTo: null, corrected: false });
    });

    it("data inválida em um dos lados não dispara 'corrected' (vira null antes da comparação)", () => {
      // parseLocalDate("not-a-date") = null → não há par válido → sem correção.
      const r = sanitizeCustomRange("custom", "not-a-date", "2025-05-10");
      expect(r).toEqual({ customFrom: "not-a-date", customTo: "2025-05-10", corrected: false });
    });

    it("date-only é interpretada em fuso LOCAL (não UTC) para a comparação", () => {
      // Se houvesse shift de fuso, "2025-05-10" e "2025-05-09" poderiam
      // empatar em alguns offsets. Travamos: 10 > 09 ⇒ inválido.
      const r = sanitizeCustomRange("custom", "2025-05-10", "2025-05-09");
      expect(r.corrected).toBe(true);
    });
  });

  describe("runtime — URL com De > Até", () => {
    it("detecta na carga inicial via URL params", async () => {
      renderPage("/notificacoes?range=custom&from=2025-12-31&to=2025-01-01");
      const error = await screen.findByTestId("custom-range-error");
      expect(error.textContent).toMatch(/intervalo inválido/i);
    });

    it("não detecta quando De == Até via URL", async () => {
      renderPage("/notificacoes?range=custom&from=2025-05-10&to=2025-05-10");
      // Aguarda render do filtro, então confirma ausência do erro.
      await screen.findByLabelText(/Filtrar por período/i);
      expect(screen.queryByTestId("custom-range-error")).not.toBeInTheDocument();
    });

    it("não detecta quando apenas 'from' está presente na URL", async () => {
      renderPage("/notificacoes?range=custom&from=2025-05-10");
      await screen.findByLabelText(/Filtrar por período/i);
      expect(screen.queryByTestId("custom-range-error")).not.toBeInTheDocument();
    });

    it("marca aria-invalid em ambos os pickers quando inválido", async () => {
      renderPage("/notificacoes?range=custom&from=2025-12-31&to=2025-01-01");
      await screen.findByTestId("custom-range-error");
      const inicial = screen.getByLabelText("Data inicial");
      const final = screen.getByLabelText("Data final");
      expect(inicial).toHaveAttribute("aria-invalid", "true");
      expect(final).toHaveAttribute("aria-invalid", "true");
      expect(inicial).toHaveAttribute("aria-describedby", "custom-range-error");
      expect(final).toHaveAttribute("aria-describedby", "custom-range-error");
    });
  });

  describe("runtime — recuperação após correção", () => {
    it("clicar em 'Hoje' corrige o estado inválido e remove o erro", async () => {
      const user = userEvent.setup();
      renderPage("/notificacoes?range=custom&from=2025-12-31&to=2025-01-01");
      await screen.findByTestId("custom-range-error");
      await user.click(screen.getByRole("button", { name: /^Hoje$/i }));
      await waitFor(() =>
        expect(screen.queryByTestId("custom-range-error")).not.toBeInTheDocument(),
      );
    });

    it("clicar em 'Este mês' corrige o estado inválido e persiste datas válidas", async () => {
      const user = userEvent.setup();
      renderPage("/notificacoes?range=custom&from=2025-12-31&to=2025-01-01");
      await screen.findByTestId("custom-range-error");
      await user.click(screen.getByRole("button", { name: /^Este mês$/i }));
      await waitFor(() =>
        expect(screen.queryByTestId("custom-range-error")).not.toBeInTheDocument(),
      );
      const persisted = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(persisted.customFrom).toMatch(/^\d{4}-\d{2}-01$/);
      expect(persisted.customTo).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });
});
