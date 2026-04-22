/**
 * Centralized localStorage key registry and versioned envelope helpers.
 *
 * Naming convention: `hr:<domain>:vN`
 * - Prefix: `hr:` (project namespace)
 * - Domain: kebab-case
 * - Version: `:vN` suffix
 *
 * Always declare new keys here so they auto-complete and stay consistent.
 */

export const STORAGE_NAMESPACE = "hr";

export const STORAGE_KEYS = {
  pinnedSearches: { domain: "pinned-searches", version: 1 },
  recentSearches: { domain: "recent-searches", version: 1 },
  pinnedDndFallback: { domain: "pinned-dnd-fallback", version: 1 },
} as const;

export type StorageKeyName = keyof typeof STORAGE_KEYS;

export function buildStorageKey(name: StorageKeyName): string {
  const { domain, version } = STORAGE_KEYS[name];
  return `${STORAGE_NAMESPACE}:${domain}:v${version}`;
}

/** Versioned envelope written to localStorage. */
export interface StorageEnvelope<T> {
  v: number;
  ts: number;
  data: T;
}

export function wrapEnvelope<T>(name: StorageKeyName, data: T): StorageEnvelope<T> {
  return { v: STORAGE_KEYS[name].version, ts: Date.now(), data };
}

/**
 * Reads either the new envelope format or the legacy raw payload.
 * Returns null when the data is unrecoverable (validation failed or version mismatch).
 * `migrated: true` indicates the caller should rewrite using the envelope format.
 */
export function unwrapEnvelope<T>(
  name: StorageKeyName,
  raw: unknown,
  validate: (data: unknown) => T | null,
): { data: T; migrated: boolean } | null {
  if (
    raw &&
    typeof raw === "object" &&
    !Array.isArray(raw) &&
    "v" in raw &&
    "data" in raw
  ) {
    const env = raw as Partial<StorageEnvelope<unknown>>;
    if (env.v !== STORAGE_KEYS[name].version) return null;
    const valid = validate(env.data);
    return valid !== null ? { data: valid, migrated: false } : null;
  }
  // Legacy: raw payload (e.g. plain array).
  const valid = validate(raw);
  return valid !== null ? { data: valid, migrated: true } : null;
}
