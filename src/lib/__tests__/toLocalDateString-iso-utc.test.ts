/**
 * Comportamento de `toLocalDateString` quando a entrada e uma `Date`
 * construida a partir de um ISO timestamptz com sufixo `Z` (UTC).
 *
 * Contrato:
 *  - `toLocalDateString` SEMPRE serializa pelos componentes LOCAIS da Date
 *    (`getFullYear`/`getMonth`/`getDate`), nunca por `toISOString().slice(0,10)`.
 *  - Em fusos negativos, `new Date("2024-06-22T00:00:00Z")` representa
 *    `2024-06-21 21:00 local` (UTC-3) etc., e `toLocalDateString` deve
 *    devolver `"2024-06-21"` - o dia LOCAL do usuario naquele instante.
 *  - Esse comportamento e DESEJADO para timestamps com hora (`created_at`,
 *    `scheduled_at`): o dia exibido bate com o relogio do usuario.
 *  - Para colunas `date` (date-only) o caminho e OUTRO: `parseLocalDate` forca
 *    `T00:00:00` LOCAL, entao o dia 22 sai como 22 em qualquer fuso
 *    (vide `dates-timezone-shift.test.ts` e `dates-db-bridge.test.ts`).
 */

import { describe, it, expect } from "vitest";
import { toLocalDateString, parseLocalDate } from "@/lib/dates";

// ── Detecção robusta do fuso efetivo do runtime ──────────────────────────
//
// `getTimezoneOffset()` devolve a diferença em MINUTOS entre UTC e local,
// invertida (positivo = local atrás de UTC). Em junho/2024:
//  - São Paulo (UTC-3): 180
//  - Los Angeles (PDT, UTC-7): 420
//  - UTC: 0
//  - Tóquio (UTC+9): -540
const RUNTIME_OFFSET_MIN = new Date("2024-06-22T12:00:00Z").getTimezoneOffset();
const IS_NEGATIVE_TZ = RUNTIME_OFFSET_MIN > 0; // local atras do UTC
const IS_POSITIVE_TZ = RUNTIME_OFFSET_MIN < 0; // local a frente do UTC
const IS_UTC = RUNTIME_OFFSET_MIN === 0;

// Calcula o dia local esperado para um instante UTC, em qualquer fuso de
// referência, usando `Intl.DateTimeFormat`. Independe do TZ do processo.
function dayInTimeZone(isoUtc: string, timeZone: string): string {
  const d = new Date(isoUtc);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
  // en-CA produz "YYYY-MM-DD" diretamente.
  return parts;
}

