import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

// Guarda de regressao (E040):
// 1) sem ler `error` do RPC de tipos, o filtro simplesmente fica vazio e o
//    admin nao sabe que a lista nao carregou;
// 2) `setHourlyBuckets(payload.hourly_buckets ?? [])` regravava o payload cru
//    depois do `asArray`, e um retorno nao-lista derrubava o card no render.
const rpcState = {
  typesError: null as string | null,
  summaryPayload: null as unknown,
};

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => {
      /* eslint-disable @typescript-eslint/no-explicit-any, prefer-const */
      let proxy: any;
      const handler: ProxyHandler<Record<string, unknown>> = {
        get(target, prop: string) {
          if (prop === "then") {
            return (resolve: (v: unknown) => unknown) =>
              Promise.resolve({ data: [], error: null }).then(resolve);
          }
          if (prop === "maybeSingle" || prop === "single") {
            return () => Promise.resolve({ data: null, error: null });
          }
          if (!(prop in target)) {
            target[prop] = () => proxy;
          }
          return target[prop];
        },
      };
      proxy = new Proxy({}, handler);
      /* eslint-enable @typescript-eslint/no-explicit-any, prefer-const */
      return proxy;
    },
    rpc: (fn: string) => {
      if (fn === "get_rate_limit_hit_types") {
        return Promise.resolve(
          rpcState.typesError
            ? { data: null, error: { message: rpcState.typesError, code: "500" } }
            : { data: ["email", "sms"], error: null },
        );
      }
      if (fn === "get_rate_limit_hits_summary") {
        return Promise.resolve({ data: rpcState.summaryPayload, error: null });
      }
      return Promise.resolve({ data: null, error: null });
    },
    channel: () => ({ on: () => ({ subscribe: () => ({ unsubscribe: () => {} }) }) }),
    removeChannel: () => {},
  },
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "u1" }, roles: ["admin"], loading: false, hasRole: () => true }),
}));

vi.mock("@/hooks/use-toast", () => ({
  toast: vi.fn(),
  useToast: () => ({ toast: vi.fn() }),
}));

vi.mock("@/lib/realtime", () => ({
  createRealtimeChannel: () => ({
    on: () => ({ subscribe: () => ({ unsubscribe: () => {} }) }),
    unsubscribe: () => {},
  }),
}));

import { useRateLimitHitTypes } from "@/hooks/useRateLimitHitTypes";
import { useRateLimitHitsSummary } from "@/hooks/useRateLimitHitsSummary";
import { RateLimitHitsSummaryCard } from "@/components/audit/RateLimitHitsSummaryCard";
import { renderHook } from "@testing-library/react";

beforeEach(() => {
  rpcState.typesError = null;
  rpcState.summaryPayload = null;
});

describe("aba de limite de notificacoes: erro escondido e payload cru (E040)", () => {
  it("tipos: falha no RPC expoe error em vez de virar filtro vazio", async () => {
    rpcState.typesError = "falha nos tipos";
    const { result } = renderHook(() => useRateLimitHitTypes());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe("falha nos tipos");
    expect(result.current.types).toEqual([]);
  });

  it("resumo: hourly_buckets nao-lista renderiza vazio sem lancar", async () => {
    rpcState.summaryPayload = {
      top_recipient: null,
      hourly_buckets: { not: "a list" },
      window_hours: 24,
    };

    const { result } = renderHook(() => useRateLimitHitsSummary());
    await waitFor(() => expect(result.current.loading).toBe(false));

    // O payload cru nao pode vazar para o estado: o card faria `.map` em objeto.
    expect(Array.isArray(result.current.hourlyBuckets)).toBe(true);
    expect(result.current.hourlyBuckets).toEqual([]);
  });

  it("resumo: card sem topRecipient e sem buckets nao quebra o render", async () => {
    rpcState.summaryPayload = {
      top_recipient: null,
      hourly_buckets: { not: "a list" },
      window_hours: 24,
    };

    render(<RateLimitHitsSummaryCard onFilterRecipient={() => {}} reloadKey={1} />);

    expect(await screen.findByText(/Sem hits nas últimas 24 horas/i)).toBeTruthy();
    expect(screen.getByText(/Total: 0/)).toBeTruthy();
  });
});