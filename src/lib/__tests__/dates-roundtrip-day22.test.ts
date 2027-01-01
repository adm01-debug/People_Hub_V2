/**
 * Roundtrip: `formatLocalDateBR(parseLocalDate(x))` deve preservar o dia 22
 * em qualquer fuso horário. O bug clássico ocorre quando `new Date("YYYY-MM-22")`
 * é interpretado como UTC midnight: em fusos negativos (UTC-3 .. UTC-12) o
 * `getDate()` cai pra 21; em fusos positivos extremos (UTC+14) pode subir
 * pra 23. Esses testes travam o contrato em 5 fusos representativos.
 *
 * Cobertura:
 *  - Datas date-only `YYYY-MM-22` em todos os 12 meses (janeiro..dezembro).
 *  - Anos de borda: bissexto, fim de século, ano distante.
 *  - Confere o roundtrip completo: string → parseLocalDate → formatLocalDateBR
 *    deve devolver `22/MM/YYYY`.
 *
 * Cross-ref:
 *  - `dates-timezone-shift.test.ts` cobre o helper individualmente.
 *  - `dates-db-bridge.test.ts` cobre `dateFromDb`/`dateToDb`.
 *  - Este arquivo foca no caminho de EXIBIÇÃO (parse + format BR).
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { parseLocalDate, formatLocalDateBR } from "@/lib/dates";

const TIMEZONES = [
  "America/Sao_Paulo", // UTC-3
  "America/Los_Angeles", // UTC-8/-7
  "UTC",
  "Asia/Tokyo", // UTC+9
  "Pacific/Kiritimati", // UTC+14 — extremo positivo
] as const;

const ORIGINAL_TZ = process.env.TZ;

const SAMPLE_YEARS = [2024, 2026, 2099, 2100] as const; // inclui bissexto (2024) e não-bissexto fim-de-século (2100)
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

for (const tz of TIMEZONES) {
  describe(`roundtrip dia 22 — TZ=${tz}`, () => {
    beforeAll(() => {
      process.env.TZ = tz;
    });
    afterAll(() => {
      if (ORIGINAL_TZ === undefined) delete process.env.TZ;
      else process.env.TZ = ORIGINAL_TZ;
    });

    for (const year of SAMPLE_YEARS) {
      for (const month of MONTHS) {
        const mm = String(month).padStart(2, "0");
        const input = `${year}-${mm}-22`;
        const expected = `22/${mm}/${year}`;

        it(`${input} → ${expected}`, () => {
          // parseLocalDate deve retornar Date local com getDate() === 22.
          const parsed = parseLocalDate(input);
          expect(parsed).not.toBeNull();
          expect(parsed!.getDate()).toBe(22);
          expect(parsed!.getMonth()).toBe(month - 1);
          expect(parsed!.getFullYear()).toBe(year);

          // formatLocalDateBR deve devolver "22/MM/YYYY" sem shift.
          expect(formatLocalDateBR(input)).toBe(expected);
        });
      }
    }

    it("formatLocalDateBR começa SEMPRE com '22/' para inputs no dia 22", () => {
      for (const year of SAMPLE_YEARS) {
        for (const month of MONTHS) {
          const mm = String(month).padStart(2, "0");
          const formatted = formatLocalDateBR(`${year}-${mm}-22`);
          expect(formatted.startsWith("22/")).toBe(true);
        }
      }
    });

    it("CONTRA-EXEMPLO: `new Date('YYYY-MM-22').toLocaleDateString('pt-BR')` pode shiftar — confirma que NÃO usamos esse caminho", () => {
      // Documenta o motivo do helper existir. Em TZs negativos, o caminho
      // ingênuo perde o dia 22; o helper formatLocalDateBR não.
      const naive = new Date("2026-04-22");
      const offset = new Date("2026-04-22T00:00:00").getTimezoneOffset();
      const naiveDay = naive.getDate();
      if (offset > 0) {
        // TZ negativo: o caminho ingênuo cai pra 21.
        expect(naiveDay).toBe(21);
      } else {
        expect(naiveDay).toBe(22);
      }
      // O helper, em qualquer caso, devolve 22.
      expect(formatLocalDateBR("2026-04-22")).toBe("22/04/2026");
    });
  });
}
