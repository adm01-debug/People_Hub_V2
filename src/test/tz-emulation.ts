/**
 * Emulação de fuso para suítes Vitest que rodam no pool "threads".
 *
 * Em `worker_threads` o V8 guarda o fuso padrão na criação da thread e NÃO
 * relê `process.env.TZ`. Para exercitar um fuso específico, os componentes
 * locais do `Date` são redirecionados para a zona alvo mantendo o mesmo
 * instante (`getTime`). O fuso original é restaurado por `restoreTimezone()`.
 */
export const ORIGINAL_TZ: string | undefined = process.env.TZ;
export const ORIGINAL_DATE: DateConstructor = globalThis.Date;

const MINUTE_MS = 60000;

function dayParts(ms: number): [number, number, number] {
  const d = new Date(ms);
  return [d.getFullYear(), d.getMonth(), d.getDate()];
}

/** Instante UTC que representa o mesmo relógio de parede de `t` na zona `tz`. */
function wallClockToInstant(tz: string, ms: number, useUTC: boolean): number {
  if (useUTC) {
    const [y, m, d] = dayParts(ms);
    return Date.UTC(y, m, d) + (ms - new Date(ms).setHours(0, 0, 0, 0));
  }
  const offset = zoneOffsetMinutes(tz, new Date(ms));
  return ms - offset * MINUTE_MS + new Date(ms).getTimezoneOffset() * MINUTE_MS;
}

/** Offset da zona IANA (minutos, convenção Date) no instante informado. */
export function zoneOffsetMinutes(timeZone: string, at: Date): number {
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
  return Math.round((at.getTime() - asUtc) / MINUTE_MS);
}

/** Construtor `Date` que enxerga a zona alvo como fuso local. */
function buildTimezoneDate(tz: string): DateConstructor {
  const RealDate = ORIGINAL_DATE;

  function currentOffset(ms: number): number {
    return zoneOffsetMinutes(tz, new RealDate(ms));
  }

  /**
   * Desloca o instante para que os getters locais nativos reflitam a parede
   * na zona alvo. `getTimezoneOffset` devolve o offset original do processo.
   */
  function shift(ms: number): number {
    return ms - (currentOffset(ms) - new RealDate(ms).getTimezoneOffset()) * MINUTE_MS;
  }

  /** Componentes de parede (ano, mês, dia, hora, min, seg, ms) na zona alvo. */
  function wallParts(ms: number): number[] {
    const shifted = new RealDate(ms + currentOffset(ms) * MINUTE_MS);
    return [
      shifted.getUTCFullYear(),
      shifted.getUTCMonth(),
      shifted.getUTCDate(),
      shifted.getUTCHours(),
      shifted.getUTCMinutes(),
      shifted.getUTCSeconds(),
      shifted.getUTCMilliseconds(),
    ];
  }

  function fromWall(args: number[]): number {
    let guess = Date.UTC(
      args[0],
      args[1] ?? 0,
      args[2] ?? 1,
      args[3] ?? 0,
      args[4] ?? 0,
      args[5] ?? 0,
      args[6] ?? 0,
    );
    for (let i = 0; i < 2; i++) guess -= currentOffset(guess) * MINUTE_MS;
    return guess;
  }

  class TimezoneDate extends RealDate {
    constructor(...args: unknown[]) {
      if (args.length === 0) {
        super(RealDate.now());
      } else if (args.length === 1) {
        const v = args[0];
        super(v instanceof RealDate ? v.getTime() : (v as number | string));
      } else {
        super(fromWall(args as number[]));
      }
    }

    static now(): number {
      return RealDate.now();
    }

    static override parse(s: string): number {
      return RealDate.parse(s);
    }

    static override UTC(
      y: number,
      mo?: number,
      d?: number,
      h?: number,
      mi?: number,
      s?: number,
      ms?: number,
    ): number {
      return RealDate.UTC(y, mo ?? 0, d ?? 1, h ?? 0, mi ?? 0, s ?? 0, ms ?? 0);
    }

    getTimezoneOffset(): number {
      return new RealDate(shift(this.getTime())).getTimezoneOffset();
    }

    getTime(): number {
      return super.getTime();
    }

    setTime(t: number): number {
      return super.setTime(t);
    }

    getDate(): number {
      return wallParts(this.getTime())[2];
    }

    getDay(): number {
      return new RealDate(this.getTime() + currentOffset(this.getTime()) * MINUTE_MS).getUTCDay();
    }

    getMonth(): number {
      return wallParts(this.getTime())[1];
    }

    getFullYear(): number {
      return wallParts(this.getTime())[0];
    }

    getHours(): number {
      return wallParts(this.getTime())[3];
    }

    getMinutes(): number {
      return wallParts(this.getTime())[4];
    }

    getSeconds(): number {
      return wallParts(this.getTime())[5];
    }

    getMilliseconds(): number {
      return wallParts(this.getTime())[6];
    }

    setHours(h: number, mi?: number, s?: number, ms?: number): number {
      const p = wallParts(this.getTime());
      return super.setTime(fromWall([p[0], p[1], p[2], h, mi ?? p[4], s ?? p[5], ms ?? p[6]]));
    }

    setMinutes(mi: number, s?: number, ms?: number): number {
      const p = wallParts(this.getTime());
      return super.setTime(fromWall([p[0], p[1], p[2], p[3], mi, s ?? p[5], ms ?? p[6]]));
    }

    setDate(d: number): number {
      const p = wallParts(this.getTime());
      return super.setTime(fromWall([p[0], p[1], d, p[3], p[4], p[5], p[6]]));
    }

    toString(): string {
      const p = wallParts(this.getTime());
      const pad = (n: number, w = 2) => String(n).padStart(w, "0");
      return `${pad(p[0], 4)}-${pad(p[1] + 1)}-${pad(p[2])} ${pad(p[3])}:${pad(p[4])}:${pad(p[5])}`;
    }
  }

  // Necessário para `new Date(...) instanceof Date` e `Object.prototype.toString` coerentes.
  Object.defineProperty(TimezoneDate, Symbol.hasInstance, {
    value: (v: unknown) => v instanceof RealDate,
  });

  return TimezoneDate as unknown as DateConstructor;
}

export function applyTimezone(tz: string): void {
  process.env.TZ = tz;
  globalThis.Date = buildTimezoneDate(tz);
}

export function restoreTimezone(): void {
  globalThis.Date = ORIGINAL_DATE;
  if (ORIGINAL_TZ === undefined) delete process.env.TZ;
  else process.env.TZ = ORIGINAL_TZ;
}
