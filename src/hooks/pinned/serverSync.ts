/**
 * Camada de sincronização server-side para favoritos (Cmd+K).
 * Local-first: o singleton em memória + localStorage continuam sendo a fonte
 * visual; este módulo apenas espelha as mudanças no servidor (RPC atômica
 * `replace_user_pinned`) e escuta Realtime para propagação cross-device.
 *
 * Resiliência:
 *  - Push debounced (500ms) + flush síncrono via `sendBeacon` no `pagehide`.
 *  - Retry com backoff exponencial (1s, 2s, 4s, 8s, 16s — máx 5 tentativas).
 *  - Marker `pendingMutationAt` em localStorage para detectar mutações locais
 *    pendentes e evitar que o fetch inicial sobrescreva mudanças não-pushed.
 *  - Listener `focus` para retomar push pendente quando o usuário volta à aba.
 */
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { RecentItem } from "@/hooks/useRecentSearches";
import { buildStorageKey } from "@/lib/storage-keys";
import {
  clearPendingMarker,
  getPendingMarker,
  setPendingMarker,
} from "@/lib/pendingMutationMarker";

export type ServerSyncSource = "server" | "realtime";
export type ServerSyncStatus = "idle" | "syncing" | "synced" | "error";

const MIGRATED_FLAG_KEY = buildStorageKey("pinnedSearches").replace(":v1", ":migrated:v1");
const ECHO_WINDOW_MS = 1500;
const PUSH_DEBOUNCE_MS = 500;

/** Atrasos do backoff exponencial entre tentativas de retry de push. */
const RETRY_BACKOFF_MS = [1_000, 2_000, 4_000, 8_000, 16_000];

export interface ServerRow {
  kind: string;
  item_id: string;
  label: string;
  sublabel: string | null;
  path: string;
  position: number;
  pinned_at: string;
  updated_at: string;
}

interface ServerSyncCallbacks {
  /** Aplica a lista vinda do servidor ao state singleton (local). */
  applyRemote(items: RecentItem[], source: ServerSyncSource): void;
  /** Snapshot atual do state singleton, usado em pushes/migração. */
  snapshot(): RecentItem[];
  /** Reportar mudanças de status de sync server-side. */
  onStatus(status: ServerSyncStatus, source: ServerSyncSource | null, error?: unknown): void;
  /** Disparado quando o push falha após esgotar todos os retries. */
  onPersistentFailure?(error: unknown): void;
}

function rowsToItems(rows: ServerRow[]): RecentItem[] {
  return [...rows]
    .sort((a, b) => a.position - b.position)
    .map((r) => ({
      id: r.item_id,
      kind: r.kind as RecentItem["kind"],
      label: r.label,
      sublabel: r.sublabel ?? undefined,
      path: r.path,
      ts: new Date(r.pinned_at).getTime(),
    }));
}

function itemsToPayload(items: RecentItem[]) {
  return items.map((it) => ({
    kind: it.kind,
    item_id: it.id,
    label: it.label,
    sublabel: it.sublabel ?? "",
    path: it.path,
    pinned_at: new Date(it.ts).toISOString(),
  }));
}

let currentUserId: string | null = null;
let channel: RealtimeChannel | null = null;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let retryAttempt = 0;
let lastPushAt = 0;
let callbacks: ServerSyncCallbacks | null = null;
let pendingItems: RecentItem[] | null = null;
let started = false;

function clearRetry() {
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  retryAttempt = 0;
}

