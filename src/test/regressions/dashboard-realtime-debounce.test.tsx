import "../mocks/auth";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Guarda de regressao (E088 / HK-032): o dashboard reagia a cada evento realtime
// com um `invalidateQueries` imediato. Uma rajada de eventos do banco gerava uma
// rajada de refetches (17 consultas por invalidacao). Os eventos agora sao
// agrupados numa janela unica.
const handlers: Array<{ table: string; cb: (payload: unknown) => void }> = [];

function makeBuilder() {
  const result = { data: [], count: 0, error: null };
  /* eslint-disable @typescript-eslint/no-explicit-any, prefer-const */
  let proxy: any;
  const handler: ProxyHandler<Record<string, unknown>> = {
    get(target, prop: string) {
      if (prop === "then") {
        return (resolve: (v: unknown) => unknown) => Promise.resolve(result).then(resolve);
      }
      if (prop === "maybeSingle" || prop === "single") {
        return () => Promise.resolve({ data: null, error: null });
      }
      if (!(prop in target)) {
        target[prop] = (..._args: unknown[]) => proxy;
      }
      return target[prop];
    },
  };
  proxy = new Proxy({}, handler);
  /* eslint-enable @typescript-eslint/no-explicit-any, prefer-const */
  return proxy;
}

const channelObj = {
  on(_event: string, opts: { table: string }, cb: (payload: unknown) => void) {
    handlers.push({ table: opts.table, cb });
    return channelObj;
  },
  subscribe(cb?: (status: string) => void) {
    cb?.("SUBSCRIBED");
    return { unsubscribe: vi.fn() };
  },
  unsubscribe: vi.fn(),
};

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => makeBuilder()),
    channel: vi.fn(() => channelObj),
    removeChannel: vi.fn(),
  },
}));

vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));

import { supabase } from "@/integrations/supabase/client";
import { useDashboard } from "@/hooks/useDashboard";

function setup() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  const rendered = renderHook(() => useDashboard(), { wrapper });
  const invalidateSpy = vi.spyOn(qc, "invalidateQueries");
  return { qc, rendered, invalidateSpy };
}

const emit = (table: string, cbList = handlers) => {
  const list = cbList.filter((h) => h.table === table);
  expect(list.length).toBeGreaterThan(0);
  act(() => {
    list.forEach((h) => h.cb({ eventType: "INSERT", table }));
  });
};

describe("useDashboard realtime — agrupamento de invalidacoes (HK-032)", () => {
  beforeEach(() => {
    handlers.length = 0;
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("agrupa uma rajada de eventos numa unica invalidacao", () => {
    const { invalidateSpy } = setup();
    vi.advanceTimersByTime(1_000);
    invalidateSpy.mockClear();

    emit("feedbacks");
    vi.advanceTimersByTime(100);
    emit("feedbacks");
    vi.advanceTimersByTime(100);
    emit("objectives");
    vi.advanceTimersByTime(100);
    emit("pdi_plans");
    vi.advanceTimersByTime(100);
    emit("evaluations");

    expect(invalidateSpy).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1_499);
    expect(invalidateSpy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(invalidateSpy).toHaveBeenCalledTimes(1);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["dashboard"] });

    // Reinicia a janela: novo evento depois de disparar agenda outra invalidacao.
    emit("one_on_ones");
    vi.advanceTimersByTime(1_500);
    expect(invalidateSpy).toHaveBeenCalledTimes(2);
  });

  it("um evento isolado invalida uma vez ao fim da janela", () => {
    const { invalidateSpy } = setup();
    invalidateSpy.mockClear();

    emit("pdi_actions");
    vi.advanceTimersByTime(1_499);
    expect(invalidateSpy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(invalidateSpy).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(5_000);
    expect(invalidateSpy).toHaveBeenCalledTimes(1);
  });

  it("cancela a invalidacao pendente ao desmontar", () => {
    const { rendered, invalidateSpy } = setup();
    invalidateSpy.mockClear();

    emit("feedbacks");
    rendered.unmount();
    vi.advanceTimersByTime(5_000);
    expect(invalidateSpy).not.toHaveBeenCalled();
    expect(supabase.removeChannel).toHaveBeenCalled();
  });
});
