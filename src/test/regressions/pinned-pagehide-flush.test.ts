/**
 * Regressão: flush de mutações pendentes no `pagehide` via `navigator.sendBeacon`
 * (com fallback para `fetch keepalive`). Garante que mudanças locais nos
 * favoritos do Cmd+K sejam entregues ao backend mesmo quando o usuário fecha
 * a aba/preview antes do debounce de 500ms (`schedulePush`) disparar.
 *
 * Cenários cobertos:
 * 1. `pagehide` com push pendente (timer ativo) → cancela timer e envia via sendBeacon.
 * 2. sendBeacon retorna `false` → fallback para `fetch` com `keepalive: true`.
 * 3. Ausência de `navigator.sendBeacon` → fallback direto para `fetch keepalive`.
 * 4. Sem sessão ativa → `pagehide` não dispara entrega (no-op).
 * 5. Sem mutação pendente → `pagehide` é no-op (não chama beacon nem fetch).
 * 6. Payload do beacon contém `_items` na ordem correta com shape esperado pelo RPC.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@/test/mocks/supabase";
import { supabaseMock } from "@/test/mocks/supabase";

let authStateCb: ((event: string, session: unknown) => void) | null = null;

function setupSupabaseMock(opts: { userId?: string | null } = {}) {
  const userId = opts.userId === undefined ? "user-pagehide" : opts.userId;
  supabaseMock.auth.getSession = vi.fn(() =>
    Promise.resolve({
      data: { session: userId ? { user: { id: userId } } : null },
      error: null,
    }),
  ) as unknown as typeof supabaseMock.auth.getSession;
  supabaseMock.auth.onAuthStateChange = vi.fn(
    (cb: (event: string, session: unknown) => void) => {
      authStateCb = cb;
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    },
  ) as unknown as typeof supabaseMock.auth.onAuthStateChange;

  supabaseMock.from = vi.fn(() => ({
    select: vi.fn((_cols: string, opt?: { count?: string; head?: boolean }) => {
      if (opt?.head) {
        return Promise.resolve({ data: null, error: null, count: 0 });
      }
      return {
        order: vi.fn(() => Promise.resolve({ data: [], error: null })),
      };
    }),
  })) as unknown as typeof supabaseMock.from;

  supabaseMock.rpc = vi.fn(() =>
    Promise.resolve({ data: [], error: null }),
  ) as unknown as typeof supabaseMock.rpc;

  // Channel chainable: .on(...).subscribe() — necessário porque ensureChannel
  // chama supabase.channel(...).on(...).subscribe() após onSignedIn.
  const chainable = {
    on: vi.fn(function (this: unknown) {
      return chainable;
    }),
    subscribe: vi.fn(() => ({ unsubscribe: vi.fn() })),
    unsubscribe: vi.fn(),
  };
  supabaseMock.channel = vi.fn(
    () => chainable,
  ) as unknown as typeof supabaseMock.channel;
  supabaseMock.removeChannel = vi.fn() as unknown as typeof supabaseMock.removeChannel;
}

function fireEvent(name: "pagehide" | "focus") {
  window.dispatchEvent(new Event(name));
}

async function freshImport() {
  vi.resetModules();
  authStateCb = null;
  const mod = await import("@/hooks/pinned/serverSync");
  // O módulo `usePinnedSearches` é quem chama startServerSync na carga; aqui
  // importamos diretamente o serverSync, então precisamos iniciar manualmente
  // com callbacks no-op para o teste.
  mod.startServerSync({
    applyRemote: () => {},
    snapshot: () => [],
    onStatus: () => {},
  });
  // Permite que getSession() resolva e onSignedIn() defina currentUserId.
  await vi.runAllTimersAsync();
  await Promise.resolve();
  await Promise.resolve();
  return mod;
}

const SAMPLE_ITEM = {
  id: "obj-pagehide-1",
  kind: "objective" as const,
  label: "Meta Q4",
  path: "/metas/obj-pagehide-1",
  ts: 1_700_000_000_000,
};

beforeEach(() => {
  window.localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  try {
    Object.defineProperty(window.navigator, "sendBeacon", {
      configurable: true,
      writable: true,
      value: undefined,
    });
  } catch {
    // ignore
  }
});

type SendBeaconMock = ReturnType<typeof vi.fn<(url: string | URL, data?: BodyInit | null) => boolean>>;

describe("pinned pagehide flush", () => {
  it("envia via sendBeacon quando há push pendente no pagehide", async () => {
    setupSupabaseMock();
    const sendBeacon: SendBeaconMock = vi.fn(() => true);
    Object.defineProperty(window.navigator, "sendBeacon", {
      configurable: true,
      writable: true,
      value: sendBeacon,
    });
    const fetchSpy = vi.spyOn(window, "fetch").mockResolvedValue(new Response(""));

    const sync = await freshImport();
    await vi.advanceTimersByTimeAsync(0);

    sync.schedulePush([SAMPLE_ITEM]);
    // Antes do debounce (500ms): timer está pendente.
    expect(supabaseMock.rpc).not.toHaveBeenCalled();
    expect(sendBeacon).not.toHaveBeenCalled();

    // Dispara pagehide antes do debounce expirar.
    fireEvent("pagehide");

    // Beacon foi chamado com a URL do RPC e blob JSON.
    expect(sendBeacon).toHaveBeenCalledTimes(1);
    const [url, blob] = sendBeacon.mock.calls[0];
    expect(String(url)).toContain("/rest/v1/rpc/replace_user_pinned");
    expect(blob).toBeInstanceOf(Blob);
    expect((blob as Blob).type).toBe("application/json");

    // Fetch fallback NÃO deve ser usado quando beacon retornou true.
    expect(fetchSpy).not.toHaveBeenCalled();
    // RPC do supabase também não foi chamado (timer foi cancelado).
    expect(supabaseMock.rpc).not.toHaveBeenCalled();
  });

  it("usa fetch keepalive como fallback quando sendBeacon retorna false", async () => {
    setupSupabaseMock();
    const sendBeacon: SendBeaconMock = vi.fn(() => false);
    Object.defineProperty(window.navigator, "sendBeacon", {
      configurable: true,
      writable: true,
      value: sendBeacon,
    });
    const fetchSpy = vi.spyOn(window, "fetch").mockResolvedValue(new Response(""));

    const sync = await freshImport();
    await vi.advanceTimersByTimeAsync(0);

    sync.schedulePush([SAMPLE_ITEM]);
    fireEvent("pagehide");

    expect(sendBeacon).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [, init] = fetchSpy.mock.calls[0];
    expect(init).toMatchObject({
      method: "POST",
      keepalive: true,
    });
    expect((init as RequestInit).headers).toMatchObject({
      "Content-Type": "application/json",
    });
  });

  it("usa fetch keepalive direto quando navigator.sendBeacon não existe", async () => {
    setupSupabaseMock();
    // Garante ausência de sendBeacon (simula browser legado).
    Object.defineProperty(window.navigator, "sendBeacon", {
      configurable: true,
      writable: true,
      value: undefined,
    });
    const fetchSpy = vi.spyOn(window, "fetch").mockResolvedValue(new Response(""));

    const sync = await freshImport();
    await vi.advanceTimersByTimeAsync(0);

    sync.schedulePush([SAMPLE_ITEM]);
    fireEvent("pagehide");

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(String(url)).toContain("/rest/v1/rpc/replace_user_pinned");
    expect((init as RequestInit).keepalive).toBe(true);
  });

  it("é no-op quando não há sessão ativa", async () => {
    setupSupabaseMock({ userId: null });
    const sendBeacon: SendBeaconMock = vi.fn(() => true);
    Object.defineProperty(window.navigator, "sendBeacon", {
      configurable: true,
      writable: true,
      value: sendBeacon,
    });
    const fetchSpy = vi.spyOn(window, "fetch").mockResolvedValue(new Response(""));

    const sync = await freshImport();
    await vi.advanceTimersByTimeAsync(0);

    // schedulePush sem sessão apenas marca pendência local — não enfileira push.
    sync.schedulePush([SAMPLE_ITEM]);
    fireEvent("pagehide");

    expect(sendBeacon).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("é no-op quando não há mutação pendente", async () => {
    setupSupabaseMock();
    const sendBeacon: SendBeaconMock = vi.fn(() => true);
    Object.defineProperty(window.navigator, "sendBeacon", {
      configurable: true,
      writable: true,
      value: sendBeacon,
    });
    const fetchSpy = vi.spyOn(window, "fetch").mockResolvedValue(new Response(""));

    await freshImport();
    await vi.advanceTimersByTimeAsync(0);

    fireEvent("pagehide");

    expect(sendBeacon).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("payload do beacon contém _items com shape correto e ordem preservada", async () => {
    setupSupabaseMock();
    const sendBeacon: SendBeaconMock = vi.fn(() => true);
    Object.defineProperty(window.navigator, "sendBeacon", {
      configurable: true,
      writable: true,
      value: sendBeacon,
    });

    const sync = await freshImport();

    const items = [
      { id: "a", kind: "objective" as const, label: "A", path: "/a", ts: 1 },
      { id: "b", kind: "training" as const, label: "B", sublabel: "sub", path: "/b", ts: 2 },
      { id: "c", kind: "command" as const, label: "C", path: "/c", ts: 3 },
    ];

    // Captura o body passado ao construtor de Blob — jsdom Blob não preserva
    // o conteúdo de forma confiável via .text() / Response.
    const blobBodies: string[] = [];
    const OriginalBlob = window.Blob;
    const BlobSpy = vi.fn((parts: BlobPart[], options?: BlobPropertyBag) => {
      blobBodies.push(
        parts.map((p) => (typeof p === "string" ? p : "")).join(""),
      );
      return new OriginalBlob(parts, options);
    });
    Object.defineProperty(window, "Blob", {
      configurable: true,
      writable: true,
      value: BlobSpy,
    });

    sync.schedulePush(items);
    fireEvent("pagehide");

    Object.defineProperty(window, "Blob", {
      configurable: true,
      writable: true,
      value: OriginalBlob,
    });

    expect(sendBeacon).toHaveBeenCalledTimes(1);
    expect(blobBodies).toHaveLength(1);
    const parsed = JSON.parse(blobBodies[0]);
    expect(parsed).toEqual({
      _items: [
        expect.objectContaining({ kind: "objective", item_id: "a", label: "A", path: "/a", sublabel: "" }),
        expect.objectContaining({ kind: "training", item_id: "b", label: "B", path: "/b", sublabel: "sub" }),
        expect.objectContaining({ kind: "command", item_id: "c", label: "C", path: "/c", sublabel: "" }),
      ],
    });
    // pinned_at deve ser ISO string (não timestamp numérico).
    for (const it of parsed._items) {
      expect(typeof it.pinned_at).toBe("string");
      expect(() => new Date(it.pinned_at).toISOString()).not.toThrow();
    }
  });
});
