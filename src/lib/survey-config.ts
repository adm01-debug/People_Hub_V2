import type { QuestionType } from "@/hooks/useClimate";

/**
 * Tipos que mostram alternativas clicaveis (radio/checkbox) e por isso
 * demandam ao menos uma opcao cadastrada. Espelha `OPTION_TYPES` do editor.
 */
export const OPTION_TYPES: QuestionType[] = ["multiple_choice", "single_choice", "ranking", "matrix"];

/** Tipos cujo valor e textual: o responder digita livremente. */
export const FREE_TEXT_TYPES: QuestionType[] = ["text"];

/** Tipos opcionais por padrao (nao bloqueiam o envio quando em branco). */
export const OPTIONAL_TYPES: QuestionType[] = ["text"];

/** Escala Likert de 1 a 5 usada pelo tipo `scale`. */
export const SCALE_MIN = 1;
export const SCALE_MAX = 5;

/** Escala eNPS de 0 a 10. */
export const ENPS_MIN = 0;
export const ENPS_MAX = 10;

export interface MatrixConfig {
  rows: string[];
  cols: string[];
}

export interface SliderConfig {
  min: number;
  max: number;
  step: number;
}

const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((i) => typeof i === "string" && i.trim().length > 0);

/**
 * `survey_questions.options` nasceu como `string[]` e passou a aceitar
 * metadados por tipo. Aceita os dois formatos para nao quebrar enquete
 * criada antes da ampliacao do enum.
 */
export function choicesOf(options: unknown): string[] {
  if (isStringArray(options)) return options;
  if (options && typeof options === "object") {
    const o = options as Record<string, unknown>;
    for (const key of ["choices", "options"]) {
      if (isStringArray(o[key])) return o[key] as string[];
    }
  }
  return [];
}

function numberOr(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Configuracao do slider. Sem metadados, cai numa escala 0–10 de passo 1,
 * que e o intervalo que a maioria das perguntas de nota usa.
 */
export function sliderOf(options: unknown): SliderConfig {
  const o = (options && typeof options === "object" ? options : {}) as Record<string, unknown>;
  const min = numberOr(o.min, 0);
  const max = numberOr(o.max, 10);
  const rawStep = numberOr(o.step, 1);
  const step = rawStep > 0 ? rawStep : 1;
  return { min, max: max > min ? max : min + 1, step };
}

/** Linhas x colunas da pergunta de matriz. */
export function matrixOf(options: unknown): MatrixConfig {
  const o = (options && typeof options === "object" ? options : {}) as Record<string, unknown>;
  const rows = isStringArray(o.matrix_rows) ? (o.matrix_rows as string[]) : choicesOf(options);
  const cols = isStringArray(o.matrix_cols)
    ? (o.matrix_cols as string[])
    : ["Discordo totalmente", "Discordo", "Neutro", "Concordo", "Concordo totalmente"];
  return { rows, cols };
}

/**
 * Resposta da matriz: as escolhas ficam em `options_value` no formato
 * `linha:coluna`, que o relatorio reconstroi sem precisar de coluna nova.
 */
export const matrixValue = (row: string, col: string) => `${row}:${col}`;

export function matrixAnswerOf(optionsValue: string[] | null | undefined, row: string): string | null {
  const hit = (optionsValue ?? []).find((v) => v.startsWith(`${row}:`));
  return hit ? hit.slice(row.length + 1) : null;
}

export const isTrue = (v: unknown) => v === true || v === "true";
