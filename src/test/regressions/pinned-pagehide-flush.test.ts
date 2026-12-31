/**
 * Regressão (E087 / HK-025): flush de mutações pendentes no `pagehide` via
 * `fetch keepalive` com o token da sessão no header Authorization. A RPC
 * `replace_user_pinned` exige usuário logado — o antigo `navigator.sendBeacon`
 * mandava apenas o anon key e era rejeitado. Sem token, não envia nada.
 *
 * Cenários cobertos:
 * 1. `pagehide` com push pendente → cancela timer e envia fetch keepalive com Bearer do token.
 * 2. Sem token da sessão → `pagehide` não envia (no-op).
 * 3. Sem sessão ativa → `pagehide` não envia (no-op).
 * 4. Sem mutação pendente → `pagehide` é no-op.
 * 5. Payload contém `_items` com shape esperado pelo RPC e ordem preservada.
 * 6. `navigator.sendBeacon` nunca é usado (mesmo quando disponível).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@/test/mocks/supabase";
import { supabaseMock } from "@/test/mocks/supabase";



const SESSION_TOKEN = "jwt-pagehide-token";

function setupSupabaseMock(opts: { userId?: string | null; accessToken?: string | null } = {}) {
  const userId = opts.userId === undefined ? "user-pagehide" : opts.userId;
  const accessToken = opts.accessToken === undefined ? SESSION_TOKEN : opts.accessToken;
  supabaseMock.auth.getSession = vi.fn(() =>
    Promise.resolve({
      data: {
        session: userId
          ? { user: { id: userId }, access_token: accessToken ?? undefined }
          : null,
      },
      error: null,
    }),
  ) as unknown as typeof supabaseMock.auth.getSession;
  supabaseMock.auth.onAuthStateChange = vi.fn(
    (_cb: (event: string, session: unknown) => void) => {
      // authStateCb = _cb;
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
  // authStateCb = null;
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

describe("pinned pagehide flush", () => {
  it("envia via fetch keepalive com Bearer do token quando há push pendente no pagehide", async () => {
    setupSupabaseMock();
    const sendBeacon = vi.fn(() => true);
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
    expect(fetchSpy).not.toHaveBeenCalled();

    fireEvent("pagehide");

    expect(sendBeacon).not.toHaveBeenCalled();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(String(url)).toContain("/rest/v1/rpc/replace_user_pinned");
    expect(init).toMatchObject({ method: "POST", keepalive: true });
    expect((init as RequestInit).headers).toMatchObject({
      "Content-Type": "application/json",
      Authorization: `Bearer ${SESSION_TOKEN}`,
    });
    // Timer foi cancelado; a RPC do supabase não é chamada depois.
    await vi.advanceTimersByTimeAsync(5000);
    expect(supabaseMock.rpc).not.toHaveBeenCalled();
  });

  it("não envia quando a sessão ativa não tem access_token", async () => {
    setupSupabaseMock({ accessToken: null });
    const fetchSpy = vi.spyOn(window, "fetch").mockResolvedValue(new Response(""));

    const sync = await freshImport();
    await vi.advanceTimersByTimeAsync(0);

    sync.schedulePush([SAMPLE_ITEM]);
    fireEvent("pagehide");

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("é no-op quando não há sessão ativa", async () => {
    setupSupabaseMock({ userId: null });
    const fetchSpy = vi.spyOn(window, "fetch").mockResolvedValue(new Response(""));

    const sync = await freshImport();
    await vi.advanceTimersByTimeAsync(0);

    // schedulePush sem sessão apenas marca pendência local — não enfileira push.
    sync.schedulePush([SAMPLE_ITEM]);
    fireEvent("pagehide");

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("é no-op quando não há mutação pendente", async () => {
    setupSupabaseMock();
    const fetchSpy = vi.spyOn(window, "fetch").mockResolvedValue(new Response(""));

    await freshImport();
    await vi.advanceTimersByTimeAsync(0);

    fireEvent("pagehide");

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("payload contém _items com shape correto e ordem preservada", async () => {
    setupSupabaseMock();
    const fetchSpy = vi.spyOn(window, "fetch").mockResolvedValue(new Response(""));

    const sync = await freshImport();
    await vi.advanceTimersByTimeAsync(0);

    const items = [
      { id: "a", kind: "objective" as const, label: "A", path: "/a", ts: 1 },
      { id: "b", kind: "training" as const, label: "B", sublabel: "sub", path: "/b", ts: 2 },
    ];

    sync.schedulePush(items);
    fireEvent("pagehide");

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [, init] = fetchSpy.mock.calls[0];
    const payload = JSON.parse(String((init as RequestInit).body));
    expect(payload._items).toHaveLength(2);
    expect(payload._items[0]).toMatchObject({
      kind: "objective",
      item_id: "a",
      label: "A",
      path: "/a",
    });
    expect(payload._items[1]).toMatchObject({
      kind: "training",
      item_id: "b",
      label: "B",
      sublabel: "sub",
    });
  });
});
