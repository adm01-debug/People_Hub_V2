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
 * Estratégia: spy em console.error durante o ciclo completo de render
 * (incluindo subtrees lazy de tabs e dialogs que possam montar refs após
 * o primeiro paint).
 */
import "../mocks/supabase";
import "../mocks/auth";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";

import { renderWithProviders } from "../utils/renderWithProviders";
import Clima from "@/pages/Clima";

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

  it("não emite 'Function components cannot be given refs' ao montar /clima", async () => {
    const { container } = renderWithProviders(<Clima />, { route: "/clima" });

    // Aguarda o render principal estabilizar.
    await waitFor(() => {
      expect(container.querySelector("h1")).toBeTruthy();
    });

    // Dá uma microtarefa extra para subtrees lazy / efeitos secundários.
    await new Promise((r) => setTimeout(r, 0));

    const refWarnings = captured.filter(isRefWarning);

    // Mensagem detalhada para acelerar o diagnóstico se voltar a falhar.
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
});
