import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

/**
 * E042 (AP-020): o histórico do ponto precisa cobrir o período inteiro das
 * janelas da tela (ate 180 dias ou `compensation_window_days`), e nao apenas
 * as 200 marcacoes mais recentes.
 */

const PAGE = 1000;

const T = vi.hoisted(() => ({
  rows: [] as unknown[],
  rangeArgs: [] as Array<[number, number]>,
  gteArgs: [] as Array<[string, string]>,
  limits: [] as number[],
  windowDays: 180,
}));

vi.mock("@/integrations/supabase/client", () => {
  const builder: Record<string, unknown> = {};
  builder.select = () => builder;
  builder.eq = () => builder;
  builder.order = () => builder;
  builder.gte = (col: string, val: string) => {
    T.gteArgs.push([col, val]);
    return builder;
  };
  builder.limit = (n: number) => {
    T.limits.push(n);
    return builder;
  };
  builder.range = (from: number, to: number) => {
    T.rangeArgs.push([from, to]);
    const slice = T.rows.slice(from, to + 1);
    return Promise.resolve({ data: slice, error: null });
  };
  return {
    supabase: { from: () => builder, removeChannel: vi.fn() },
  };
});

const CANAL = vi.hoisted(() => ({ unsubscribe: vi.fn() }));
vi.mock("@/lib/realtime", () => ({ createRealtimeChannel: () => CANAL }));

// `user` precisa ser estavel: objeto novo a cada render recria `fetchEntries`
// e o efeito refaz a busca em loop infinito.
const USUARIO = vi.hoisted(() => ({ id: "u-1" }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: USUARIO }) }));
vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));
// O hook real devolve um objeto novo a cada render; o `usePonto` precisa
// consumir so o numero para nao entrar em loop. Mock recria o objeto de proposito.
vi.mock("@/hooks/ponto/useShiftConfig", () => ({
  useShiftConfig: () => ({
    config: { compensationWindowDays: T.windowDays },
  }),
}));

import { usePonto } from "@/hooks/ponto/usePonto";

function entry(iso: string, i: number) {
  return {
    id: `e-${i}`,
    user_id: "u-1",
    type: "check_in",
    entry_at: iso,
    created_at: iso,
  };
}

/** 90 dias x 4 marcacoes = 360 linhas, o cenario do checklist da E042. */
function ninetyDaysOfEntries() {
  const out: unknown[] = [];
  const base = new Date("2026-01-05T12:00:00.000Z").getTime();
  let i = 0;
  for (let d = 0; d < 90; d++) {
    for (let k = 0; k < 4; k++) {
      const iso = new Date(base - d * 86400000 - k * 3600000).toISOString();
      out.push(entry(iso, i++));
    }
  }
  return out;
}

beforeEach(() => {
  T.rangeArgs = [];
  T.gteArgs = [];
  T.limits = [];
  T.windowDays = 180;
  T.rows = [];
});

describe("usePonto — periodo integral do historico (E042/AP-020)", () => {
  it("devolve as 360 marcacoes de 90 dias, sem teto de 200", async () => {
    T.rows = ninetyDaysOfEntries();
    const { result } = renderHook(() => usePonto());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.entries).toHaveLength(360);
    expect(T.limits).toEqual([]);
  });

  it("filtra por entry_at >= inicio da janela em vez de limitar linhas", async () => {
    T.rows = ninetyDaysOfEntries();
    const { result } = renderHook(() => usePonto());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(T.gteArgs).toHaveLength(1);
    expect(T.gteArgs[0][0]).toBe("entry_at");
    const since = new Date(T.gteArgs[0][1]);
    const days = (Date.now() - since.getTime()) / 86400000;
    expect(days).toBeGreaterThanOrEqual(179);
    expect(days).toBeLessThanOrEqual(181);
  });

  it("pagina com range ate esgotar o periodo", async () => {
    // 1200 linhas: a primeira pagina enche (1000) e obriga uma segunda busca.
    const base = ninetyDaysOfEntries();
    T.rows = base.concat(base.map((r, i) => ({ ...(r as object), id: `x-${i}` })));
    expect(T.rows).toHaveLength(720);
    T.rows = T.rows.concat(
      base.map((r, i) => ({ ...(r as object), id: `y-${i}` })),
      base.map((r, i) => ({ ...(r as object), id: `z-${i}` })),
    );
    expect(T.rows).toHaveLength(1440);
    const { result } = renderHook(() => usePonto());
    await waitFor(() => expect(result.current.loading).toBe(false), { timeout: 5000 });

    expect(result.current.entries).toHaveLength(1440);
    expect(T.rangeArgs.length).toBeGreaterThanOrEqual(2);
    expect(T.rangeArgs[0]).toEqual([0, PAGE - 1]);
    expect(T.rangeArgs[1]).toEqual([PAGE, PAGE * 2 - 1]);
  });

  it("usa janela de compensacao maior que 180 dias quando configurada", async () => {
    T.windowDays = 365;
    T.rows = ninetyDaysOfEntries();
    const { result } = renderHook(() => usePonto());
    await waitFor(() => expect(result.current.loading).toBe(false));

    const since = new Date(T.gteArgs[0][1]);
    const days = (Date.now() - since.getTime()) / 86400000;
    expect(days).toBeGreaterThanOrEqual(364);
    expect(days).toBeLessThanOrEqual(366);
  });
});
