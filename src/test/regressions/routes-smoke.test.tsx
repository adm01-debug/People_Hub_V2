import "../mocks/supabase";
import "../mocks/auth";

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { waitFor } from "@testing-library/react";

import { renderWithProviders } from "../utils/renderWithProviders";

import Dashboard from "@/pages/Dashboard";
import Metas from "@/pages/Metas";
import Feedback from "@/pages/Feedback";
import OneOnOne from "@/pages/OneOnOne";
import Avaliacao from "@/pages/Avaliacao";
import PDI from "@/pages/PDI";
import Clima from "@/pages/Clima";
import Treinamentos from "@/pages/Treinamentos";
import Configuracoes from "@/pages/Configuracoes";
import Notificacoes from "@/pages/Notificacoes";

/**
 * Smoke test: monta cada uma das 10 rotas protegidas e falha se qualquer uma
 * lançar erro durante o render inicial. Captura também console.error para
 * detectar warnings críticos do React (forwardRef, key dup, etc.) que possam
 * indicar regressões antes do navegador.
 */
const routes: Array<[string, React.ComponentType]> = [
  ["Dashboard", Dashboard],
  ["Metas", Metas],
  ["Feedback", Feedback],
  ["OneOnOne", OneOnOne],
  ["Avaliacao", Avaliacao],
  ["PDI", PDI],
  ["Clima", Clima],
  ["Treinamentos", Treinamentos],
  ["Configuracoes", Configuracoes],
  ["Notificacoes", Notificacoes],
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

  it("não emite warnings de React Router Future Flag durante render", async () => {
    const { container } = renderWithProviders(<Page />);
    await waitFor(() => {
      expect(container.querySelector("h1")).toBeTruthy();
    });

    // O Router emite "React Router Future Flag Warning: ..." via console.warn
    // (algumas versões usam console.error). Verificamos ambos os canais para
    // proteger contra regressões caso alguém remova as flags do MemoryRouter
    // de testes ou do BrowserRouter em produção.
    const futureFlagWarnings = [...capturedWarns, ...capturedErrors].filter(
      (args) => {
        const msg = String(args[0] ?? "");
        return msg.includes("React Router Future Flag");
      },
    );

    expect(
      futureFlagWarnings,
      `Rota ${name} emitiu warning de Future Flag:\n${futureFlagWarnings
        .map((a) => a.map(String).join(" "))
        .join("\n")}`,
    ).toEqual([]);
  }, 15000);
});
