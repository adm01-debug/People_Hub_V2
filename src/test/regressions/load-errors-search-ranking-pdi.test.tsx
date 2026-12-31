import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createElement } from "react";

// Guarda de regressao (E037): busca global, ranking de aprendizagem e PDI por
// colaborador engoliam o `error` do Supabase e mostravam lista vazia / cabecalho
// vazio como se nao houvesse dado.
const failures = new Map<string, string>();
const rpcFailures = new Map<string, string>();

function makeBuilder(table: string) {
  const msg = failures.get(table);
  const result = msg
    ? { data: null, error: { message: msg, code: "500" } }
    : { data: [], error: null };
  /* eslint-disable @typescript-eslint/no-explicit-any, prefer-const */
  let proxy: any;
  const handler: ProxyHandler<Record<string, unknown>> = {
    get(target, prop: string) {
      if (prop === "then") {
        return (resolve: (v: unknown) => unknown) => Promise.resolve(result).then(resolve);
      }
      if (prop === "maybeSingle" || prop === "single") {
        return () => Promise.resolve(msg ? { data: null, error: { message: msg, code: "500" } } : { data: null, error: null });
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
    rpc: (fn: string) => {
      const msg = rpcFailures.get(fn);
      return Promise.resolve(msg ? { data: null, error: { message: msg, code: "500" } } : { data: [], error: null });
    },
    channel: () => ({ on: () => ({ subscribe: () => ({ unsubscribe: () => {} }) }) }),
    removeChannel: () => {},
  },
}));

// Objeto estavel: `useEffect` do hook depende de `user`; devolver objeto novo a
// cada render dispara loop infinito de fetch.
const { authValue } = vi.hoisted(() => ({
  authValue: { user: { id: "u1" }, roles: ["admin"], loading: false, hasRole: () => true },
}));

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => authValue }));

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

vi.mock("@/lib/notifications", () => ({ createNotification: vi.fn(async () => {}) }));

import { useGlobalSearchIndex } from "@/hooks/useGlobalSearchIndex";
import { useLearningLeaderboard } from "@/hooks/useLearningPaths";
import { usePDIByEmployee } from "@/hooks/usePDIByEmployee";

const wrap = ({ children }: { children: ReactNode }) =>
  createElement(
    QueryClientProvider,
    { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
    children,
  );

beforeEach(() => {
  failures.clear();
  rpcFailures.clear();
});

describe("erro de carga em busca, ranking e PDI", () => {
  it("expõe falha da busca global em vez de indice vazio", async () => {
    failures.set("objectives", "permission denied for table objectives");
    const { result } = renderHook(() => useGlobalSearchIndex(true));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toContain("objetivos");
    expect(result.current.error).toContain("permission denied");
    expect(result.current.data).toBeNull();
  });

  it("expõe falha do ranking de aprendizagem", async () => {
    rpcFailures.set("get_learning_leaderboard", "function get_learning_leaderboard does not exist");
    const { result } = renderHook(() => useLearningLeaderboard(15));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toContain("get_learning_leaderboard");
    expect(result.current.rows).toEqual([]);
  });

  it("expõe falha do perfil no PDI por colaborador", async () => {
    failures.set("profiles", "permission denied for table profiles");
    const { result } = renderHook(() => usePDIByEmployee("emp-1"), { wrapper: wrap });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.profileError).toContain("permission denied");
    expect(result.current.profile).toBeNull();
  });
});
