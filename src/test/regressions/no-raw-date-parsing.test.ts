import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

/**
 * Regressão: proíbe parsing bruto de campos de data do banco fora dos
 * arquivos canônicos. Isso inclui:
 *   - `new Date(<expr>)`
 *   - `Date.parse(<expr>)`
 *   - `+new Date(<expr>)` / `Number(new Date(<expr>))`
 *
 * onde `<expr>` referencia uma coluna Postgres `date` (YYYY-MM-DD) ou uma
 * variável claramente derivada dela. Para essas colunas, o construtor `Date`
 * faz parse UTC e causa shift de fuso (ex.: "2099-06-22" vira 2099-06-21
 * 21:00 em UTC-3).
 *
 * Use os helpers canônicos de `src/lib/dates.ts`:
 *   - parseLocalDate(value)        → Date local sem shift
 *   - formatLocalDateBR(value)     → string dd/mm/aaaa
 *   - toLocalDateString(date)      → string YYYY-MM-DD para salvar
 *   - safeFormatDistanceToNow(v)   → relativo seguro p/ timestamptz
 *
 * Opt-out por linha (casos legítimos): adicione no fim da linha:
 *   // allow-raw-date-parsing
 *
 * Não cobre `created_at`/`updated_at`/`scheduled_at` etc. — esses são
 * `timestamptz` com offset embutido e seguros com `new Date()`.
 */

const SRC = join(process.cwd(), "src");

// Apenas colunas tipo `date` puro do schema + variantes camelCase/iso.
const DATE_FIELD_PATTERN =
  /\b(?:due_date|start_date|end_date|dueDate|startDate|endDate|due_iso|start_iso|end_iso|dueIso|startIso|endIso)\b/;

// Casos detectados de parsing bruto.
const RAW_PARSE_PATTERNS: { name: string; re: RegExp }[] = [
  { name: "new Date(...)", re: /new\s+Date\s*\(\s*[^)]+\)/ },
  { name: "Date.parse(...)", re: /Date\s*\.\s*parse\s*\(\s*[^)]+\)/ },
];

const ALLOW_MARKER = /\/\/\s*allow-raw-date-parsing\b/;

// Arquivos canônicos (podem usar `new Date` em campos de data porque
// IMPLEMENTAM os helpers ou os testam diretamente).
const CANONICAL_FILES = new Set<string>([
  join("src", "lib", "dates.ts"),
  join("src", "lib", "surveyDates.ts"),
  // Auto-gerado pelo Supabase — não editamos manualmente.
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
      if (entry === "node_modules") continue;
      walk(full, acc);
    } else if (/\.(ts|tsx)$/.test(entry)) {
      acc.push(full);
    }
  }
  return acc;
}

type Violation = { file: string; line: number; kind: string; snippet: string };

function scan(): Violation[] {
  const violations: Violation[] = [];

  for (const abs of walk(SRC)) {
    const rel = relative(process.cwd(), abs);
    if (CANONICAL_FILES.has(rel)) continue;
    if (isTestFile(rel)) continue;

    const src = readFileSync(abs, "utf8");
    if (!src.includes("Date")) continue;

    const lines = src.split("\n");
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (ALLOW_MARKER.test(line)) continue;
      if (!DATE_FIELD_PATTERN.test(line)) continue;

      for (const { name, re } of RAW_PARSE_PATTERNS) {
        if (re.test(line)) {
          violations.push({
            file: rel,
            line: i + 1,
            kind: name,
            snippet: line.trim(),
          });
          break;
        }
      }
    }
  }

  return violations;
}

describe("regressão: parsing bruto de campos de data", () => {
  it("não usa new Date / Date.parse em colunas `date` fora dos arquivos canônicos", () => {
    const violations = scan();

    if (violations.length > 0) {
      const lines = violations.map(
        (v) => `  • ${v.file}:${v.line}  [${v.kind}]  ${v.snippet}`,
      );
      const message = [
        "",
        `❌ ${violations.length} chamada(s) de parsing bruto em campos de data do banco fora de src/lib/dates.ts:`,
        "",
        ...lines,
        "",
        "Use os helpers canônicos de @/lib/dates:",
        "  - parseLocalDate(value)        → Date local (colunas `date` YYYY-MM-DD)",
        "  - formatLocalDateBR(value)     → string dd/mm/aaaa",
        "  - toLocalDateString(date)      → YYYY-MM-DD para salvar",
        "  - safeFormatDistanceToNow(v)   → relativo seguro p/ timestamptz",
        "",
        "Casos legítimos (raros): adicione `// allow-raw-date-parsing` no fim da linha.",
        "",
      ].join("\n");

      expect.fail(message);
    }

    expect(violations).toEqual([]);
  });
});
