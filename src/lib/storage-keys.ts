/**
 * Centralized localStorage key registry and versioned envelope helpers.
 *
 * Naming convention: `hr:<domain>:vN`
 * - Prefix: `hr:` (project namespace)
 * - Domain: kebab-case
 * - Version: `:vN` suffix
 *
 * Always declare new keys here so they auto-complete and stay consistent.
 *
 * Compatibility policy:
 * - **Older envelope versions** (`v < current`) are accepted as long as the data
 *   still validates against the current schema. They are flagged `migrated: true`
 *   so callers can rewrite in the current envelope format ("best-effort recovery").
 * - **Newer envelope versions** (`v > current`) are rejected without touching
 *   the underlying storage — another tab on a newer build may be authoritative.
 * - **Legacy raw payloads** (no envelope wrapper) are accepted when valid and
 *   flagged `migrated: true` for upgrade.
 */

export const STORAGE_NAMESPACE = "hr";

export const STORAGE_KEYS = {
  pinnedSearches: { domain: "pinned-searches", version: 1 },
  pinnedSearchesPending: { domain: "pinned-searches:pending", version: 1 },
  recentSearches: { domain: "recent-searches", version: 1 },
  pinnedDndFallback: { domain: "pinned-dnd-fallback", version: 1 },
} as const;

export type StorageKeyName = keyof typeof STORAGE_KEYS;

export function buildStorageKey(name: StorageKeyName): string {
  const { domain, version } = STORAGE_KEYS[name];
  return `${STORAGE_NAMESPACE}:${domain}:v${version}`;
}

/**
 * Known legacy storage keys per domain. Read-only fallback chain consulted by
 * hooks when the current key is empty — found data is migrated and the legacy
 * key removed to prevent drift.
 */
export const LEGACY_KEYS: Record<StorageKeyName, readonly string[]> = {
  pinnedSearches: ["pinned-searches", "pinnedSearches", "hr:pinned-searches"],
  pinnedSearchesPending: [],
  recentSearches: ["recent-searches", "recentSearches", "hr:recent-searches"],
  pinnedDndFallback: ["pinned-dnd-fallback", "hr:pinned-dnd-fallback"],
};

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
 * Returns null when the data is unrecoverable (validation failed or version is
 * **newer** than supported). Older versions are accepted when the schema still
 * validates and flagged `migrated: true` so the caller can rewrite.
 */
export function unwrapEnvelope<T>(
  name: StorageKeyName,
  raw: unknown,
  validate: (data: unknown) => T | null,
): { data: T; migrated: boolean } | null {
  const currentVersion = STORAGE_KEYS[name].version;
  if (
    raw &&
    typeof raw === "object" &&
    !Array.isArray(raw) &&
    "v" in raw &&
    "data" in raw
  ) {
    const env = raw as Partial<StorageEnvelope<unknown>>;
    if (typeof env.v !== "number") return null;
    // Forward-compat: refuse to interpret newer versions, leave storage intact.
    if (env.v > currentVersion) return null;
    const valid = validate(env.data);
    if (valid === null) return null;
    // Older envelope but still schema-valid → mark for rewrite in current format.
    return { data: valid, migrated: env.v < currentVersion };
  }
  // Legacy: raw payload (e.g. plain array).
  const valid = validate(raw);
  return valid !== null ? { data: valid, migrated: true } : null;
}
