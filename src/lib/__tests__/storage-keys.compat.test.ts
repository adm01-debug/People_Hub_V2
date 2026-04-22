import { describe, expect, it } from "vitest";
import { unwrapEnvelope, wrapEnvelope, STORAGE_KEYS } from "@/lib/storage-keys";

interface Item {
  id: string;
  ts: number;
}

const validate = (data: unknown): Item[] | null => {
  if (!Array.isArray(data)) return null;
  return data.filter(
    (it): it is Item =>
      it && typeof it === "object" && typeof (it as Item).id === "string" && typeof (it as Item).ts === "number",
  );
};

const sampleItems: Item[] = [
  { id: "a", ts: 1 },
  { id: "b", ts: 2 },
];

describe("unwrapEnvelope compatibility", () => {
  it("accepts current envelope as non-migrated", () => {
    const env = wrapEnvelope("pinnedSearches", sampleItems);
    const result = unwrapEnvelope("pinnedSearches", env, validate);
    expect(result).not.toBeNull();
    expect(result!.migrated).toBe(false);
    expect(result!.data).toEqual(sampleItems);
  });

  it("accepts older envelope (v < current) and flags migrated:true when data is valid", () => {
    const currentVersion = STORAGE_KEYS.pinnedSearches.version;
    const olderEnvelope = { v: currentVersion - 1, ts: Date.now(), data: sampleItems };
    const result = unwrapEnvelope("pinnedSearches", olderEnvelope, validate);
    expect(result).not.toBeNull();
    expect(result!.migrated).toBe(true);
    expect(result!.data).toEqual(sampleItems);
  });

  it("rejects newer envelope (v > current) without modifying storage", () => {
    const currentVersion = STORAGE_KEYS.pinnedSearches.version;
    const futureEnvelope = { v: currentVersion + 99, ts: Date.now(), data: sampleItems };
    const result = unwrapEnvelope("pinnedSearches", futureEnvelope, validate);
    expect(result).toBeNull();
  });

  it("rejects envelope with invalid data regardless of version", () => {
    const env = { v: STORAGE_KEYS.pinnedSearches.version, ts: Date.now(), data: "not an array" };
    expect(unwrapEnvelope("pinnedSearches", env, validate)).toBeNull();
  });

  it("accepts legacy raw payload (no envelope) as migrated", () => {
    const result = unwrapEnvelope("pinnedSearches", sampleItems, validate);
    expect(result).not.toBeNull();
    expect(result!.migrated).toBe(true);
    expect(result!.data).toEqual(sampleItems);
  });

  it("rejects envelope with non-numeric version", () => {
    const env = { v: "1", ts: Date.now(), data: sampleItems };
    expect(unwrapEnvelope("pinnedSearches", env, validate)).toBeNull();
  });

  it("preserves original order of items through unwrap", () => {
    const ordered: Item[] = [
      { id: "z", ts: 100 },
      { id: "a", ts: 1 },
      { id: "m", ts: 50 },
    ];
    const env = wrapEnvelope("pinnedSearches", ordered);
    const result = unwrapEnvelope("pinnedSearches", env, validate);
    expect(result!.data.map((i) => i.id)).toEqual(["z", "a", "m"]);
  });
});
