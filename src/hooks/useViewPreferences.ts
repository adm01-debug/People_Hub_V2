import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

/**
 * useViewPreferences — generic hook to persist per-view preferences for the current user.
 *
 * Storage strategy:
 * - Hydrate instantly from localStorage (no flash).
 * - Fetch cloud copy (`user_view_preferences` table); if newer, override local.
 * - Write-through: debounced upsert to cloud + immediate localStorage write.
 * - Cross-tab sync via `storage` event.
 * - Cross-device sync via Supabase realtime `postgres_changes`.
 *
 * `restore(snapshot)` reapplies a snapshot integrally (used by undo flows).
 */

const LOCAL_PREFIX = "view-prefs:";
const DEBOUNCE_MS = 500;

type LocalPayload<T> = {
  data: T;
  updated_at: string;
};

function readLocal<T>(viewKey: string): LocalPayload<T> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_PREFIX + viewKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (typeof parsed.updated_at !== "string") return null;
    return parsed as LocalPayload<T>;
  } catch {
    return null;
  }
}

function writeLocal<T>(viewKey: string, data: T, updatedAt: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      LOCAL_PREFIX + viewKey,
      JSON.stringify({ data, updated_at: updatedAt }),
    );
  } catch {
    // ignore quota / private mode
  }
}

export function useViewPreferences<T>(
  viewKey: string,
  defaults: T,
  validate: (raw: unknown) => T | null,
) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  // Init synchronously from local cache.
  const initialLocal = readLocal<unknown>(viewKey);
  const initialValues =
    initialLocal && validate(initialLocal.data) !== null
      ? (validate(initialLocal.data) as T)
      : defaults;

  const [values, setValuesState] = useState<T>(initialValues);
  const valuesRef = useRef<T>(initialValues);
  valuesRef.current = values;

  const lastSyncedRef = useRef<string | null>(initialLocal?.updated_at ?? null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const offlineQueueRef = useRef<T | null>(null);

  // Sync ref to state on any external update.
  const applyValues = useCallback((next: T, updatedAt: string) => {
    valuesRef.current = next;
    setValuesState(next);
    writeLocal(viewKey, next, updatedAt);
    lastSyncedRef.current = updatedAt;
  }, [viewKey]);

  // Hydrate from cloud on mount / when user changes.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("user_view_preferences")
        .select("data, updated_at")
        .eq("user_id", userId)
        .eq("view_key", viewKey)
        .maybeSingle();
      if (cancelled) return;
      if (error) return;

      if (!data) {
        // Cloud empty: if we have local data, push it as one-shot migration.
        const local = readLocal<unknown>(viewKey);
        if (local && validate(local.data) !== null) {
          await supabase.from("user_view_preferences").upsert([
            {
              user_id: userId,
              view_key: viewKey,
              data: local.data as never,
            },
          ]);
        }
        return;
      }

      const validated = validate(data.data);
      if (validated === null) return;
      const cloudUpdated = data.updated_at as string;
      const localUpdated = lastSyncedRef.current;
      // Cloud wins if newer (or no local).
      if (!localUpdated || new Date(cloudUpdated).getTime() > new Date(localUpdated).getTime()) {
        applyValues(validated, cloudUpdated);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, viewKey, validate, applyValues]);

  // Cross-device realtime sync.
  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`view-prefs:${userId}:${viewKey}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_view_preferences",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const row = (payload.new ?? payload.old) as
            | { view_key?: string; data?: unknown; updated_at?: string }
            | undefined;
          if (!row || row.view_key !== viewKey) return;
          if (payload.eventType === "DELETE") {
            applyValues(defaults, new Date().toISOString());
            return;
          }
          const validated = validate(row.data);
          if (validated === null || !row.updated_at) return;
          const localUpdated = lastSyncedRef.current;
          if (!localUpdated || new Date(row.updated_at).getTime() > new Date(localUpdated).getTime()) {
            applyValues(validated, row.updated_at);
          }
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, viewKey, validate, defaults, applyValues]);

  // Cross-tab sync.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== LOCAL_PREFIX + viewKey || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue) as LocalPayload<unknown>;
        const validated = validate(parsed.data);
        if (validated === null) return;
        applyValues(validated, parsed.updated_at);
      } catch {
        // ignore
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [viewKey, validate, applyValues]);

  // Push to cloud (debounced). Resilient to offline.
  const pushToCloud = useCallback(
    async (next: T) => {
      if (!userId) return;
      try {
        const { data, error } = await supabase
          .from("user_view_preferences")
          .upsert(
            [
              {
                user_id: userId,
                view_key: viewKey,
                data: next as never,
              },
            ],
            { onConflict: "user_id,view_key" },
          )
          .select("updated_at")
          .maybeSingle();
        if (error) {
          offlineQueueRef.current = next;
          return;
        }
        if (data?.updated_at) {
          lastSyncedRef.current = data.updated_at as string;
          writeLocal(viewKey, next, data.updated_at as string);
        }
        offlineQueueRef.current = null;
      } catch {
        offlineQueueRef.current = next;
      }
    },
    [userId, viewKey],
  );

  // Retry on `online`.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onOnline = () => {
      if (offlineQueueRef.current !== null) {
        void pushToCloud(offlineQueueRef.current);
      }
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [pushToCloud]);

  const scheduleSync = useCallback(
    (next: T) => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        void pushToCloud(next);
      }, DEBOUNCE_MS);
    },
    [pushToCloud],
  );

  const setValues = useCallback(
    (updater: T | ((prev: T) => T)) => {
      const next =
        typeof updater === "function"
          ? (updater as (prev: T) => T)(valuesRef.current)
          : updater;
      const updatedAt = new Date().toISOString();
      applyValues(next, updatedAt);
      scheduleSync(next);
    },
    [applyValues, scheduleSync],
  );

  const clear = useCallback(() => {
    setValues(defaults);
  }, [defaults, setValues]);

  /** Restore a snapshot integrally — used by undo flows. */
  const restore = useCallback(
    (snapshot: T) => {
      setValues(snapshot);
    },
    [setValues],
  );

  return { values, setValues, clear, restore };
}
