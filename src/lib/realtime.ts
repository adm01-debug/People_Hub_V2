import { supabase } from "@/integrations/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { logger } from "@/lib/logger";

export type RealtimePostgresEvent = "INSERT" | "UPDATE" | "DELETE" | "*";

/* ── Lightweight status emitter (vanilla JS, no React dependency) ── */
type StatusListener = (name: string, status: RealtimeStatus) => void;
const statusListeners = new Set<StatusListener>();
export const realtimeStatusEmitter = {
  on(fn: StatusListener) { statusListeners.add(fn); return () => { statusListeners.delete(fn); }; },
  emit(name: string, status: RealtimeStatus) { statusListeners.forEach(fn => fn(name, status)); },
};

export interface TableSubscription {
  table: string;
  event?: RealtimePostgresEvent;
  filter?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onChange: (payload: any) => void;
}

export type RealtimeStatus =
  | "SUBSCRIBED"
  | "CHANNEL_ERROR"
  | "TIMED_OUT"
  | "CLOSED";

const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 30000;
const MAX_ATTEMPTS = 10;
const WARN_THROTTLE_MS = 60_000;

interface ReconnectState {
  attempts: number;
  timer: ReturnType<typeof setTimeout> | null;
  disposed: boolean;
  lastWarnAt: number;
  suppressedWarns: number;
  lastStatus: RealtimeStatus | "PENDING";
  lastStatusAt: number | null;
  lastError: string | null;
  createdAt: number;
  /** Subscrições registradas — necessárias para forçar reconexão. */
  subscriptions: TableSubscription[] | null;
  /** Callback opcional original — preservado para reconexões forçadas. */
  onStatusChange: ((status: RealtimeStatus, err?: Error) => void) | null;
  /** Referência para o canal vivo, usado por forceReconnect. */
  channel: RealtimeChannel | null;
}

const reconnectState = new Map<string, ReconnectState>();

function getState(name: string): ReconnectState {
  let s = reconnectState.get(name);
  if (!s) {
    s = {
      attempts: 0,
      timer: null,
      disposed: false,
      lastWarnAt: 0,
      suppressedWarns: 0,
      lastStatus: "PENDING",
      lastStatusAt: null,
      lastError: null,
      createdAt: Date.now(),
      subscriptions: null,
      onStatusChange: null,
      channel: null,
    };
    reconnectState.set(name, s);
  }
  return s;
}

function computeDelay(attempt: number): number {
  const base = Math.min(MAX_DELAY_MS, BASE_DELAY_MS * 2 ** attempt);
  const jitterFactor = 0.8 + Math.random() * 0.4; // ±20%
  return Math.round(base * jitterFactor);
}

function scheduleReconnect(
  name: string,
  subscriptions: TableSubscription[],
  onStatusChange?: (status: RealtimeStatus, err?: Error) => void,
) {
  const state = getState(name);
  if (state.disposed) return;
  if (state.attempts >= MAX_ATTEMPTS) {
    logger.warn(
      `[realtime:${name}] max reconnect attempts (${MAX_ATTEMPTS}) reached, giving up`,
      {
        channel: name,
        attempts: state.attempts,
        maxAttempts: MAX_ATTEMPTS,
        lastStatus: state.lastStatus,
        lastError: state.lastError,
        ageMs: Date.now() - state.createdAt,
      },
    );
    return;
  }
  const delay = computeDelay(state.attempts);
  state.attempts += 1;
  const now = Date.now();
  if (now - state.lastWarnAt >= WARN_THROTTLE_MS) {
    const suppressedNote =
      state.suppressedWarns > 0 ? ` (${state.suppressedWarns} warns suprimidos)` : "";
    logger.info(
      `[realtime:${name}] reconectando em ${delay}ms (tentativa ${state.attempts}/${MAX_ATTEMPTS})${suppressedNote}`,
      {
        channel: name,
        attempt: state.attempts,
        maxAttempts: MAX_ATTEMPTS,
        delayMs: delay,
        lastStatus: state.lastStatus,
        lastError: state.lastError,
        suppressedWarns: state.suppressedWarns,
      },
    );
    state.lastWarnAt = now;
    state.suppressedWarns = 0;
  } else {
    state.suppressedWarns += 1;
  }
  if (state.timer) clearTimeout(state.timer);
  state.timer = setTimeout(() => {
    state.timer = null;
    if (state.disposed) return;
    connect(name, subscriptions, onStatusChange);
  }, delay);
}

