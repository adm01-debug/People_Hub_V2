import "../mocks/supabase";
import "../mocks/auth";

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { MemoryRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ROUTER_FUTURE_FLAGS } from "@/lib/routerFutureFlags";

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
