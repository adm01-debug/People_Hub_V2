/**
 * Garante que o pipeline ÚNICO `dateFromDb` ⇄ `dateToDb` mantém o mesmo
 * dia exibido no `<DatePicker>` independente do fuso local. Esse par é o
 * único caminho permitido pra converter colunas `date` do Postgres em
 * `Date` (e vice-versa) — qualquer desvio aqui é regressão.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { dateFromDb, dateToDb } from "@/lib/dates";

const TIMEZONES = [
  "America/Sao_Paulo", // UTC-3
  "America/Los_Angeles", // UTC-8
  "UTC",
  "Asia/Tokyo", // UTC+9
  "Pacific/Kiritimati", // UTC+14
] as const;

const ORIGINAL_TZ = process.env.TZ;

for (const tz of TIMEZONES) {
  describe(`dateFromDb/dateToDb — TZ=${tz}`, () => {
    beforeAll(() => {
      process.env.TZ = tz;
    });
    afterAll(() => {
      if (ORIGINAL_TZ === undefined) delete process.env.TZ;
      else process.env.TZ = ORIGINAL_TZ;
    });

    it("dateFromDb('2026-04-22') vira Date no dia 22 à meia-noite local", () => {
      const d = dateFromDb("2026-04-22");
      expect(d).toBeInstanceOf(Date);
      expect(d!.getFullYear()).toBe(2026);
      expect(d!.getMonth()).toBe(3);
      expect(d!.getDate()).toBe(22);
      expect(d!.getHours()).toBe(0);
      expect(d!.getMinutes()).toBe(0);
    });

    it("round-trip preserva a string YYYY-MM-DD", () => {
      const inputs = ["2026-01-01", "2026-04-22", "2026-12-31"];
      for (const s of inputs) {
        expect(dateToDb(dateFromDb(s))).toBe(s);
      }
    });

    it("dateToDb usa componentes locais — Date(2026, 3, 22) → '2026-04-22'", () => {
      // Construído com componentes locais, deve gravar como dia 22 em
      // qualquer fuso (não usa toISOString, que daria '2026-04-21' em
      // TZ negativos quando a hora local é 0:00).
      const d = new Date(2026, 3, 22, 0, 0, 0);
      expect(dateToDb(d)).toBe("2026-04-22");
    });

    it("aceita undefined/null sem crashar", () => {
      expect(dateFromDb(null)).toBeUndefined();
      expect(dateFromDb(undefined)).toBeUndefined();
      expect(dateFromDb("")).toBeUndefined();
      expect(dateToDb(null)).toBeUndefined();
      expect(dateToDb(undefined)).toBeUndefined();
    });
  });
}