function connect(
  name: string,
  subscriptions: TableSubscription[],
  onStatusChange?: (status: RealtimeStatus, err?: Error) => void,
): RealtimeChannel {
  const state = getState(name);
  state.disposed = false;
  state.subscriptions = subscriptions;
  state.onStatusChange = onStatusChange ?? null;

  let channel = supabase.channel(name);
  for (const sub of subscriptions) {
    channel = channel.on(
      "postgres_changes",
      {
        event: sub.event ?? "*",
        schema: "public",
        table: sub.table,
        ...(sub.filter ? { filter: sub.filter } : {}),
      },
      sub.onChange,
    );
  }
  state.channel = channel;

  // Capture the original unsubscribe BEFORE the interceptor so the error path
  // can release the channel without triggering our dispose logic.
  const origUnsub = channel.unsubscribe.bind(channel);

  channel.subscribe((status: RealtimeStatus, err?: Error) => {
    const tracked = getState(name);
    tracked.lastStatus = status;
    tracked.lastStatusAt = Date.now();
    if (err) tracked.lastError = err.message ?? String(err);
    realtimeStatusEmitter.emit(name, status);
    if (status === "SUBSCRIBED") {
      const s = getState(name);
      if (s.attempts > 0) {
        logger.info(
          `[realtime:${name}] SUBSCRIBED (após ${s.attempts} tentativa${s.attempts > 1 ? "s" : ""})`,
          {
            channel: name,
            attempts: s.attempts,
            recoveredAfterMs: s.lastStatusAt ? Date.now() - s.createdAt : null,
          },
        );
      } else {
        logger.info(`[realtime:${name}] SUBSCRIBED`, { channel: name });
      }
      s.attempts = 0;
      s.lastWarnAt = 0;
      s.suppressedWarns = 0;
    }
    if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
      const s = getState(name);
      const nextAttempt = s.attempts + 1;
      const now = Date.now();
      if (now - s.lastWarnAt >= WARN_THROTTLE_MS) {
        const suppressedNote =
          s.suppressedWarns > 0 ? ` (${s.suppressedWarns} warns suprimidos)` : "";
        const errMessage = err?.message ?? (err ? String(err) : null);
        const errStack = err?.stack ?? new Error("realtime reconnect trace").stack;
        logger.warn(
          `[realtime:${name}] ${status}, reconectando (tentativa ${nextAttempt}/${MAX_ATTEMPTS})${suppressedNote}`,
          {
            channel: name,
            status,
            attempt: nextAttempt,
            maxAttempts: MAX_ATTEMPTS,
            errorMessage: errMessage,
            error: err ?? null,
            stack: errStack,
            tables: subscriptions.map((sub) => sub.table),
            suppressedWarns: s.suppressedWarns,
          },
        );
        s.lastWarnAt = now;
        s.suppressedWarns = 0;
      } else {
        s.suppressedWarns += 1;
      }
      // Release the dead channel without invoking the dispose interceptor.
      try {
        void origUnsub();
      } catch {
        // ignore
      }
      scheduleReconnect(name, subscriptions, onStatusChange);
    } else if (status === "CLOSED" && !onStatusChange) {
      logger.warn(`[realtime:${name}] subscribe status: CLOSED`, {
        channel: name,
        status,
        attempts: getState(name).attempts,
      });
    }

    if (onStatusChange) {
      onStatusChange(status, err);
    }
  });

  // Intercept unsubscribe so caller cleanup (supabase.removeChannel) stops the reconnect cycle.
  channel.unsubscribe = async (...args: Parameters<typeof origUnsub>) => {
    const s = reconnectState.get(name);
    if (s) {
      s.disposed = true;
      if (s.timer) {
        clearTimeout(s.timer);
        s.timer = null;
      }
      reconnectState.delete(name);
    }
    realtimeStatusEmitter.emit(name, "CLOSED");
    return origUnsub(...args);
  };

  return channel;
}

/**
 * Centralized factory for Supabase realtime channels with automatic
 * reconnection (exponential backoff + jitter) on CHANNEL_ERROR / TIMED_OUT.
 *
 * - On `SUBSCRIBED`, the attempt counter resets.
 * - On `CHANNEL_ERROR` / `TIMED_OUT`, the channel is removed and a new one is
 *   created after `min(30s, 1s * 2^attempt) ± 20%`. Max 10 attempts.
 * - Caller cleanup via `supabase.removeChannel(ch)` triggers the intercepted
 *   `unsubscribe`, which marks the slot as disposed and cancels any pending
 *   reconnect timer.
 *
 * `onStatusChange` is invoked for non-error statuses (and also for error
 * statuses, after reconnect scheduling, for callers that need custom logging).
 */
export function createRealtimeChannel(
  name: string,
  subscriptions: TableSubscription[],
  onStatusChange?: (status: RealtimeStatus, err?: Error) => void,
): RealtimeChannel {
  // Reset any stale state from a previous lifecycle of the same channel name.
  const existing = reconnectState.get(name);
  if (existing?.timer) clearTimeout(existing.timer);
  reconnectState.delete(name);
  return connect(name, subscriptions, onStatusChange);
}

/**
 * Snapshot público (debug-friendly) do estado interno de um canal realtime.
 *
 * Inclui o contador de tentativas atual de reconexão, o último status reportado
 * pelo Supabase (`SUBSCRIBED` / `CHANNEL_ERROR` / `TIMED_OUT` / `CLOSED` /
 * `PENDING` quando ainda não houve callback), há quanto tempo o canal foi
 * criado, se há um reconnect agendado, e a última mensagem de erro recebida.
 */