async function fetchAndApply(source: ServerSyncSource) {
  if (!currentUserId || !callbacks) return;
  callbacks.onStatus("syncing", source);
  const { data, error } = await supabase
    .from("user_pinned_searches")
    .select("kind,item_id,label,sublabel,path,position,pinned_at,updated_at")
    .order("position", { ascending: true });
  if (error) {
    callbacks.onStatus("error", source, error);
    return;
  }
  const rows = (data ?? []) as ServerRow[];

  // Defesa cross-device/cross-tab: se há marker de mutação local mais novo que
  // a maior `updated_at` do servidor, NÃO sobrescrever local — em vez disso,
  // empurrar local para o servidor (LWW por timestamp).
  if (source === "server") {
    const pendingAt = getPendingMarker();
    if (pendingAt !== null && callbacks) {
      const serverMaxUpdated = rows.reduce((acc, r) => {
        const t = new Date(r.updated_at).getTime();
        return t > acc ? t : acc;
      }, 0);
      if (pendingAt > serverMaxUpdated) {
        const local = callbacks.snapshot();
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.debug(
            "[pinned] local pending mutation newer than server — pushing local",
            { pendingAt, serverMaxUpdated },
          );
        }
        await pushNow(local);
        return;
      }
    }
  }

  callbacks.applyRemote(rowsToItems(rows), source);
  callbacks.onStatus("synced", source);
}

async function pushNow(items: RecentItem[]) {
  if (!currentUserId || !callbacks) return;
  callbacks.onStatus("syncing", "server");
  lastPushAt = Date.now();
  const { error } = await supabase.rpc("replace_user_pinned", {
    _items: itemsToPayload(items),
  });
  if (error) {
    scheduleRetry(items, error);
    return;
  }
  // Sucesso: limpa pendência e qualquer retry agendado.
  clearRetry();
  clearPendingMarker();
  callbacks.onStatus("synced", "server");
}

function scheduleRetry(items: RecentItem[], error: unknown) {
  if (!callbacks) return;
  if (retryAttempt >= RETRY_BACKOFF_MS.length) {
    // Esgotou retries — reporta erro persistente e mantém pendingItems para
    // próxima oportunidade (nova mutação, focus, próximo login).
    pendingItems = items;
    callbacks.onStatus("error", "server", error);
    callbacks.onPersistentFailure?.(error);
    clearRetry();
    return;
  }
  const delay = RETRY_BACKOFF_MS[retryAttempt];
  retryAttempt++;
  pendingItems = items;
  // Mantém status "syncing" durante o retry para indicar trabalho em andamento.
  callbacks.onStatus("syncing", "server");
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.warn(`[pinned] push failed, retry #${retryAttempt} in ${delay}ms`, error);
  }
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = setTimeout(() => {
    retryTimer = null;
    const snap = pendingItems ?? items;
    void pushNow(snap);
  }, delay);
}

/**
 * Push síncrono via `sendBeacon` (com fallback para `fetch keepalive`).
 * Usado no `pagehide` para garantir entrega antes do unload da aba.
 */
function flushPushSync(items: RecentItem[]): boolean {
  if (!currentUserId) return false;
  if (typeof window === "undefined") return false;

  try {
    const url = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/rpc/replace_user_pinned`;
    const apikey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    const body = JSON.stringify({ _items: itemsToPayload(items) });

    // sendBeacon não permite headers customizados, mas o anon key precisa
    // viajar como query string OR usamos fetch keepalive (mais confiável aqui).
    // Estratégia: tentamos sendBeacon com Blob; se falhar, fetch keepalive.
    const blob = new Blob([body], { type: "application/json" });
    const beaconUrl = `${url}?apikey=${encodeURIComponent(apikey)}`;
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const ok = navigator.sendBeacon(beaconUrl, blob);
      if (ok) {
        lastPushAt = Date.now();
        return true;
      }
    }

    // Fallback: fetch com keepalive (Chrome, Edge, Safari recentes).
    void fetch(url, {
      method: "POST",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
        apikey,
        Authorization: `Bearer ${apikey}`,
      },
      body,
    }).catch(() => undefined);
    lastPushAt = Date.now();
    return true;
  } catch {
    return false;
  }
}

function ensureChannel() {
  if (!currentUserId || channel) return;
  channel = supabase
    .channel(`pinned:${currentUserId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "user_pinned_searches",
        filter: `user_id=eq.${currentUserId}`,
      },
      () => {
        // Echo guard: ignora eventos disparados pelo nosso próprio RPC recente.
        if (Date.now() - lastPushAt < ECHO_WINDOW_MS) return;
        void fetchAndApply("realtime");
      },
    )
    .subscribe();
}

function teardownChannel() {
  if (channel) {
    void supabase.removeChannel(channel);
    channel = null;
  }
}

