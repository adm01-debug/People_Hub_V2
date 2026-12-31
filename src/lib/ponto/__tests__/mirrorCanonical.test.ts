import { describe, it, expect } from "vitest";
import { buildMirrorCanonical, sha256Hex, type MirrorCanonicalEntry } from "../mirrorCanonical";

// Valores gravados com o código ANTERIOR à extração (SignedMirrorCard.tsx
// :147-151 e MirrorVerifierCard.tsx :85-89). Se este teste quebrar, os PDFs
// de espelho já emitidos deixariam de validar.
const ENTRIES: MirrorCanonicalEntry[] = [
  { type: "check_in", entry_at: "2026-03-02T08:00:00+00:00" },
  { type: "break_start", entry_at: "2026-03-02T12:00:00+00:00" },
  { type: "break_end", entry_at: "2026-03-02T13:00:00+00:00" },
  { type: "check_out", entry_at: "2026-03-02T17:00:00+00:00" },
  { type: "check_in", entry_at: "2026-03-03T08:05:00+00:00" },
  { type: "check_out", entry_at: "2026-03-03T17:05:00+00:00" },
];

const EXPECTED_CANONICAL =
  '{"userId":"user-0001","period":"2026-03","entries":[{"t":"check_in","at":"2026-03-02T08:00:00+00:00"},{"t":"break_start","at":"2026-03-02T12:00:00+00:00"},{"t":"break_end","at":"2026-03-02T13:00:00+00:00"},{"t":"check_out","at":"2026-03-02T17:00:00+00:00"},{"t":"check_in","at":"2026-03-03T08:05:00+00:00"},{"t":"check_out","at":"2026-03-03T17:05:00+00:00"}]}';

const EXPECTED_HASH = "42df2fc410724d585ec6321edfa03d59665c0eac6c84686a5ac64cc8108654fa";

describe("mirrorCanonical", () => {
  it("monta o mesmo texto canônico do código anterior", () => {
    const canonical = buildMirrorCanonical({ userId: "user-0001", year: 2026, month: 2, entries: ENTRIES });
    expect(canonical).toBe(EXPECTED_CANONICAL);
  });

  it("produz o mesmo hash SHA-256 do código anterior", async () => {
    const canonical = buildMirrorCanonical({ userId: "user-0001", year: 2026, month: 2, entries: ENTRIES });
    expect(await sha256Hex(canonical)).toBe(EXPECTED_HASH);
  });

  it("zera o mês e omite campos extras das marcações", () => {
    const canonical = buildMirrorCanonical({
      userId: "u",
      year: 2026,
      month: 0,
      entries: [{ type: "check_in", entry_at: "2026-01-05T09:00:00+00:00" }],
    });
    expect(canonical).toBe(
      '{"userId":"u","period":"2026-01","entries":[{"t":"check_in","at":"2026-01-05T09:00:00+00:00"}]}',
    );
  });

  it("mês de dezembro gera período 2026-12 e lista vazia é estável", async () => {
    const canonical = buildMirrorCanonical({ userId: "u", year: 2026, month: 11, entries: [] });
    expect(canonical).toBe('{"userId":"u","period":"2026-12","entries":[]}');
    const hash = await sha256Hex(canonical);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
  });
});
