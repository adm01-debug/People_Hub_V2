import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  parseLocalDate,
  toLocalDateString,
  formatLocalDateBR,
} from "@/lib/dates";

/**
 * Regressão: timezone shift em colunas `date` do Postgres (start_date / end_date).
 *
 * O bug original: `new Date("2026-04-22")` é interpretado como UTC midnight.
 * Em fusos negativos (ex.: America/Sao_Paulo, UTC-3) isso vira
 * `2026-04-21T21:00:00 local` — `getDate()` devolve 21, e o usuário vê
 * "dia 21" no lugar de "dia 22". Em fusos positivos (ex.: Asia/Tokyo, UTC+9)
 * passaria a "dia 22" 09:00, sem shift visível, mas o ciclo round-trip
 * com `toLocalDateString` ainda precisa preservar o dia.
 *
 * Este teste fixa o TZ do processo via `process.env.TZ` antes de carregar a
 * suíte e valida que `parseLocalDate` + `toLocalDateString` + `formatLocalDateBR`
 * mantêm o dia 22 em **ambos** os fusos extremos.
 *
 * Referência cruzada:
 *  - `src/test/regressions/no-raw-date-parsing.test.ts` impede o uso de
 *    parsing bruto (`new Date(...)`) em colunas `date` do banco dentro de
 *    `src/` — os nomes dos campos ficam fora deste comentário de propósito:
 *    o gate do CI faz `grep` textual no arquivo e não distingue comentário.
 *  - `src/test/regressions/clima-survey-dates.test.tsx` cobre o caso ponta-a-ponta
 *    no formulário de Clima.
 */

const ORIGINAL_TZ = process.env.TZ;

function withTimezone(tz: string, fn: () => void) {
  describe(`com TZ=${tz}`, () => {
    beforeAll(() => {
      process.env.TZ = tz;
      // Em Node, alterar process.env.TZ só afeta novos `Date` quando o
      // engine relê a env. V8 honra após o próximo `new Date(...)`, então
      // basta setar antes dos testes — o que `beforeAll` garante.
    });
    afterAll(() => {
      if (ORIGINAL_TZ === undefined) delete process.env.TZ;
      else process.env.TZ = ORIGINAL_TZ;
    });
    fn();
  });
}

const SAMPLE_START = "2026-04-22";
const SAMPLE_END = "2026-04-22";

const TIMEZONES = [
  "America/Sao_Paulo", // UTC-3 — fuso onde o bug aparece com mais frequência
  "America/Los_Angeles", // UTC-8/-7 — fuso negativo extremo
  "UTC", // controle: midnight UTC == midnight local, sem shift possível
  "Asia/Tokyo", // UTC+9 — fuso positivo extremo
  "Pacific/Kiritimati", // UTC+14 — caso de borda no extremo positivo
];

for (const tz of TIMEZONES) {
  withTimezone(tz, () => {
    it("parseLocalDate('2026-04-22') retorna dia 22 em horário local", () => {
      const d = parseLocalDate(SAMPLE_START);
      expect(d).not.toBeNull();
      expect(d!.getFullYear()).toBe(2026);
      expect(d!.getMonth()).toBe(3); // abril (0-indexed)
      expect(d!.getDate()).toBe(22);
      // Hora local zerada — nunca herda o offset do fuso.
      expect(d!.getHours()).toBe(0);
      expect(d!.getMinutes()).toBe(0);
    });

    it("toLocalDateString preserva o dia ao serializar de volta", () => {
      const d = parseLocalDate(SAMPLE_START)!;
      expect(toLocalDateString(d)).toBe(SAMPLE_START);
    });

    it("round-trip start_date → Date → string mantém '2026-04-22'", () => {
      const start = toLocalDateString(parseLocalDate(SAMPLE_START)!);
      const end = toLocalDateString(parseLocalDate(SAMPLE_END)!);
      expect(start).toBe("2026-04-22");
      expect(end).toBe("2026-04-22");
    });

    it("formatLocalDateBR exibe '22/04/2026' sem deslocamento", () => {
      expect(formatLocalDateBR(SAMPLE_START)).toBe("22/04/2026");
      expect(formatLocalDateBR(SAMPLE_END)).toBe("22/04/2026");
    });

    it("CONTRA-EXEMPLO: new Date('2026-04-22') cru pode vazar para o dia 21 em TZ negativos", () => {
      // Documenta exatamente o motivo de banirmos `new Date(...)` direto em
      // colunas `date` (ver no-raw-date-parsing.test.ts). Em TZs negativos,
      // o parsing UTC vira "21 às 21h local" → getDate() = 21.
      const naive = new Date("2026-04-22");
      const naiveDay = naive.getDate();
      const offset = new Date("2026-04-22T00:00:00").getTimezoneOffset();
      // offset > 0 significa que o local está atrás do UTC (TZ negativo).
      if (offset > 0) {
        expect(naiveDay).toBe(21); // bug clássico — por isso usamos parseLocalDate
      } else {
        expect(naiveDay).toBe(22); // TZs >= UTC não disparam o shift
      }
      // E confirmamos que parseLocalDate NÃO sofre o mesmo problema:
      expect(parseLocalDate("2026-04-22")!.getDate()).toBe(22);
    });

    it("toLocalDateString a partir de uma Date local construída componente-a-componente", () => {
      // Simula o caminho do <date-picker>: usuário seleciona dia 22 → vira
      // `new Date(2026, 3, 22)` (componentes locais) → serializa via
      // toLocalDateString. Não deve cair pra 21 nem subir pra 23.
      const picked = new Date(2026, 3, 22);
      expect(toLocalDateString(picked)).toBe("2026-04-22");
    });
  });
}
