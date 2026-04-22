import { describe, it, expect } from "vitest";
import { diffAuditPayload, formatAuditValue, getFieldLabel } from "../auditDiff";

describe("diffAuditPayload", () => {
  it("returns empty list when both null", () => {
    expect(diffAuditPayload(null, null)).toEqual([]);
  });

  it("returns empty list when objects are deeply equal", () => {
    expect(diffAuditPayload({ a: 1, b: [1, 2] }, { a: 1, b: [1, 2] })).toEqual([]);
  });

  it("detects a single changed field", () => {
    const changes = diffAuditPayload({ role: "user" }, { role: "admin" });
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({
      kind: "changed",
      key: "role",
      label: "Papel",
      oldValue: "user",
      newValue: "admin",
    });
  });

  it("detects added key", () => {
    const changes = diffAuditPayload({ a: 1 }, { a: 1, b: 2 });
    expect(changes).toEqual([{ kind: "added", key: "b", label: "b", newValue: 2 }]);
  });

  it("detects removed key", () => {
    const changes = diffAuditPayload({ a: 1, b: 2 }, { a: 1 });
    expect(changes).toEqual([{ kind: "removed", key: "b", label: "b", oldValue: 2 }]);
  });

  it("treats null old + object new as all added (insert)", () => {
    const changes = diffAuditPayload(null, { role: "admin", user_id: "u1" });
    expect(changes).toHaveLength(2);
    expect(changes.every((c) => c.kind === "added")).toBe(true);
  });

  it("treats object old + null new as all removed (delete)", () => {
    const changes = diffAuditPayload({ message: "hi", type: "praise" }, null);
    expect(changes).toHaveLength(2);
    expect(changes.every((c) => c.kind === "removed")).toBe(true);
  });
});

describe("formatAuditValue", () => {
  it("formats null/undefined", () => {
    expect(formatAuditValue(null)).toBe("—");
    expect(formatAuditValue(undefined)).toBe("—");
  });

  it("formats booleans in PT-BR", () => {
    expect(formatAuditValue(true)).toBe("Sim");
    expect(formatAuditValue(false)).toBe("Não");
  });

  it("quotes strings", () => {
    expect(formatAuditValue("hello")).toBe('"hello"');
  });

  it("truncates long strings to 80 chars", () => {
    const long = "a".repeat(200);
    const out = formatAuditValue(long);
    expect(out.length).toBe(80);
    expect(out.endsWith("…")).toBe(true);
  });

  it("formats numbers and objects", () => {
    expect(formatAuditValue(42)).toBe("42");
    expect(formatAuditValue({ x: 1 })).toBe('{"x":1}');
  });
});

describe("getFieldLabel", () => {
  it("returns PT-BR label for known keys", () => {
    expect(getFieldLabel("role")).toBe("Papel");
    expect(getFieldLabel("is_public")).toBe("Público");
  });

  it("falls back to the raw key for unknown fields", () => {
    expect(getFieldLabel("some_random_key")).toBe("some_random_key");
  });
});