async function migrateIfNeeded() {
  if (!currentUserId || !callbacks) return;
  if (typeof window === "undefined") return;
  const flagKey = `${MIGRATED_FLAG_KEY}:${currentUserId}`;
  if (window.localStorage.getItem(flagKey)) return;
  const local = callbacks.snapshot();
  if (local.length === 0) {
    window.localStorage.setItem(flagKey, "1");
    return;
  }
  const { count, error } = await supabase
    .from("user_pinned_searches")
    .select("*", { count: "exact", head: true });
  if (error) return;
  if ((count ?? 0) === 0) {
    await pushNow(local);
  }
  window.localStorage.setItem(flagKey, "1");
}

async function onSignedIn(userId: string) {
  if (currentUserId === userId) return;
  currentUserId = userId;
  await migrateIfNeeded();
  await fetchAndApply("server");
  ensureChannel();
}

function onSignedOut() {
  currentUserId = null;
  teardownChannel();
  if (pushTimer) {
    clearTimeout(pushTimer);
    pushTimer = null;
  }
  clearRetry();
  pendingItems = null;
  clearPendingMarker();
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(buildStorageKey("pinnedSearches"));
    } catch {
      // ignore
    }
  }
  if (callbacks) {
    callbacks.applyRemote([], "server");
    callbacks.onStatus("idle", null);
  }
}

function attachLifecycleListeners() {
  if (typeof window === "undefined") return;

  // Flush no `pagehide` (cobre BFCache, mobile, e fechamento normal).
  window.addEventListener("pagehide", () => {
    if (!currentUserId) return;
    if (pushTimer && pendingItems) {
      clearTimeout(pushTimer);
      pushTimer = null;
      flushPushSync(pendingItems);
      pendingItems = null;
    } else if (pendingItems) {
      // Já há retry agendado mas vamos tentar entregar agora também.
      flushPushSync(pendingItems);
    }
  });

  // Quando a aba volta ao foco, retomar push pendente (provavelmente rede voltou).
  window.addEventListener("focus", () => {
    if (!currentUserId) return;
    if (pendingItems && !pushTimer) {
      // Reseta backoff: foco do usuário é boa hora para tentar de novo do zero.
      clearRetry();
      const snap = pendingItems;
      pendingItems = null;
      void pushNow(snap);
    }
  });
}

/**
 * Inicializa o sync server-side. Idempotente — chamadas extras são no-op.
 */
export function startServerSync(cb: ServerSyncCallbacks) {
  if (started) return;
  started = true;
  callbacks = cb;
  if (typeof window === "undefined") return;

  attachLifecycleListeners();

  supabase.auth.getSession().then(({ data }) => {
    const uid = data.session?.user?.id;
    if (uid) void onSignedIn(uid);
  });

  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") {
      onSignedOut();
      return;
    }
    const uid = session?.user?.id;
    if (uid) void onSignedIn(uid);
  });
}

/**
 * Agenda um push para o servidor (debounced). Sempre marca pendência local
 * em localStorage — mesmo sem sessão — para que outra aba/reload veja a
 * mutação como mais nova que o servidor.
 */
export function schedulePush(items: RecentItem[]) {
  setPendingMarker();
  if (!currentUserId) return;
  pendingItems = items;
  // Nova mutação cancela retry em andamento — recomeça do debounce normal.
  clearRetry();
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = null;
    if (pendingItems) {
      const snap = pendingItems;
      pendingItems = null;
      void pushNow(snap);
    }
  }, PUSH_DEBOUNCE_MS);
}

/**
 * Força flush imediato do push pendente (usado por `clear()` para feedback rápido).
 */
export function flushPush() {
  if (!currentUserId) return;
  if (pushTimer) {
    clearTimeout(pushTimer);
    pushTimer = null;
  }
  if (pendingItems) {
    const snap = pendingItems;
    pendingItems = null;
    void pushNow(snap);
  }
}

/** Indica se há sessão ativa (usado pelo hook para escolher o source default). */
export function isServerSyncActive(): boolean {
  return currentUserId !== null;
}
