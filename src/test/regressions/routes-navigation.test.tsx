import "../mocks/supabase";
import "../mocks/auth";

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ReactNode, useEffect } from "react";
import { render, waitFor } from "@testing-library/react";
import { Routes, Route, useNavigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/hooks/useTheme";
import { TestMemoryRouter } from "../utils/testRouter";

import { Dashboard } from "@/pages/Dashboard";
import { Metas } from "@/pages/Metas";
import { Feedback } from "@/pages/Feedback";
import { OneOnOne } from "@/pages/OneOnOne";
import Avaliacao from "@/pages/Avaliacao";
import { PDI } from "@/pages/PDI";
import { Clima } from "@/pages/Clima";
import { Treinamentos } from "@/pages/Treinamentos";
import { Configuracoes } from "@/pages/Configuracoes";
import Notificacoes from "@/pages/Notificacoes";

/**
 * Navega sequencialmente pelas 10 rotas protegidas e garante que nenhum
 * warning de "React Router Future Flag" seja emitido durante as transições.
 *
 * Esse teste protege contra regressões caso alguém remova as future flags
 * do `TestMemoryRouter` (testes) ou do `AppRouter` (produção) — ambos
 * compartilham `ROUTER_FUTURE_FLAGS` via `@/lib/routerFutureFlags`.
 */
const routes = [
  "/dashboard",
  "/metas",
  "/feedback",
  "/one-on-one",
  "/avaliacao",
  "/pdi",
  "/clima",
  "/treinamentos",
  "/configuracoes",
  "/notificacoes",
];

function Navigator({ targets }: { targets: string[] }) {
  const navigate = useNavigate();
  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (const target of targets) {
        if (cancelled) return;
        navigate(target);
        await new Promise((r) => setTimeout(r, 10));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate, targets]);
  return null;
}

function Providers({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <TestMemoryRouter initialEntries={["/dashboard"]}>{children}</TestMemoryRouter>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe("regressão: navegação entre rotas protegidas", () => {
  let warnSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;
  const warnings: unknown[][] = [];
  const errors: unknown[][] = [];

  beforeEach(() => {
    warnings.length = 0;
    errors.length = 0;
    warnSpy = vi.spyOn(console, "warn").mockImplementation((...args) => {
      warnings.push(args);
    });
    errorSpy = vi.spyOn(console, "error").mockImplementation((...args) => {
      errors.push(args);
    });
  });

  afterEach(() => {
    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it("percorre todas as rotas sem emitir warnings de Future Flag", async () => {
    const { container } = render(
      <Providers>
        <Navigator targets={routes} />
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/metas/*" element={<Metas />} />
          <Route path="/feedback/*" element={<Feedback />} />
          <Route path="/one-on-one/*" element={<OneOnOne />} />
          <Route path="/avaliacao/*" element={<Avaliacao />} />
          <Route path="/pdi/*" element={<PDI />} />
          <Route path="/clima/*" element={<Clima />} />
          <Route path="/treinamentos/*" element={<Treinamentos />} />
          <Route path="/configuracoes/*" element={<Configuracoes />} />
          <Route path="/notificacoes" element={<Notificacoes />} />
        </Routes>
      </Providers>,
    );

    // Aguarda a última rota da sequência ser montada (Notificacoes).
    await waitFor(
      () => {
        expect(container.querySelector("h1")).toBeTruthy();
      },
      { timeout: 5000 },
    );
    // Pequeno settle para garantir que o último navigate foi processado.
    await new Promise((r) => setTimeout(r, 50));

    const futureFlagWarnings = [...warnings, ...errors].filter((args) => {
      const msg = String(args[0] ?? "");
      return msg.includes("React Router Future Flag");
    });

    expect(
      futureFlagWarnings,
      `Encontrados warnings de Future Flag durante navegação:\n${futureFlagWarnings
        .map((a) => a.map(String).join(" "))
        .join("\n")}`,
    ).toEqual([]);
  }, 15000);
});
