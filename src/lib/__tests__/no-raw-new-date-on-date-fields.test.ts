/**
 * Lint test: proíbe `new Date(<expr de campo de data>)` em código de aplicação.
 *
 * Por que: campos `date` do Postgres (ex.: `due_date`, `start_date`, `end_date`)
 * vêm como "YYYY-MM-DD" e o JS faz parse UTC, causando shift de fuso (ex.:
 * mostra dia anterior no BRT). Use `parseLocalDate(...)` para parse e
 * `formatLocalDateBR(...)` para exibição — ambos em `@/lib/dates`.
 *
 * Esta verificação é deliberadamente um grep determinístico (sem AST) para
 * rodar rápido e falhar com mensagem clara apontando o arquivo, linha e
 * trecho exato. Whitelist: `src/lib/dates.ts` (define os helpers), arquivos
 * de teste, e tipos auto-gerados do Supabase.
 */
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const SRC = join(process.cwd(), "src");

// Detecta APENAS colunas tipo `date` do Postgres (string "YYYY-MM-DD" sem
// horário) — para essas, `new Date(...)` faz parse UTC e causa shift de fuso.
// Colunas `timestamptz` (created_at, updated_at, scheduled_at, completed_at,
// enrolled_at, etc.) já vêm com horário ISO completo e podem usar `new Date()`
// sem problema, então não são alvo desta regra.
const DATE_FIELD_PATTERN =
  /\b(?:due_date|start_date|end_date|dueDate|startDate|endDate|dueIso|startIso|endIso|due_iso|start_iso|end_iso)\b/;

// Linha tem `new Date(<algo>)` com argumento não-vazio
const NEW_DATE_WITH_ARG = /new\s+Date\s*\(\s*[^)]+\)/;

// Marcador opt-out explícito para os pouquíssimos casos legítimos
const ALLOW_MARKER = /\/\/\s*allow-new-date-on-date-field\b/;

const FILE_WHITELIST = new Set<string>([
  // Helpers definem os wrappers — precisam usar `new Date` internamente
  join("src", "lib", "dates.ts"),
  join("src", "lib", "surveyDates.ts"),
  // Tipos auto-gerados (não devem ser editados manualmente)
  join("src", "integrations", "supabase", "types.ts"),
]);

function isTestFile(rel: string): boolean {
  return /\.(test|spec)\.tsx?$/.test(rel) || rel.includes(`${sep}__tests__${sep}`);
}

function walk(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      // pula node_modules por segurança (não deve estar em src/, mas garante)
      if (entry === "node_modules") continue;
      walk(full, acc);
    } else if (/\.(ts|tsx)$/.test(entry)) {
      acc.push(full);
    }
  }
  return acc;
}

type Violation = { file: string; line: number; snippet: string };

function scan(): Violation[] {
  const files = walk(SRC);
  const violations: Violation[] = [];

  for (const abs of files) {
    const rel = relative(process.cwd(), abs);
    if (FILE_WHITELIST.has(rel)) continue;
    if (isTestFile(rel)) continue;

    const src = readFileSync(abs, "utf8");
    if (!src.includes("new Date")) continue;

    const lines = src.split("\n");
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!NEW_DATE_WITH_ARG.test(line)) continue;
      if (ALLOW_MARKER.test(line)) continue;
      if (!DATE_FIELD_PATTERN.test(line)) continue;

      violations.push({
        file: rel,
        line: i + 1,
        snippet: line.trim(),
      });
    }
  }

  return violations;
}

describe("lint: no raw `new Date(...)` on DB date fields", () => {
  it("uses parseLocalDate / formatLocalDateBR (from @/lib/dates) instead", () => {
    const violations = scan();

    if (violations.length > 0) {
      const message = [
        "",
        `❌ Encontrado(s) ${violations.length} uso(s) de \`new Date(<campo de data>)\` em código de aplicação.`,
        "",
        "Substitua por helpers de @/lib/dates:",
        "  • parseLocalDate(value)      → Date local sem shift de fuso",
        "  • formatLocalDateBR(value)   → string dd/mm/aaaa",
        "  • toLocalDateString(date)    → string YYYY-MM-DD para salvar",
        "",
        "Se o uso é intencional (ex.: timestamptz já com horário), adicione no final da linha:",
        "  // allow-new-date-on-date-field",
        "",
        "Ocorrências:",
        ...violations.map((v) => `  ${v.file}:${v.line}  →  ${v.snippet}`),
        "",
      ].join("\n");

      expect.fail(message);
    }

    expect(violations).toEqual([]);
  });
});