export interface RealtimeChannelStatus {
  name: string;
  attempts: number;
  maxAttempts: number;
  lastStatus: RealtimeStatus | "PENDING";
  lastStatusAt: number | null;
  /** ms desde o último status (null se ainda não houve nenhum). */
  ageMs: number | null;
  reconnectScheduled: boolean;
  disposed: boolean;
  suppressedWarns: number;
  lastError: string | null;
  createdAt: number;
}

function snapshot(name: string, s: ReconnectState): RealtimeChannelStatus {
  const now = Date.now();
  return {
    name,
    attempts: s.attempts,
    maxAttempts: MAX_ATTEMPTS,
    lastStatus: s.lastStatus,
    lastStatusAt: s.lastStatusAt,
    ageMs: s.lastStatusAt === null ? null : now - s.lastStatusAt,
    reconnectScheduled: s.timer !== null,
    disposed: s.disposed,
    suppressedWarns: s.suppressedWarns,
    lastError: s.lastError,
    createdAt: s.createdAt,
  };
}

/**
 * Retorna o status atual de um canal específico, ou `null` se o canal não
 * existir (nunca foi criado, ou já foi descartado).
 */
export function getRealtimeChannelStatus(name: string): RealtimeChannelStatus | null {
  const s = reconnectState.get(name);
  return s ? snapshot(name, s) : null;
}

/** Retorna o status de todos os canais ativos (útil para painéis de debug). */
export function getAllRealtimeChannelStatuses(): RealtimeChannelStatus[] {
  return Array.from(reconnectState.entries()).map(([name, s]) => snapshot(name, s));
}

/**
 * Métricas internas resumidas por canal — pensadas para inspeção rápida no
 * console durante incidentes (`window.__realtimeDebug()`).
 */
export interface RealtimeDebugMetric {
  attempts: number;
  maxAttempts: number;
  suppressedWarns: number;
  lastStatus: RealtimeStatus | "PENDING";
  lastError: string | null;
  reconnectScheduled: boolean;
  ageMs: number | null;
}

/**
 * Retorna um mapa `{ [channelName]: RealtimeDebugMetric }` com `attempts`,
 * `suppressedWarns`, último status, último erro e se há reconnect agendado —
 * formato amigável para inspecionar no DevTools (`console.table(...)`).
 */
export function getRealtimeDebugMetrics(): Record<string, RealtimeDebugMetric> {
  const out: Record<string, RealtimeDebugMetric> = {};
  for (const [name, s] of reconnectState.entries()) {
    const snap = snapshot(name, s);
    out[name] = {
      attempts: snap.attempts,
      maxAttempts: snap.maxAttempts,
      suppressedWarns: snap.suppressedWarns,
      lastStatus: snap.lastStatus,
      lastError: snap.lastError,
      reconnectScheduled: snap.reconnectScheduled,
      ageMs: snap.ageMs,
    };
  }
  return out;
}

/**
 * Força a reconexão imediata de um canal: cancela o backoff pendente, derruba
 * o canal atual e cria um novo com as mesmas subscrições. Retorna `true` se
 * conseguiu reconectar, `false` se o canal não está registrado.
 *
 * Útil para botão "Tentar reconectar" em toast/UI sem reload.
 */
export function forceReconnectChannel(name: string): boolean {
  const state = reconnectState.get(name);
  if (!state || !state.subscriptions) return false;

  // Cancela timer pendente
  if (state.timer) {
    clearTimeout(state.timer);
    state.timer = null;
  }
  state.attempts = 0;
  state.lastWarnAt = 0;
  state.suppressedWarns = 0;

  // Derruba canal atual sem disparar dispose interceptor
  if (state.channel) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (state.channel as any).unsubscribe?.();
    } catch {
      /* ignore */
    }
  }

  const subs = state.subscriptions;
  const cb = state.onStatusChange ?? undefined;
  logger.info(`[realtime:${name}] reconexão forçada via API`, { channel: name });
  connect(name, subs, cb);
  return true;
}

/**
 * Reconecta todos os canais ativos. Retorna o número de canais que foram
 * efetivamente reconectados.
 */
export function forceReconnectAll(): number {
  let count = 0;
  for (const name of Array.from(reconnectState.keys())) {
    if (forceReconnectChannel(name)) count++;
  }
  return count;
}

// Expor no window para inspeção rápida via DevTools em produção.
if (typeof window !== "undefined") {
  const w = window as unknown as {
    __realtimeStatus?: typeof getRealtimeChannelStatus;
    __realtimeStatusAll?: typeof getAllRealtimeChannelStatuses;
    __realtimeDebug?: typeof getRealtimeDebugMetrics;
    __realtimeReconnect?: typeof forceReconnectAll;
    __realtimeReconnectChannel?: typeof forceReconnectChannel;
  };
  w.__realtimeStatus = getRealtimeChannelStatus;
  w.__realtimeStatusAll = getAllRealtimeChannelStatuses;
  w.__realtimeDebug = getRealtimeDebugMetrics;
  w.__realtimeReconnect = forceReconnectAll;
  w.__realtimeReconnectChannel = forceReconnectChannel;
}
