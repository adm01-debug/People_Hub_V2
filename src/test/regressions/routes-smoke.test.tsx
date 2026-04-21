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
  const captured: unknown[][] = [];

  beforeEach(() => {
    captured.length = 0;
    errorSpy = vi.spyOn(console, "error").mockImplementation((...args) => {
      captured.push(args);
    });
  });

  afterEach(() => {
    errorSpy.mockRestore();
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
    const critical = captured.filter((args) => {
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
});
