import { describe, it, expect } from "vitest";
import { analyzeCltCompliance } from "../cltCompliance";
import type { TimeEntry } from "@/hooks/ponto/usePonto";

function entry(id: string, user: string, type: string, at: string): TimeEntry {
  return {
    id,
    user_id: user,
    type,
    entry_at: at,
    created_at: at,
    latitude: null,
    longitude: null,
    accuracy: null,
    perimeter_status: null,
    perimeter_distance_m: null,
  } as unknown as TimeEntry;
}

const U = "u1";

describe("analyzeCltCompliance", () => {
  it("returns no violations when journey is compliant (8h + 1h break + >11h rest)", () => {
    const es = [
      entry("1", U, "check_in", "2026-07-10T09:00:00Z"),
      entry("2", U, "break_start", "2026-07-10T12:00:00Z"),
      entry("3", U, "break_end", "2026-07-10T13:00:00Z"),
      entry("4", U, "check_out", "2026-07-10T18:00:00Z"),
      entry("5", U, "check_in", "2026-07-11T09:00:00Z"),
      entry("6", U, "check_out", "2026-07-11T13:00:00Z"),
    ];
    expect(analyzeCltCompliance(es)).toEqual([]);
  });

  it("flags missing break when journey exceeds 6h", () => {
    const es = [
      entry("1", U, "check_in", "2026-07-10T09:00:00Z"),
      entry("2", U, "check_out", "2026-07-10T17:00:00Z"),
    ];
    const v = analyzeCltCompliance(es);
    expect(v).toHaveLength(1);
    expect(v[0].code).toBe("intraday_break_missing");
    expect(v[0].severity).toBe("critical");
  });

  it("flags short break when below 60min for >6h journey", () => {
    const es = [
      entry("1", U, "check_in", "2026-07-10T09:00:00Z"),
      entry("2", U, "break_start", "2026-07-10T12:00:00Z"),
      entry("3", U, "break_end", "2026-07-10T12:30:00Z"),
      entry("4", U, "check_out", "2026-07-10T17:30:00Z"),
    ];
    const v = analyzeCltCompliance(es);
    expect(v[0].code).toBe("intraday_break_too_short");
    expect(v[0].actualMinutes).toBe(30);
  });

  it("flags interjornada below 11h", () => {
    const es = [
      entry("1", U, "check_in", "2026-07-10T09:00:00Z"),
      entry("2", U, "break_start", "2026-07-10T12:00:00Z"),
      entry("3", U, "break_end", "2026-07-10T13:00:00Z"),
      entry("4", U, "check_out", "2026-07-10T22:00:00Z"),
      entry("5", U, "check_in", "2026-07-11T07:00:00Z"), // 9h gap
      entry("6", U, "check_out", "2026-07-11T13:00:00Z"),
    ];
    const codes = analyzeCltCompliance(es).map((v) => v.code);
    expect(codes).toContain("interjornada_below_11h");
  });

  it("flags daily hours over 10h", () => {
    const es = [
      entry("1", U, "check_in", "2026-07-10T06:00:00Z"),
      entry("2", U, "break_start", "2026-07-10T12:00:00Z"),
      entry("3", U, "break_end", "2026-07-10T13:00:00Z"),
      entry("4", U, "check_out", "2026-07-10T20:00:00Z"), // 13h - 1h = 12h
    ];
    const codes = analyzeCltCompliance(es).map((v) => v.code);
    expect(codes).toContain("daily_hours_exceeded");
  });

  it("ignores days without check_out (jornada em curso)", () => {
    const es = [entry("1", U, "check_in", "2026-07-10T09:00:00Z")];
    expect(analyzeCltCompliance(es)).toEqual([]);
  });

  it("requires 15min break for 4h–6h journey", () => {
    const es = [
      entry("1", U, "check_in", "2026-07-10T09:00:00Z"),
      entry("2", U, "check_out", "2026-07-10T14:00:00Z"), // 5h sem pausa
    ];
    const v = analyzeCltCompliance(es);
    expect(v[0].code).toBe("intraday_break_too_short");
    expect(v[0].requiredMinutes).toBe(15);
  });

  it("returns violations sorted by date desc", () => {
    const es = [
      entry("1", U, "check_in", "2026-07-08T09:00:00Z"),
      entry("2", U, "check_out", "2026-07-08T17:00:00Z"),
      entry("3", U, "check_in", "2026-07-10T09:00:00Z"),
      entry("4", U, "check_out", "2026-07-10T17:00:00Z"),
    ];
    const v = analyzeCltCompliance(es);
    expect(v[0].date >= v[v.length - 1].date).toBe(true);
  });
});
