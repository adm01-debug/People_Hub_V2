/**
 * Regressão: a página /clima não pode emitir o warning do React
 *
 *   "Warning: Function components cannot be given refs. Attempts to access
 *    this ref will fail. Did you mean to use React.forwardRef()?"
 *
 * Este warning já apareceu antes ao usar componentes de tabs/charts que
 * recebiam `ref` sem `forwardRef`. Se reaparecer, falha imediatamente com
 * a mensagem completa para acelerar o diagnóstico.
 *
 * Cobertura:
 *  1. Caso positivo: monta /clima de verdade e exige que NENHUM warning
 *     desse tipo seja emitido até `[charts:ready] mounted=2/2`.
 *  2. Caso negativo (sanity check): injeta artificialmente o warning e
 *     confirma que o detector o capturaria — protege contra falsos
 *     positivos do próprio teste (ex.: mudança no formato da mensagem).
 */
import "../mocks/supabase";
import "../mocks/auth";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";

import { renderWithProviders } from "../utils/renderWithProviders";
import { Clima } from "@/pages/Clima";

const REF_WARNING_PATTERNS = [
  "Function components cannot be given refs",
  "Did you mean to use React.forwardRef",
];

function isRefWarning(args: unknown[]): boolean {
  // React costuma chamar console.error com (template, ...substitutions).
  // Concatena tudo para casar mesmo quando o componente vai como substituição.
  const flat = args.map((a) => (typeof a === "string" ? a : String(a))).join(" ");
  return REF_WARNING_PATTERNS.some((p) => flat.includes(p));
}

describe("regressão: /clima sem warning de refs em function components", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let infoSpy: ReturnType<typeof vi.spyOn>;
  const captured: unknown[][] = [];
  const infoMessages: string[] = [];

  beforeEach(() => {
    captured.length = 0;
    infoMessages.length = 0;
    errorSpy = vi.spyOn(console, "error").mockImplementation((...args) => {
      captured.push(args);
    });
    infoSpy = vi.spyOn(console, "info").mockImplementation((...args) => {
      infoMessages.push(args.map(String).join(" "));
    });
  });

  afterEach(() => {
    errorSpy.mockRestore();
    infoSpy.mockRestore();
  });

  it("não emite 'Function components cannot be given refs' ao montar /clima", async () => {
    const { container } = renderWithProviders(<Clima />, { route: "/clima" });

    // Aguarda o render principal estabilizar.
    await waitFor(() => {
      expect(container.querySelector("h1")).toBeTruthy();
    });

    // Aguarda o sinal de que todos os charts esperados terminaram de montar.
    // Garante que o teste avalia o ciclo de vida completo (incluindo subtrees
    // lazy de Recharts), não só o primeiro paint.
    await waitFor(
      () => {
        expect(infoMessages.some((m) => m.includes("[charts:ready]"))).toBe(true);
      },
      { timeout: 5000 },
    );

    const refWarnings = captured.filter(isRefWarning);

    const formatted = refWarnings
      .map((args, i) => `  [${i + 1}] ${args.map(String).join(" ")}`)
      .join("\n");

    expect(
      refWarnings,
      `O warning de refs voltou a aparecer em /clima:\n${formatted}\n\n` +
        `Procure por componentes de função passados a Tabs/Tooltip/Popover/Charts ` +
        `sem React.forwardRef ou por wrappers que repassam ref sem forwardRef.`,
    ).toEqual([]);
  }, 15000);

  it("sanity-check: o detector reconhece o formato real do warning do React", () => {
    // Simula a chamada exata que o React faria internamente.
    console.error(
      "Warning: Function components cannot be given refs. " +
        "Attempts to access this ref will fail. " +
        "Did you mean to use React.forwardRef()?\n\nCheck the render method of `%s`.",
      "MyChart",
    );

    const refWarnings = captured.filter(isRefWarning);
    expect(refWarnings).toHaveLength(1);
  });
});
