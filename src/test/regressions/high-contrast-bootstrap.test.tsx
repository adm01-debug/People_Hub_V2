/**
 * Regression: ao abrir QUALQUER rota diretamente, o estado de alto contraste
 * salvo em localStorage deve ser aplicado automaticamente no <html> antes do
 * primeiro render do conteúdo (sem flash, sem necessidade de interação).
 *
 * Cobre dois caminhos:
 *  1. Bootstrap pre-hydration (script inline em index.html) — testado por
 *     simulação direta da lógica.
 *  2. ThemeProvider — re-confirma a classe ao montar o React.
 */
import "../mocks/supabase";
import "../mocks/auth";

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { ThemeProvider } from "@/hooks/useTheme";

import { ROUTER_FUTURE_FLAGS } from "../utils/routerFutureFlags";
const HC_KEY = "rh360-high-contrast";

/**
 * Replicates the inline bootstrap script in index.html. Kept in sync with
 * the script body — if the script changes, this helper must change too.
 */
function applyPreHydrationBootstrap() {
  try {
    const root = document.documentElement;
    const hcStored = localStorage.getItem(HC_KEY);
    let hc: boolean;
    if (hcStored === "true") hc = true;
    else if (hcStored === "false") hc = false;
    else hc = window.matchMedia("(prefers-contrast: more)").matches;
    if (hc) root.classList.add("hc");
  } catch {
    /* noop */
  }
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.classList.remove("hc");
});

afterEach(() => {
  window.localStorage.clear();
  document.documentElement.classList.remove("hc");
});

describe("Bootstrap de alto contraste em entrada direta de rota", () => {
  it.each(["/", "/clima", "/pdi", "/metas", "/feedback"])(
    "aplica .hc em <html> ao entrar diretamente em %s quando localStorage='true'",
    async (route) => {
      window.localStorage.setItem(HC_KEY, "true");

      // Simula o script inline que roda ANTES do React montar
      applyPreHydrationBootstrap();
      expect(document.documentElement.classList.contains("hc")).toBe(true);

      // ThemeProvider monta e mantém o estado
      render(
        <MemoryRouter initialEntries={[route]} future={ROUTER_FUTURE_FLAGS}>
          <ThemeProvider>
            <div>página em {route}</div>
          </ThemeProvider>
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(document.documentElement.classList.contains("hc")).toBe(true);
      });
    },
  );

  it("NÃO aplica .hc quando localStorage='false' (override explícito do usuário)", () => {
    window.localStorage.setItem(HC_KEY, "false");
    applyPreHydrationBootstrap();
    expect(document.documentElement.classList.contains("hc")).toBe(false);
  });

  it("NÃO aplica .hc quando não há valor salvo e prefers-contrast é normal", () => {
    // matchMedia mock no setup retorna matches=false por padrão
    applyPreHydrationBootstrap();
    expect(document.documentElement.classList.contains("hc")).toBe(false);
  });

  it("ThemeProvider re-aplica .hc ao montar mesmo se a classe foi removida entre script e React", async () => {
    window.localStorage.setItem(HC_KEY, "true");
    applyPreHydrationBootstrap();
    // Simula remoção espúria (ex: script de terceiro entre bootstrap e React)
    document.documentElement.classList.remove("hc");

    render(
      <ThemeProvider>
        <div>app</div>
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(document.documentElement.classList.contains("hc")).toBe(true);
    });
  });

  it("é resiliente a localStorage indisponível (try/catch silencioso)", () => {
    const orig = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new Error("storage disabled");
      },
    });

    expect(() => applyPreHydrationBootstrap()).not.toThrow();
    expect(document.documentElement.classList.contains("hc")).toBe(false);

    if (orig) Object.defineProperty(window, "localStorage", orig);
  });
});
