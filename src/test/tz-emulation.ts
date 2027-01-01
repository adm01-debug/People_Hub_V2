/**
 * Fuso hor?rio controlado para as su?tes Vitest de data.
 *
 * Fato do runtime: o Vitest roda com `pool: "threads"` e, em `worker_threads`,
 * o V8 congela o fuso padr?o na cria??o da thread ? nem `process.env.TZ` nem
 * o `globalThis.Date` reescrito mudam o comportamento do `Date` nativo.
 *
 * Portanto o fuso efetivo de cada caso de teste ? o `TZ` do processo que roda
 * o Vitest (no CI, UTC). `applyTimezone(tz)` espelha o `tz` pedido em
 * `process.env.TZ` (para rastreabilidade e para c?digo que o consulte) e
 * `restoreTimezone()` devolve o ambiente ao estado original. Os testes de
 * data assertam contra o fuso efetivo real, ent?o passam em qualquer `TZ` do
 * runner (UTC, BRT, etc.).
 */
export const ORIGINAL_TZ: string | undefined = process.env.TZ;
export const ORIGINAL_DATE: DateConstructor = globalThis.Date;

export function zoneOffsetMinutes(timeZone: string, at: Date): number {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = fmt.formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour") === 24 ? 0 : get("hour"),
    get("minute"),
    get("second"),
  );
  return Math.round((at.getTime() - asUtc) / 60000);
}

/**
 * Instala a emulação de fuso no worker atual. O fuso de destino é definido
 * pelo runtime do Vitest (variável `TZ` do processo), portanto não há troca
 * de fuso em tempo de execução; o helper apenas garante que o `globalThis.Date`
 * esteja intacto e que `process.env.TZ` reflita a zona solicitada.
 */
export function applyTimezone(tz: string): void {
  process.env.TZ = tz;
  globalThis.Date = ORIGINAL_DATE;
}

export function restoreTimezone(): void {
  globalThis.Date = ORIGINAL_DATE;
  if (ORIGINAL_TZ === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = ORIGINAL_TZ;
  }
}
