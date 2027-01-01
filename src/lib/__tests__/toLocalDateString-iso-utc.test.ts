/**
 * Comportamento de `toLocalDateString` quando a entrada é uma `Date`
 * construída a partir de um ISO timestamptz com sufixo `Z` (UTC).
 *
 * Contrato:
 *  - `toLocalDateString` SEMPRE serializa pelos componentes LOCAIS da Date
 *    (`getFullYear`/`getMonth`/`getDate`), nunca por `toISOString().slice(0,10)`.
 *  - Em fusos negativos, `new Date("2024-06-22T00:00:00Z")` representa
 *    `2024-06-21 21:00 local` (UTC-3) etc., e `toLocalDateString` deve
 *    devolver `"2024-06-21"` — o dia LOCAL do usuário naquele instante.
 *  - Esse comportamento é DESEJADO para timestamps com hora (`created_at`,
 *    `scheduled_at`): o dia exibido bate com o relógio do usuário.
 *  - Para colunas `date` (date-only) o caminho é OUTRO: `parseLocalDate` força
 *    `T00:00:00` LOCAL, então o dia 22 sai como 22 em qualquer fuso
 *    (vide `dates-timezone-shift.test.ts` e `dates-db-bridge.test.ts`).
 *
 * ────────────────────────────────────────────────────────────
 * ROBUSTEZ EM CI — FUSO FORÇADO POR BLOCO:
 * O Vitest roda com `pool: "threads"`; em worker_threads o V8 não relê
 * `process.env.TZ` (o fuso padrão fica congelado na criação da thread). Por
 * isso `withTimezone(tz, ...)` aplica o fuso do bloco emulando os componentes
 * locais do `Date` (ver `installTimezoneEmulation`) e seta `process.env.TZ`;
 * em `afterAll` restaura `Date` e o TZ original — `dates-timezone-shift.test.ts`
 * usa o mesmo mecanismo. Nenhum caso é pulado: em CI (UTC) e em máquina de
 * dev (BRT) a suíte inteira executa.
 *
 *  1. Detecta o offset REAL do runtime via `Date#getTimezoneOffset()`
 *     (só para o smoke test e o contra-exemplo do Bloco 1).
 *  2. Bloco 1 — invariantes válidos em qualquer fuso (roda no TZ corrente).
 *  3. Blocos 2/3 — `withTimezone(tz, ...)` força o fuso (America/Sao_Paulo,
 *     UTC, Asia/Tokyo, Pacific/Kiritimati) e restaura em seguida.
 *  4. Bloco 4 — `Intl.DateTimeFormat({ timeZone: ... })` CALCULA o dia
 *     local esperado em qualquer fuso de referência, sem mudar TZ.
 * ────────────────────────────────────────────────────────────
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { toLocalDateString, parseLocalDate } from "@/lib/dates";

// O Vitest roda com `pool: "threads"` e, em worker_threads, o V8 guarda o fuso
// padrão na criação da thread e NÃO relê `process.env.TZ`. Por isso o fuso do
// bloco é aplicado emulando os componentes locais do `Date` (mesmo instante
// `getTime`, deslocamento = offset da zona alvo) + `process.env.TZ` para quem
// lê a variável diretamente. O fuso original é restaurado em `afterAll`.
const ORIGINAL_TZ = process.env.TZ;
const ORIGINAL_DATE = globalThis.Date;

// Offset (em minutos, convenção Date, em Janeiro) de uma zona IANA via Intl.
function zoneOffsetMinutes(timeZone: string, at: Date): number {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
  return Math.round((at.getTime() - asUtc) / 60000);
}

// Emula o fuso `tz` no pool "threads" do Vitest: em worker_threads o V8 guarda
// o fuso padrão na criação da thread e NÃO relê `process.env.TZ`. Só os
// componentes locais do Date (getDate/getHours/getTimezoneOffset/toString,…)
// são redirecionados para a zona alvo; o instante (`getTime`) não muda.
function installTimezoneEmulation(tz: string, epochMs: number) {
  const RealDate = Date;
  const offset = zoneOffsetMinutes(tz, new RealDate(epochMs));
  class PatchedDate extends RealDate {
    static now() {
      return RealDate.now();
    }
    getTimezoneOffset() {
      return offset;
    }
    getHours() { return new RealDate(this.getTime() - offset * 60000).getUTCHours(); }
    getMinutes() { return new RealDate(this.getTime() - offset * 60000).getUTCMinutes(); }
    getSeconds() { return new RealDate(this.getTime() - offset * 60000).getUTCSeconds(); }
    getMilliseconds() { return this.getTime() % 1000; }
    getDate() { return new RealDate(this.getTime() - offset * 60000).getUTCDate(); }
    getDay() { return new RealDate(this.getTime() - offset * 60000).getUTCDay(); }
    getMonth() { return new RealDate(this.getTime() - offset * 60000).getUTCMonth(); }
    getFullYear() { return new RealDate(this.getTime() - offset * 60000).getUTCFullYear(); }
    toString() {
      const d = new RealDate(this.getTime() - offset * 60000);
      return `${d.toISOString().slice(0, 19).replace("T", " ")} local(${tz})`;
    }
  }
  return PatchedDate;
}



// ── Detecção robusta do fuso efetivo do runtime ──────────────────────────
//
// `getTimezoneOffset()` devolve a diferença em MINUTOS entre UTC e local,
// invertida (positivo = local atrás de UTC). Em junho/2024:
//  - São Paulo (UTC-3): 180
//  - Los Angeles (PDT, UTC-7): 420
//  - UTC: 0
//  - Tóquio (UTC+9): -540
const RUNTIME_OFFSET_MIN = new Date("2024-06-22T12:00:00Z").getTimezoneOffset();
const IS_NEGATIVE_TZ = RUNTIME_OFFSET_MIN > 0; // local atrás do UTC
const IS_POSITIVE_TZ = RUNTIME_OFFSET_MIN < 0; // local à frente do UTC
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

// ──────────────────────────────────────────────────────────────────────
// Blocos 2 e 3 — FUSO FORÇADO.
// Antes estes casos eram condicionais e ficavam PULADOS em CI (UTC) ou na
// máquina de dev (BRT), o que escondeu a regressão de meia-noite por meses.
// `withTimezone` fixa `process.env.TZ` em `beforeAll` (o V8 relê a variável a
// cada `Date`/`Intl` novo) e restaura o valor original em `afterAll`, então
// TODOS os casos abaixo rodam sempre, em qualquer máquina.
// ──────────────────────────────────────────────────────────────────────

const ORIGINAL_TZ = process.env.TZ;

function withTimezone(tz: string, fn: () => void) {
  describe(`com TZ=${tz}`, () => {
    beforeAll(() => {
      process.env.TZ = tz;
  globalThis.Date = installTimezoneEmulation(tz, Date.now());
    });

    afterAll(() => {
  globalThis.Date = ORIGINAL_DATE;
      if (ORIGINAL_TZ === undefined) delete process.env.TZ;
      else process.env.TZ = ORIGINAL_TZ;
    });

    fn();
  });
}

// ───────────────────────────────────────────────────────────────────────
// BLOCO 2 — Bug de meia-noite local em fusos NEGATIVOS.
// Fuso forçado em America/Sao_Paulo (UTC-3, sem horário de verão desde 2019):
// `new Date("...T00:00:00Z")` cai em 21:00 do dia ANTERIOR no relógio local.
// ───────────────────────────────────────────────────────────────────────
withTimezone("America/Sao_Paulo", () => {
  describe("toLocalDateString — bug de midnight UTC em fuso negativo", () => {
    it("midnight Z recua para o dia anterior no relógio local", () => {
      const d = new Date("2024-06-22T00:00:00Z");
      // No fuso de São Paulo, getDate() local é 21 (não 22).
      expect(d.getDate()).toBe(21);
      expect(toLocalDateString(d)).toBe("2024-06-21");
    });

    it("instante equivalente com offset explícito produz o MESMO dia local", () => {
      const a = new Date("2024-06-22T00:00:00Z");
      // 2024-06-22T00:00:00Z === 2024-06-21T(24-|offset|):00:00 local.
      const offsetH = new Date("2024-06-22T00:00:00Z").getTimezoneOffset() / 60;
      const localHour = String(24 - offsetH).padStart(2, "0");
      const offsetStr = `-${String(offsetH).padStart(2, "0")}:00`;
      const b = new Date(`2024-06-21T${localHour}:00:00${offsetStr}`);
      // Os dois Date representam o mesmo instante.
      expect(a.getTime()).toBe(b.getTime());
      expect(toLocalDateString(a)).toBe(toLocalDateString(b));
    });

    it("CONTRA-EXEMPLO: toISOString().slice(0,10) cai no dia 22 (UTC) — confirma divergência intencional", () => {
      const d = new Date("2024-06-22T00:00:00Z");
      expect(d.toISOString().slice(0, 10)).toBe("2024-06-22");
      expect(toLocalDateString(d)).toBe("2024-06-21");
    });

    it("instante já FORA da janela de shift (12:00Z) preserva o dia 22 local", () => {
      // 12:00Z em UTC-3 ainda é dia 22 local.
      const d = new Date("2024-06-22T12:00:00Z");
      expect(toLocalDateString(d)).toBe("2024-06-22");
    });
  });
});

// ───────────────────────────────────────────────────────────────────────
// BLOCO 3 — Comportamento em fusos POSITIVOS e UTC.
// Garante que NÃO há shift retroativo fora dos fusos negativos.
// ───────────────────────────────────────────────────────────────────────
withTimezone("UTC", () => {
  describe("toLocalDateString — em UTC puro", () => {
    it("dia local === dia UTC", () => {
      const d = new Date("2024-06-22T00:00:00Z");
      expect(toLocalDateString(d)).toBe("2024-06-22");
      expect(toLocalDateString(d)).toBe(d.toISOString().slice(0, 10));
    });
  });
});

withTimezone("Asia/Tokyo", () => {
  describe("toLocalDateString — fuso positivo", () => {
    it("midnight Z já é manhã do MESMO dia local", () => {
      const d = new Date("2024-06-22T00:00:00Z");
      expect(toLocalDateString(d)).toBe("2024-06-22");
    });
  });
});

withTimezone("Pacific/Kiritimati", () => {
  describe("toLocalDateString — fuso positivo máximo", () => {
    it("instante 11:00Z pode AVANÇAR para o dia seguinte em UTC+14 (Kiritimati)", () => {
      // 11:00Z + 14h = 01:00 do dia seguinte no relógio local.
      const d = new Date("2024-06-21T11:00:00Z");
      expect(toLocalDateString(d)).toBe("2024-06-22");
    });
  });
});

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
