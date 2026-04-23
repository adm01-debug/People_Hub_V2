/**
 * Comportamento de `toLocalDateString` quando a entrada é uma `Date`
 * construída a partir de um ISO timestamptz com sufixo `Z` (UTC).
 *
 * Contrato:
 *  - `toLocalDateString` SEMPRE serializa pelos componentes LOCAIS da Date
 *    (`getFullYear`/`getMonth`/`getDate`), nunca por `toISOString().slice(0,10)`.
 *  - Portanto, em fusos negativos, `new Date("2024-06-22T00:00:00Z")` representa
 *    `2024-06-21 21:00 local` (UTC-3) ou `2024-06-21 17:00 local` (UTC-7), e
 *    `toLocalDateString` deve devolver `"2024-06-21"` — porque ESSE é o dia
 *    local do usuário naquele instante.
 *  - Esse comportamento é DESEJADO para timestamps com hora (ex.: `created_at`,
 *    `scheduled_at`): o dia exibido tem que bater com o relógio do usuário.
 *  - Para colunas `date` (date-only) o caminho é OUTRO: `parseLocalDate` força
 *    `T00:00:00` LOCAL, então o dia 22 sai como 22 em qualquer fuso (vide
 *    `dates-timezone-shift.test.ts` e `dates-db-bridge.test.ts`).
 *
 * Esses dois caminhos são intencionalmente diferentes — esses testes travam
 * o contrato pra garantir que ninguém "conserte" um sem entender o outro.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { toLocalDateString, parseLocalDate } from "@/lib/dates";

const ORIGINAL_TZ = process.env.TZ;

type TzCase = {
  tz: string;
  /** Dia LOCAL esperado quando o instante é `2024-06-22T00:00:00Z`. */
  expectedLocalDay: string;
  /** Descrição humana do offset pra clareza nos logs de teste. */
  description: string;
};

const NEGATIVE_TZ_CASES: TzCase[] = [
  {
    tz: "America/Sao_Paulo", // UTC-3, sem DST em 2024
    expectedLocalDay: "2024-06-21",
    description: "UTC-3 (BRT, sem DST)",
  },
  {
    tz: "America/Los_Angeles", // UTC-7 em junho (PDT)
    expectedLocalDay: "2024-06-21",
    description: "UTC-7 (PDT, com DST de verão)",
  },
  {
    tz: "America/Anchorage", // UTC-8 em junho (AKDT)
    expectedLocalDay: "2024-06-21",
    description: "UTC-8 (AKDT)",
  },
  {
    tz: "Pacific/Honolulu", // UTC-10 (sem DST)
    expectedLocalDay: "2024-06-21",
    description: "UTC-10 (HST, sem DST)",
  },
];

const POSITIVE_AND_UTC_CASES: TzCase[] = [
  {
    tz: "UTC",
    expectedLocalDay: "2024-06-22",
    description: "UTC (referência, sem shift possível)",
  },
  {
    tz: "Asia/Tokyo", // UTC+9
    expectedLocalDay: "2024-06-22",
    description: "UTC+9 (JST)",
  },
  {
    tz: "Pacific/Kiritimati", // UTC+14
    expectedLocalDay: "2024-06-22",
    description: "UTC+14 (extremo positivo)",
  },
];

const ISO_UTC_INPUT = "2024-06-22T00:00:00Z";

