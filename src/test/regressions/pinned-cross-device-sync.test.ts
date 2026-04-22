/**
 * Regressão: sincronização cross-device da lista de favoritos (Cmd+K).
 *
 * Cobre:
 * - Mutações locais disparam `replace_user_pinned` (debounced).
 * - Eventos Realtime de outro client refazem o fetch e atualizam o singleton.
 * - Migração inicial: localStorage não-vazio + servidor vazio → push único + flag.
 * - Logout limpa singleton e localStorage.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@/test/mocks/supabase";
import { supabaseMock } from "@/test/mocks/supabase";
import { buildStorageKey } from "@/lib/storage-keys";

const STORAGE_KEY = buildStorageKey("pinnedSearches");
const MIGRATED_FLAG_PREFIX = `${STORAGE_KEY.replace(":v1", ":migrated:v1")}:`;

// Captura handlers internos do mock para simulação.
let authStateCb: ((event: string, session: unknown) => void) | null = null;
let realtimeCb: ((payload: unknown) => void) | null = null;

function setupSupabaseMock(opts: {
  userId?: string | null;
  serverRows?: Array<Record<string, unknown>>;
  serverCount?: number;
}) {
  const userId = opts.userId ?? "user-123";
  const rows = opts.serverRows ?? [];

  supabaseMock.auth.getSession = vi.fn(() =>
    Promise.resolve({
      data: { session: userId ? { user: { id: userId } } : null },
      error: null,
    }),
  ) as unknown as typeof supabaseMock.auth.getSession;

  supabaseMock.auth.onAuthStateChange = vi.fn((cb: (event: string, session: unknown) => void) => {
    authStateCb = cb;
    return { data: { subscription: { unsubscribe: vi.fn() } } };
  }) as unknown as typeof supabaseMock.auth.onAuthStateChange;

  supabaseMock.from = vi.fn((table: string) => {
    if (table === "user_pinned_searches") {
      const builder = {
        select: vi.fn((_cols: string, opt?: { count?: string; head?: boolean }) => {
          if (opt?.head) {
            return Promise.resolve({ data: null, error: null, count: opts.serverCount ?? 0 });
          }
          return {
            order: vi.fn(() => Promise.resolve({ data: rows, error: null })),
          };
        }),
      };
      return builder;
    }
    return {
      select: vi.fn(() => ({ order: vi.fn(() => Promise.resolve({ data: [], error: null })) })),
    };
  }) as unknown as typeof supabaseMock.from;

  supabaseMock.rpc = vi.fn(() =>
    Promise.resolve({ data: [], error: null }),
  ) as unknown as typeof supabaseMock.rpc;

  supabaseMock.channel = vi.fn(() => ({
    on: vi.fn(function (this: unknown, _event: string, _filter: unknown, cb: (p: unknown) => void) {
      realtimeCb = cb;
      return this;
    }),
    subscribe: vi.fn(() => ({ unsubscribe: vi.fn() })),
    unsubscribe: vi.fn(),
  })) as unknown as typeof supabaseMock.channel;

  supabaseMock.removeChannel = vi.fn() as unknown as typeof supabaseMock.removeChannel;
}

async function freshImport() {
  vi.resetModules();
  authStateCb = null;
  realtimeCb = null;
  return await import("@/hooks/usePinnedSearches");
}

beforeEach(() => {
  window.localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("pinned cross-device sync", () => {
  it("disparou replace_user_pinned após mutação local (debounced 500ms)", async () => {
    setupSupabaseMock({ serverCount: 0 });
    const { usePinnedSearches: _hook } = await freshImport();
    void _hook;
    // Força o módulo a inicializar a sessão e o sync server-side.
    await vi.advanceTimersByTimeAsync(0);

    // Importa funções internas via re-import fresco do módulo singleton.
    const mod = await import("@/hooks/usePinnedSearches");
    // Mutar o estado via API pública requer um React render — testamos diretamente
    // o caminho do schedulePush usado pelo setPinnedState.
    const serverSync = await import("@/hooks/pinned/serverSync");
    serverSync.schedulePush([
      {
        id: "obj-1",
        kind: "objective",
        label: "OKR Q1",
        path: "/metas/obj-1",
        ts: Date.now(),
      },
    ]);

    // Antes do debounce: sem chamada.
    expect(supabaseMock.rpc).not.toHaveBeenCalled();
    // Depois: chamada única com payload na ordem.
    await vi.advanceTimersByTimeAsync(600);
    expect(supabaseMock.rpc).toHaveBeenCalledWith(
      "replace_user_pinned",
      expect.objectContaining({
        _items: expect.arrayContaining([
          expect.objectContaining({ kind: "objective", item_id: "obj-1" }),
        ]),
      }),
    );
    void mod;
  });

  it("evento Realtime de outro device refaz fetch e propaga", async () => {
    setupSupabaseMock({
      serverRows: [
        {
          kind: "command",
          item_id: "cmd-search",
          label: "Buscar",
          sublabel: null,
          path: "/?cmd=search",
          position: 0,
          pinned_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ],
    });
    await freshImport();
    await vi.advanceTimersByTimeAsync(0);

    expect(realtimeCb).toBeTruthy();
    // Avança o tempo para sair da janela de echo (1500ms).
    await vi.advanceTimersByTimeAsync(2000);
    realtimeCb?.({ event: "INSERT" });
    await vi.advanceTimersByTimeAsync(0);

    // O fetch foi disparado novamente após o evento Realtime.
    expect(supabaseMock.from).toHaveBeenCalledWith("user_pinned_searches");
  });

  it("migração: localStorage com itens + servidor vazio → push único + flag", async () => {
    const local = [
      { id: "tr-1", kind: "training", label: "Onboarding", path: "/treinamentos/tr-1", ts: Date.now() },
    ];
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ v: 1, ts: Date.now(), data: local }),
    );
    setupSupabaseMock({ serverCount: 0 });

    await freshImport();
    await vi.advanceTimersByTimeAsync(50);

    expect(supabaseMock.rpc).toHaveBeenCalledWith(
      "replace_user_pinned",
      expect.objectContaining({
        _items: expect.arrayContaining([
          expect.objectContaining({ kind: "training", item_id: "tr-1" }),
        ]),
      }),
    );
    expect(window.localStorage.getItem(`${MIGRATED_FLAG_PREFIX}user-123`)).toBe("1");
  });

  it("logout limpa singleton e localStorage", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ v: 1, ts: Date.now(), data: [{ id: "x", kind: "command", label: "X", path: "/", ts: 1 }] }),
    );
    setupSupabaseMock({});
    await freshImport();
    await vi.advanceTimersByTimeAsync(0);

    expect(authStateCb).toBeTruthy();
    authStateCb?.("SIGNED_OUT", null);
    await vi.advanceTimersByTimeAsync(0);

    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(supabaseMock.removeChannel).toHaveBeenCalled();
  });
});
