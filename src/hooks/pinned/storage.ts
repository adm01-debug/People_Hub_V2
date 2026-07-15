import type { RecentItem } from "@/hooks/useRecentSearches";
import { LEGACY_KEYS, unwrapEnvelope, wrapEnvelope } from "@/lib/storage-keys";
import { logger } from "@/lib/logger";
import { STORAGE_KEY } from "./constants";

/**
 * Flag deferrida: durante a inicialização do módulo, uma corrupção detectada
 * ao ler o storage precisa aguardar o singleton de sync estar pronto para ser
 * reportada. Consumida uma única vez no boot.
 */
export let pendingCorruptionError = false;
export const consumeCorruptionFlag = (): boolean => {
  const v = pendingCorruptionError;
  pendingCorruptionError = false;
  return v;
};

function validatePinnedArray(data: unknown): RecentItem[] | null {
  if (!Array.isArray(data)) return null;
  const filtered = data.filter(
    (it): it is RecentItem =>
      it &&
      typeof it.id === "string" &&
      typeof it.kind === "string" &&
      typeof it.label === "string" &&
      typeof it.path === "string" &&
      typeof it.ts === "number",
  );
  if (import.meta.env.DEV && filtered.length !== data.length) {
    // eslint-disable-next-line no-console
    console.warn(
      `[pinned] discarded ${data.length - filtered.length} invalid entrie(s) of ${data.length}`,
    );
  }
  return filtered;
}

export type ParseOutcome =
  | { kind: "ok"; items: RecentItem[]; migrated: boolean }
  | { kind: "corrupt" } // JSON inválido / schema quebrado → remover chave
  | { kind: "future" }; // envelope de versão mais nova → preservar intacto

/**
 * Faz parse defensivo de uma string bruta do localStorage e retorna um array
 * validado. Distingue "corrupt" (remover) de "future" (preservar para que uma
 * aba/build mais recente continue dona dos dados).
 */
export function parseRawPinned(raw: string, contextKey: string): ParseOutcome {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.warn(
        `[pinned] corrupt JSON in ${contextKey}: ${raw.slice(0, 80)}…`,
        err,
      );
    }
    return { kind: "corrupt" };
  }
  // Detecta explicitamente envelope futuro para não deletá-lo.
  if (
    parsed &&
    typeof parsed === "object" &&
    !Array.isArray(parsed) &&
    "v" in parsed &&
    "data" in parsed
  ) {
    const env = parsed as { v?: unknown };
    if (typeof env.v === "number" && env.v > 1) {
      return { kind: "future" };
    }
  }
  const result = unwrapEnvelope("pinnedSearches", parsed, validatePinnedArray);
  if (!result) return { kind: "corrupt" };
  return { kind: "ok", items: result.data, migrated: result.migrated };
}

export function writeStorage(items: RecentItem[]): boolean {
  if (typeof window === "undefined") return true;
  try {
    const envelope = wrapEnvelope("pinnedSearches", items);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    logger.debug("[pinned] persisted", items.length);
    return true;
  } catch (err) {
    logger.warn("[pinned] write failed", err);
    return false;
  }
}

function migrateFromLegacyKeys(): RecentItem[] | null {
  if (typeof window === "undefined") return null;
  for (const legacyKey of LEGACY_KEYS.pinnedSearches) {
    let rawLegacy: string | null = null;
    try {
      rawLegacy = window.localStorage.getItem(legacyKey);
    } catch {
      continue;
    }
    if (!rawLegacy) continue;
    const outcome = parseRawPinned(rawLegacy, legacyKey);
    if (outcome.kind === "future") continue;
    if (outcome.kind === "corrupt") {
      try {
        window.localStorage.removeItem(legacyKey);
      } catch {
        // ignore
      }
      continue;
    }
    logger.debug("[pinned] migrated from legacy key", legacyKey, outcome.items.length);
    writeStorage(outcome.items);
    try {
      window.localStorage.removeItem(legacyKey);
    } catch {
      // ignore
    }
    return outcome.items;
  }
  return null;
}

export function readStorage(): RecentItem[] {
  if (typeof window === "undefined") return [];
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return [];
  }
  if (!raw) {
    const migrated = migrateFromLegacyKeys();
    return migrated ?? [];
  }
  const outcome = parseRawPinned(raw, STORAGE_KEY);
  if (outcome.kind === "future") return [];
  if (outcome.kind === "corrupt") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    pendingCorruptionError = true;
    return [];
  }
  if (outcome.migrated) {
    writeStorage(outcome.items);
  }
  return outcome.items;
}

export function itemsEqual(a: RecentItem[], b: RecentItem[]) {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].id !== b[i].id || a[i].kind !== b[i].kind || a[i].ts !== b[i].ts) {
      return false;
    }
  }
  return true;
}

export function generateBatchId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `batch-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
