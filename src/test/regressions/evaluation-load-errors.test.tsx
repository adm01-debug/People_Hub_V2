import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createElement } from "react";

// Guarda de regressao: sem leitura de `error` do Supabase, uma falha de rede
// vira "lista vazia" e a tela mostra como se nao houvesse dado (zero mentiroso).
const failures = new Map<string, string>();

function makeBuilder(table: string) {
  const msg = failures.get(table);
  const result = msg
    ? { data: null, error: { message: msg, code: "500" } }
    : { data: table === "evaluations" ? null : [], error: null };
  /* eslint-disable @typescript-eslint/no-explicit-any, prefer-const */
  let proxy: any;
  const handler: ProxyHandler<Record<string, unknown>> = {
    get(target, prop: string) {
      if (prop === "then") {
        return (resolve: (v: unknown) => unknown) => Promise.resolve(result).then(resolve);
      }
      if (prop === "maybeSingle" || prop === "single") {
        return () =>
          Promise.resolve(
            msg ? { data: null, error: { message: msg, code: "500" } } : { data: null, error: null },
          );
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

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => makeBuilder(table),
    rpc: () => Promise.resolve({ data: [], error: null }),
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
  createRealtimeChannel: () => ({ on: () => ({ subscribe: () => ({ unsubscribe: () => {} }) }), unsubscribe: () => {} }),
}));

vi.mock("@/lib/notifications", () => ({
  createNotification: vi.fn(async () => {}),
}));

import { toast } from "@/hooks/use-toast";
import { useDevelopmentReport } from "@/hooks/useDevelopmentReport";
import { useEvaluationDetail } from "@/hooks/useEvaluationDetail";
import { useEvaluationsList } from "@/hooks/useEvaluationsList";

const wrap = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) }, children);

beforeEach(() => {
  failures.clear();
  vi.mocked(toast).mockClear();
});

describe("erros de carga em avaliação e relatório (E036)", () => {
  it("relatório: falha em training_enrollments expõe error e não finge relatório zerado", async () => {
    failures.set("training_enrollments", "falha no treino");
    const { result } = renderHook(
      () => useDevelopmentReport({ from: "2026-01-01", to: "2026-12-31" } as never),
      { wrapper: wrap },
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe("falha no treino");
    expect(result.current.enrollments).toEqual([]);
  });

  it("formulário: falha em evaluation_ratings expõe error e zera o estado", async () => {
    failures.set("evaluation_ratings", "falha nas notas");
    const { result } = renderHook(() => useEvaluationDetail("eval-1"), { wrapper: wrap });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe("falha nas notas");
    expect(result.current.ratings).toEqual([]);
    expect(result.current.evaluation).toBeNull();
  });

  it("lista: falha em evaluations dispara toast destrutivo em vez de lista vazia silenciosa", async () => {
    failures.set("evaluations", "falha na lista");
    renderHook(() => useEvaluationsList(), { wrapper: wrap });

    await waitFor(() => expect(toast).toHaveBeenCalled());
    const call = vi.mocked(toast).mock.calls[0][0];
    expect(call.variant).toBe("destructive");
    expect(String(call.description)).toContain("falha na lista");
  });
});