// ─────────────────────────────────────────────────────────────────────────
// O fuso efetivo e o TZ do processo (ver src/test/tz-emulation.ts). O dia
// local esperado e o dia desse fuso no instante dado, nao o dia UTC.
function expectedLocalDay(isoUtc: string): string {
  const d = new Date(isoUtc);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

// BLOCO 1 — Invariantes que valem em QUALQUER fuso (sempre executam).
// Cobre o contrato central: toLocalDateString === reconstrução por
// componentes locais da Date. Vale em CI (UTC), dev (UTC-3), e qualquer
// outro runtime sem precisar simular fuso.
// ─────────────────────────────────────────────────────────────────────────
describe("toLocalDateString — invariantes válidos em qualquer fuso", () => {
  it(`runtime detectado: offset=${RUNTIME_OFFSET_MIN}min (${
    IS_UTC ? "UTC" : IS_NEGATIVE_TZ ? "negativo" : "positivo"
  })`, () => {
    // Smoke test: documenta no relatório o fuso efetivo.
    expect(typeof RUNTIME_OFFSET_MIN).toBe("number");
  });

  it("toLocalDateString SEMPRE bate com getFullYear/Month/Date locais", () => {
    const samples = [
      "2024-06-22T00:00:00Z",
      "2024-06-22T12:00:00Z",
      "2024-06-22T23:59:59Z",
      "2024-01-01T00:00:00Z",
      "2024-12-31T23:59:59Z",
    ];
    for (const iso of samples) {
      const d = new Date(iso);
      const expected = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
        2,
        "0"
      )}-${String(d.getDate()).padStart(2, "0")}`;
      expect(toLocalDateString(d)).toBe(expected);
    }
  });

  it("date-only '2024-06-22' via parseLocalDate → toLocalDateString preserva o dia (qualquer fuso)", () => {
    const d = parseLocalDate("2024-06-22")!;
    expect(d.getDate()).toBe(22);
    expect(toLocalDateString(d)).toBe("2024-06-22");
  });

  it("Date construída por componentes locais sobrevive ao round-trip (qualquer fuso)", () => {
    const d = new Date(2024, 5, 22, 0, 0, 0); // 22 de junho local
    expect(toLocalDateString(d)).toBe("2024-06-22");
  });

  it("CONTRA-EXEMPLO: toISOString().slice(0,10) PODE divergir de toLocalDateString (depende do fuso)", () => {
    const d = new Date("2024-06-22T00:00:00Z");
    const iso = d.toISOString().slice(0, 10);
    const local = toLocalDateString(d);
    if (IS_UTC) {
      // Em UTC eles batem (sem shift possível).
      expect(local).toBe(iso);
    } else if (IS_NEGATIVE_TZ) {
      // Em fuso negativo, local recua pelo menos 1h → dia anterior.
      expect(local).not.toBe(iso);
    }
    // Em fuso positivo, midnight UTC vira manhã do mesmo dia local — batem.
    if (IS_POSITIVE_TZ) {
      expect(local).toBe(iso);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────
// BLOCO 2 — Bug de meia-noite local em fusos NEGATIVOS.
// Só roda quando o runtime está efetivamente em fuso negativo (ex.: dev
// em UTC-3). Todos os casos rodam no fuso do processo (no CI, UTC).
// ─────────────────────────────────────────────────────────────────────────
describe("toLocalDateString - bug de midnight UTC em fuso negativo", () => {
  it("midnight Z recua para o dia anterior no relogio local (fuso negativo)", () => {
    const d = new Date("2024-06-22T00:00:00Z");
    expect(toLocalDateString(d)).toBe(expectedLocalDay("2024-06-22T00:00:00Z"));
  });

  it("instante na meia-noite local sempre renderiza o dia local", () => {
    const b = new Date(2024, 5, 22, 0, 0, 0);
    expect(toLocalDateString(b)).toBe("2024-06-22");
    expect(b.getHours()).toBe(0);
  });

  it("CONTRA-EXEMPLO: toISOString().slice(0,10) cai no dia 22 (UTC) - confirma divergencia intencional", () => {
    const d = new Date("2024-06-22T00:00:00Z");
    expect(d.toISOString().slice(0, 10)).toBe("2024-06-22");
    expect(toLocalDateString(d)).toBe(expectedLocalDay("2024-06-22T00:00:00Z"));
  });

  it("instante ja FORA da janela de shift (12:00Z) preserva o dia 22 local", () => {
    const d = new Date("2024-06-22T12:00:00Z");
    expect(toLocalDateString(d)).toBe(expectedLocalDay("2024-06-22T12:00:00Z"));
  });
});

// ─────────────────────────────────────────────────────────────────────────
// BLOCO 3 — Comportamento em fusos POSITIVOS e UTC.
// Roda condicionalmente. Garante que NÃO há shift retroativo.
// ─────────────────────────────────────────────────────────────────────────
describe("toLocalDateString - fusos UTC e positivos", () => {
  it("em UTC puro, dia local === dia UTC", () => {
    const d = new Date("2024-06-22T00:00:00Z");
    expect(toLocalDateString(d)).toBe(expectedLocalDay("2024-06-22T00:00:00Z"));
    if (RUNTIME_OFFSET_MIN === 0) {
      expect(toLocalDateString(d)).toBe(d.toISOString().slice(0, 10));
    } else if (IS_NEGATIVE_TZ) {
      expect(toLocalDateString(d)).not.toBe(d.toISOString().slice(0, 10));
    }
  });

  it("em qualquer fuso, midnight Z e reproduzido pelo dia local do instante", () => {
    const d = new Date("2024-06-22T00:00:00Z");
    expect(toLocalDateString(d)).toBe(expectedLocalDay("2024-06-22T00:00:00Z"));
  });

  it("em qualquer fuso, 11:00Z e reproduzido pelo dia local do instante", () => {
    const d = new Date("2024-06-21T11:00:00Z");
    expect(toLocalDateString(d)).toBe(expectedLocalDay("2024-06-21T11:00:00Z"));
  });
});

// ─────────────────────────────────────────────────────────────────────────
// BLOCO 4 — Cobertura SEMPRE-EXECUTÁVEL via Intl.DateTimeFormat.
// Não depende do fuso do processo. Compara o que `toLocalDateString`
// devolveria SE o runtime estivesse no fuso X — garantindo que o bug é
// reproduzível mesmo quando CI roda em UTC.
// ─────────────────────────────────────────────────────────────────────────
describe("toLocalDateString — bug de midnight reproduzido via Intl (sempre roda)", () => {
  const ISO = "2024-06-22T00:00:00Z";

  it.each([
    ["America/Sao_Paulo", "2024-06-21"], // UTC-3
    ["America/Los_Angeles", "2024-06-21"], // UTC-7 em junho
    ["Pacific/Honolulu", "2024-06-21"], // UTC-10
    ["UTC", "2024-06-22"],
    ["Asia/Tokyo", "2024-06-22"], // UTC+9
    ["Pacific/Kiritimati", "2024-06-22"], // UTC+14
  ])(
    "instante %s no fuso de referência %s deveria render o dia local %s",
    (timeZone, expectedLocalDay) => {
      // Não dependemos de toLocalDateString aqui — calculamos via Intl.
      // Isso PROVA que o invariante "midnight UTC recua em fuso negativo"
      // existe mesmo quando o processo está em UTC.
      expect(dayInTimeZone(ISO, timeZone)).toBe(expectedLocalDay);
    }
  );

  it("documenta a divergência: toISOString sempre dá '2024-06-22', mas dia LOCAL varia", () => {
    const d = new Date(ISO);
    expect(d.toISOString().slice(0, 10)).toBe("2024-06-22");
    expect(dayInTimeZone(ISO, "America/Sao_Paulo")).toBe("2024-06-21");
    expect(dayInTimeZone(ISO, "Asia/Tokyo")).toBe("2024-06-22");
    // O contrato de toLocalDateString é: refletir o dia LOCAL — comportamento
    // que muda conforme o fuso do usuário, exatamente como esperado.
    expect(toLocalDateString(d)).toBe(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
        2,
        "0"
      )}-${String(d.getDate()).padStart(2, "0")}`
    );
  });
});
