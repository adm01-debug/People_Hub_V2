/**
 * Camada de sincronização server-side para favoritos (Cmd+K).
 * Local-first: o singleton em memória + localStorage continuam sendo a fonte
 * visual; este módulo apenas espelha as mudanças no servidor (RPC atômica
 * `replace_user_pinned`) e escuta Realtime para propagação cross-device.
 */
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { RecentItem } from "@/hooks/useRecentSearches";
import { buildStorageKey } from "@/lib/storage-keys";

export type ServerSyncSource = "server" | "realtime";
export type ServerSyncStatus = "idle" | "syncing" | "synced" | "error";

const MIGRATED_FLAG_KEY = buildStorageKey("pinnedSearches").replace(":v1", ":migrated:v1");
const ECHO_WINDOW_MS = 1500;
const PUSH_DEBOUNCE_MS = 500;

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
let lastPushAt = 0;
let callbacks: ServerSyncCallbacks | null = null;
let pendingItems: RecentItem[] | null = null;
let started = false;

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
  callbacks.applyRemote(rowsToItems((data ?? []) as ServerRow[]), source);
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
    callbacks.onStatus("error", "server", error);
    return;
  }
  callbacks.onStatus("synced", "server");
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
  pendingItems = null;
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

/**
 * Inicializa o sync server-side. Idempotente — chamadas extras são no-op.
 */
export function startServerSync(cb: ServerSyncCallbacks) {
  if (started) return;
  started = true;
  callbacks = cb;
  if (typeof window === "undefined") return;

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
 * Agenda um push para o servidor (debounced). Ignora se não houver sessão.
 */
export function schedulePush(items: RecentItem[]) {
  if (!currentUserId) return;
  pendingItems = items;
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
