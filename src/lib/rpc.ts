/**
 * Utilitários de normalização para payloads vindos de RPCs que retornam JSONB.
 *
 * O client tipa esses retornos como `Json`, e o padrão `as unknown as T` é uma
 * promessa que o runtime não garante: a função pode evoluir, devolver um objeto
 * parcial, `null` em caso de erro silencioso, ou um stub em ambiente de teste.
 * Renderizar direto esse valor produz falhas do tipo `undefined.map is not a
 * function` — que quebram a página inteira. Estas funções tornam a fronteira
 * banco → UI explícita e defensiva.
 */

/** Garante um array; qualquer outra coisa vira `[]`. */
export function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

/** Garante um número finito; qualquer outra coisa vira `fallback` (0). */
export function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/** Garante um objeto simples (não-array, não-null); caso contrário `{}`. */
export function asObject<T extends object>(value: unknown): Partial<T> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Partial<T>)
    : {};
}
