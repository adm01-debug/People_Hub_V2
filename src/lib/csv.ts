/**
 * Utilitários genéricos de geração e download de CSV.
 *
 * Motivação: vários módulos (ponto, notificações, analytics) reimplementavam
 * escape e download. Centralizar evita divergência de separador/encoding e
 * garante que o Excel PT-BR abra os arquivos corretamente (BOM + `;`).
 */

/** Escapa um valor para uma célula CSV, protegendo aspas, quebras e separadores. */
export function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  if (/[",;\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export interface CsvColumn<T> {
  /** Título exibido no cabeçalho da coluna. */
  header: string;
  /** Extrator do valor da célula a partir da linha. */
  value: (row: T) => unknown;
}

export interface BuildCsvOptions {
  /** Separador de colunas. Padrão `;` (compatível com Excel PT-BR). */
  separator?: string;
}

/** Monta o conteúdo textual de um CSV a partir de linhas tipadas. */
export function buildCsv<T>(
  rows: readonly T[],
  columns: readonly CsvColumn<T>[],
  options: BuildCsvOptions = {},
): string {
  const separator = options.separator ?? ";";
  const head = columns.map((c) => csvEscape(c.header)).join(separator);
  const body = rows.map((row) =>
    columns.map((c) => csvEscape(c.value(row))).join(separator),
  );
  return [head, ...body].join("\n");
}

/**
 * Concatena várias tabelas em um único arquivo, separadas por um título.
 * Útil para relatórios consolidados (ex.: People Analytics).
 */
export function buildCsvSections(
  sections: readonly { title: string; content: string }[],
): string {
  return sections
    .filter((s) => s.content.trim().length > 0)
    .map((s) => `${csvEscape(s.title)}\n${s.content}`)
    .join("\n\n");
}

/** Dispara o download de um conteúdo CSV no navegador (no-op fora do browser). */
export function downloadCsv(filename: string, content: string): void {
  if (typeof document === "undefined") return;
  // BOM garante acentuação correta ao abrir no Excel.
  const blob = new Blob([`\uFEFF${content}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
