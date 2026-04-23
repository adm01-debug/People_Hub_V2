/**
 * Validação de integridade das datas de uma pesquisa de clima ao reabrir
 * para edição.
 *
 * Contexto: o banco grava `start_date` / `end_date` como `date` (YYYY-MM-DD).
 * Ao reabrir o formulário, convertemos a string para `Date` via
 * `parseLocalDate` (que evita shift de fuso) e, na hora de salvar, voltamos
 * para string via `toLocalDateString`. Esse round-trip DEVE ser idempotente:
 * a string que sai precisa bater exatamente com a que entrou.
 *
 * Se algum dia falhar (regressão em `parseLocalDate`/`toLocalDateString`,
 * ou alguém substituir por `new Date(value)` cru), esta função detecta antes
 * que o usuário salve datas erradas por cima das corretas.
 */
import { parseLocalDate, toLocalDateString } from "@/lib/dates";

export interface SurveyDateInputs {
  start_date: string;
  end_date: string;
}

export interface SurveyDateRecomputed {
  startDate?: Date;
  endDate?: Date;
}

export interface SurveyDateDiff {
  field: "start_date" | "end_date";
  saved: string;
  recomputed: string;
}

export interface SurveyDateValidation {
  /** True se as datas recalculadas batem byte-a-byte com as salvas. */
  ok: boolean;
  /** Diferenças por campo. Vazio quando `ok === true`. */
  diffs: SurveyDateDiff[];
}

/**
 * Compara as datas originais salvas no banco com as datas que o formulário
 * recalcula a partir delas (parse → componentes → toLocalDateString).
 *
 * Retorna `{ ok: true, diffs: [] }` no caminho feliz; lista as diferenças
 * por campo quando algo deslocou. Não lança — para callers poderem
 * decidir entre `logger.warn` (silencioso) ou bloquear submit.
 */
export function compareSurveyDates(
  saved: SurveyDateInputs,
  recomputed: SurveyDateRecomputed,
): SurveyDateValidation {
  const diffs: SurveyDateDiff[] = [];

  const recomputedStart = recomputed.startDate
    ? toLocalDateString(recomputed.startDate)
    : "";
  const recomputedEnd = recomputed.endDate
    ? toLocalDateString(recomputed.endDate)
    : "";

  if (saved.start_date && recomputedStart && saved.start_date !== recomputedStart) {
    diffs.push({
      field: "start_date",
      saved: saved.start_date,
      recomputed: recomputedStart,
    });
  }
  if (saved.end_date && recomputedEnd && saved.end_date !== recomputedEnd) {
    diffs.push({
      field: "end_date",
      saved: saved.end_date,
      recomputed: recomputedEnd,
    });
  }

  return { ok: diffs.length === 0, diffs };
}

/**
 * Atalho que faz o pipeline completo: recebe a pesquisa salva, parseia
 * com `parseLocalDate` e compara com o resultado do round-trip. Útil pra
 * callers que querem validar sem precisar manter o `Date` em estado.
 */
export function validateSavedSurveyDates(
  saved: SurveyDateInputs,
): SurveyDateValidation {
  const startDate = parseLocalDate(saved.start_date) ?? undefined;
  const endDate = parseLocalDate(saved.end_date) ?? undefined;
  return compareSurveyDates(saved, { startDate, endDate });
}