for (const { tz, expectedLocalDay, description } of NEGATIVE_TZ_CASES) {
  describe(`toLocalDateString com ISO Z em fuso negativo — ${tz} (${description})`, () => {
    beforeAll(() => {
      process.env.TZ = tz;
    });
    afterAll(() => {
      process.env.TZ = ORIGINAL_TZ;
    });

    it(`new Date('${ISO_UTC_INPUT}') → toLocalDateString === '${expectedLocalDay}' (dia LOCAL preservado)`, () => {
      // Em fusos negativos, midnight UTC já caiu no dia 21 local.
      // O contrato é: serializar o dia LOCAL, não o UTC.
      const d = new Date(ISO_UTC_INPUT);
      expect(toLocalDateString(d)).toBe(expectedLocalDay);
    });

    it("getDate() local bate com o dia serializado", () => {
      const d = new Date(ISO_UTC_INPUT);
      const expectedDay = Number(expectedLocalDay.split("-")[2]);
      expect(d.getDate()).toBe(expectedDay);
      expect(toLocalDateString(d)).toBe(expectedLocalDay);
    });

    it("CONTRA-EXEMPLO: toISOString().slice(0,10) devolveria '2024-06-22' (UTC) — confirma que NÃO usamos esse caminho", () => {
      const d = new Date(ISO_UTC_INPUT);
      // O caminho ingênuo (toISOString) sempre devolve o dia UTC.
      expect(d.toISOString().slice(0, 10)).toBe("2024-06-22");
      // O helper, por design, devolve o dia LOCAL — diferente em TZ negativo.
      expect(toLocalDateString(d)).not.toBe(d.toISOString().slice(0, 10));
      expect(toLocalDateString(d)).toBe(expectedLocalDay);
    });

    it("ISO com offset explícito '-03:00' resulta no mesmo instante e mesmo dia local em São Paulo", () => {
      // 2024-06-22T00:00:00Z === 2024-06-21T21:00:00-03:00 (mesmo instante).
      // Em São Paulo o dia local é 21. Em outros TZs negativos pode variar,
      // então só travamos pra `America/Sao_Paulo`.
      if (tz !== "America/Sao_Paulo") return;
      const a = new Date("2024-06-22T00:00:00Z");
      const b = new Date("2024-06-21T21:00:00-03:00");
      expect(a.getTime()).toBe(b.getTime());
      expect(toLocalDateString(a)).toBe(toLocalDateString(b));
      expect(toLocalDateString(a)).toBe("2024-06-21");
    });

    it("date-only '2024-06-22' (coluna `date` do Postgres) NÃO sofre o shift — caminho separado via parseLocalDate", () => {
      // Documenta a divergência intencional entre os dois caminhos:
      //  - ISO Z → toLocalDateString reflete o dia LOCAL (pode ser 21).
      //  - Date-only → parseLocalDate força T00:00:00 LOCAL → SEMPRE dia 22.
      const fromDateOnly = parseLocalDate("2024-06-22")!;
      expect(fromDateOnly.getDate()).toBe(22);
      expect(toLocalDateString(fromDateOnly)).toBe("2024-06-22");
    });
  });
}

for (const { tz, expectedLocalDay, description } of POSITIVE_AND_UTC_CASES) {
  describe(`toLocalDateString com ISO Z em fuso ≥ UTC — ${tz} (${description})`, () => {
    beforeAll(() => {
      process.env.TZ = tz;
    });
    afterAll(() => {
      process.env.TZ = ORIGINAL_TZ;
    });

    it(`'${ISO_UTC_INPUT}' → '${expectedLocalDay}' (sem shift retroativo)`, () => {
      const d = new Date(ISO_UTC_INPUT);
      expect(toLocalDateString(d)).toBe(expectedLocalDay);
    });

    it("Pacific/Kiritimati: instante 2024-06-21T11:00:00Z já é dia 22 local (UTC+14)", () => {
      if (tz !== "Pacific/Kiritimati") return;
      // 11h UTC + 14h = 01h do dia seguinte local.
      const d = new Date("2024-06-21T11:00:00Z");
      expect(toLocalDateString(d)).toBe("2024-06-22");
    });
  });
}

describe("toLocalDateString — instantes na borda (00:00 e 23:59 UTC)", () => {
  beforeAll(() => {
    process.env.TZ = "America/Sao_Paulo";
  });
  afterAll(() => {
    process.env.TZ = ORIGINAL_TZ;
  });

  it("00:00:00Z em UTC-3 vira 21:00 do dia anterior local → dia local recua", () => {
    const d = new Date("2024-06-22T00:00:00Z");
    expect(toLocalDateString(d)).toBe("2024-06-21");
  });

  it("03:00:00Z em UTC-3 já é 00:00 local → dia local bate com UTC", () => {
    const d = new Date("2024-06-22T03:00:00Z");
    expect(toLocalDateString(d)).toBe("2024-06-22");
  });

  it("23:59:59Z em UTC-3 é 20:59 local → ainda dia 22", () => {
    const d = new Date("2024-06-22T23:59:59Z");
    expect(toLocalDateString(d)).toBe("2024-06-22");
  });

  it("02:59:59Z em UTC-3 ainda é 23:59 do dia anterior local", () => {
    const d = new Date("2024-06-22T02:59:59Z");
    expect(toLocalDateString(d)).toBe("2024-06-21");
  });
});
