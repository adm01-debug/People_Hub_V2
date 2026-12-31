import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";

const T = vi.hoisted(() => ({
  select: { data: [] as unknown[], error: null as null | { message: string } },
  insert: { error: null as null | { message: string } },
  toast: vi.fn(),
  // O `T.select` é lido só no último `then`, então mudar o objeto no meio do
  // teste não basta: o hook precisa disparar um novo SELECT.
  fetches: 0,
}));

vi.mock("@/integrations/supabase/client", () => {
  const builder: Record<string, unknown> = {};
  const chain = () => builder;
  builder.select = chain;
  builder.eq = chain;
  builder.order = chain;
  builder.limit = chain;
  // E042: o hook filtra por periodo (gte) e pagina (range) em vez de usar limit.
  builder.gte = chain;
  builder.range = chain;
  builder.insert = () => Promise.resolve(T.insert);
  builder.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => {
    T.fetches += 1;
    return Promise.resolve(T.select).then(resolve, reject);
  };
  return {
    supabase: { from: () => builder, removeChannel: vi.fn() },
  };
});

// Objeto estável: se `createRealtimeChannel` devolver um canal novo a cada
// render, o efeito de realtime roda em loop e o teste nunca estabiliza.
const CANAL = vi.hoisted(() => ({ unsubscribe: vi.fn() }));

vi.mock("@/lib/realtime", () => ({
  createRealtimeChannel: () => CANAL,
}));

const USUARIO = vi.hoisted(() => ({ id: "u-1" }));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: USUARIO }),
}));

vi.mock("@/hooks/use-toast", () => ({ toast: T.toast }));

// O hook le a janela do banco de horas para saber ate onde buscar o historico.
vi.mock("@/hooks/ponto/useShiftConfig", () => ({
  useShiftConfig: () => ({ config: { compensationWindowDays: 180 } }),
}));

import { usePonto } from "@/hooks/ponto/usePonto";

beforeEach(() => {
  T.fetches = 0;
  T.select = { data: [], error: null };
  T.insert = { error: null };
  T.toast.mockClear();
});

describe("usePonto — erro ao registrar batida (HK-023)", () => {
  it("emite aviso destrutivo e devolve falha quando o insert erra", async () => {
    T.insert = { error: { message: "boom" } };
    const { result } = renderHook(() => usePonto());
    await waitFor(() => expect(T.fetches).toBeGreaterThan(0));

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.handleAction("check_in");
    });

    expect(ok).toBe(false);
    expect(T.toast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Batida não registrada",
        variant: "destructive",
      }),
    );
    expect(result.current.lastEntry).toBeNull();
  });

  it("devolve sucesso e atualiza a última batida quando o insert funciona", async () => {
    const { result } = renderHook(() => usePonto());
    await waitFor(() => expect(T.fetches).toBeGreaterThan(0));

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.handleAction("check_in");
    });

    expect(ok).toBe(true);
    expect(T.toast).not.toHaveBeenCalled();
    expect(result.current.lastEntry).not.toBeNull();
  });
});

describe("usePonto — erro ao carregar o histórico", () => {
  it("expõe loadError em vez de engolir a falha", async () => {
    T.select = { data: [], error: { message: "sem rede" } };
    const { result } = renderHook(() => usePonto());
    await waitFor(() => expect(result.current.loadError).toBe("sem rede"));
    expect(result.current.entries).toEqual([]);
  });

  it("limpa loadError no refresh bem-sucedido", async () => {
    T.select = { data: [], error: { message: "sem rede" } };
    const { result } = renderHook(() => usePonto());
    await waitFor(() => expect(result.current.loadError).toBe("sem rede"));

    T.select = { data: [], error: null };
    const antes = T.fetches;
    await act(async () => {
      await result.current.refresh();
    });

    expect(T.fetches).toBeGreaterThan(antes);
    await waitFor(() => expect(result.current.loadError).toBeNull());
  });
});
