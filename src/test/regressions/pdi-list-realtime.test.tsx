import "../mocks/auth";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

/**
 * Per-test Supabase mock: intercept `from("pdi_plans")` to count fetches and
 * `channel(...).on(...)` to capture the realtime handler so we can dispatch a
 * synthetic INSERT and assert the hook re-fetches.
 */
const fetchCounters = { pdi_plans: 0, pdi_actions: 0 };
const handlers: Array<{ table: string; cb: (payload: unknown) => void }> = [];

function makePlansQuery() {
  fetchCounters.pdi_plans += 1;
  const result = { data: [], error: null };
  return {
    select: () => ({
      order: () => Promise.resolve(result),
    }),
  };
}

function makeActionsQuery() {
  fetchCounters.pdi_actions += 1;
  const result = { data: [], error: null };
  return {
    select: () => ({
      in: () => ({
        order: () => Promise.resolve(result),
      }),
    }),
  };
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
    from: (table: string) => {
      if (table === "pdi_plans") return makePlansQuery();
      if (table === "pdi_actions") return makeActionsQuery();
      throw new Error(`unexpected table ${table}`);
    },
    channel: vi.fn(() => channelObj),
    removeChannel: vi.fn(),
  },
}));

// Import AFTER mock is registered.
import { usePDIList } from "@/hooks/usePDIList";

const wrapper = ({ children }: { children: ReactNode }) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
};

describe("usePDIList realtime — regression", () => {
  beforeEach(() => {
    fetchCounters.pdi_plans = 0;
    fetchCounters.pdi_actions = 0;
    handlers.length = 0;
  });

  it("re-fetches plans when realtime emits INSERT on pdi_plans", async () => {
    renderHook(() => usePDIList(), { wrapper });

    // Initial fetch from the mount effect.
    await waitFor(() => {
      expect(fetchCounters.pdi_plans).toBe(1);
    });

    // Two handlers registered: one for pdi_plans, one for pdi_actions.
    const planHandler = handlers.find((h) => h.table === "pdi_plans");
    expect(planHandler, "pdi_plans realtime handler must be registered").toBeDefined();
    expect(handlers.find((h) => h.table === "pdi_actions")).toBeDefined();

    // Dispatch a synthetic INSERT — hook should call fetchAll again.
    await act(async () => {
      planHandler!.cb({
        eventType: "INSERT",
        new: { id: "new-plan-id", title: "Novo plano" },
        old: null,
        schema: "public",
        table: "pdi_plans",
      });
    });

    await waitFor(() => {
      expect(fetchCounters.pdi_plans).toBeGreaterThanOrEqual(2);
    });
  });
});
