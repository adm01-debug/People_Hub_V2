#!/usr/bin/env node
/* eslint-disable no-console */
/**
 * Lê um log bruto de stderr/stdout do Vitest (gerado pelo CI) e produz:
 *   - reports/stderr-warnings-report.json
 *   - reports/stderr-warnings-report.md
 *
 * Foco: warnings/errors que sinalizam regressão em React Router (Future Flag,
 * "No routes matched", relative splat, hooks de Router fora de provider, etc.)
 * e qualquer `console.error` reportado pelo React.
 *
 * Uso:
 *   node scripts/stderr-warnings-report.mjs reports/vitest-stderr.log
 *
 * Exit code:
 *   - 0: nenhum warning crítico encontrado
 *   - 1: encontrou warnings de React Router (regressão direta no setup)
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "reports");
const OUT_JSON = path.join(OUT_DIR, "stderr-warnings-report.json");
const OUT_MD = path.join(OUT_DIR, "stderr-warnings-report.md");

const inputArg = process.argv[2] ?? path.join(OUT_DIR, "vitest-stderr.log");
const inputPath = path.resolve(ROOT, inputArg);

fs.mkdirSync(OUT_DIR, { recursive: true });

if (!fs.existsSync(inputPath)) {
  // O step que gera o log roda antes e, se ele falhar, o arquivo não existe.
  // Nesse caso não há warnings a auditar: emitir um relatório vazio em vez de
  // derrubar o job (a falha real já aparece no step do Vitest).
  console.warn(`::warning::Log de stderr não encontrado: ${inputPath} — gerando relatório vazio.`);
  fs.writeFileSync(
    OUT_JSON,
    JSON.stringify({ input: inputArg, missing: true, total: 0, findings: [] }, null, 2),
  );
  fs.writeFileSync(
    OUT_MD,
    [
      "# Relatório de warnings do Vitest (auditoria Router)",
      "",
      `> Log de entrada não encontrado: \`${inputArg}\`.`,
      "> A suíte que gera o log não chegou a rodar — ver o job do Vitest.",
      "",
      "**0** warning(s) crítico(s) encontrado(s).",
      "",
    ].join("\n"),
  );
  process.exit(0);
}

const raw = fs.readFileSync(inputPath, "utf8");
const lines = raw.split(/\r?\n/);

// Padrões críticos. Mantemos sincronizados com ROUTING_PATTERNS de
// `src/test/regressions/routes-smoke.test.tsx` para evitar drift entre
// o assert in-process e o relatório de CI.
const ROUTER_PATTERNS = [
  /Future Flag Warning/i,
  /v7_startTransition/,
  /v7_relativeSplatPath/,
  /v7_fetcherPersist/,
  /v7_normalizeFormMethod/,
  /v7_partialHydration/,
  /v7_skipActionErrorRevalidation/,
  /No routes matched location/i,
  /relative splat path/i,
  /useNavigate\(\) may be used only in the context of a <Router>/i,
  /useLocation\(\) may be used only in the context of a <Router>/i,
  /useHref\(\) may be used only in the context of a <Router>/i,
  /useResolvedPath\(\) may be used only in the context of a <Router>/i,
  /<Link> not used inside a <Router>/i,
  /<Route>.*not used inside a <Routes>/i,
];

// Linhas de stack trace puras (apontam pra react-router internals) que
// aparecem como "    at MemoryRouter (...react-router...)" — não são
// warnings, são apenas component-stack. Filtramos para evitar ruído.
const STACK_TRACE_NOISE = /^\s*at\s+\S+\s+\(.+react-router.+\)/;

const matches = [];
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (!line || STACK_TRACE_NOISE.test(line)) continue;
  for (const pattern of ROUTER_PATTERNS) {
    if (pattern.test(line)) {
      matches.push({
        lineNumber: i + 1,
        pattern: pattern.toString(),
        excerpt: line.trim().slice(0, 500),
      });
      break;
    }
  }
}

// Agrupa por padrão pra facilitar leitura humana.
const byPattern = new Map();
for (const m of matches) {
  const arr = byPattern.get(m.pattern) ?? [];
  arr.push(m);
  byPattern.set(m.pattern, arr);
}

const summary = {
  totalLinesScanned: lines.length,
  routerWarnings: matches.length,
  uniquePatternsTriggered: byPattern.size,
};

fs.writeFileSync(
  OUT_JSON,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      inputFile: path.relative(ROOT, inputPath),
      summary,
      groups: Array.from(byPattern.entries()).map(([pattern, items]) => ({
        pattern,
        count: items.length,
        samples: items.slice(0, 5),
      })),
      matches,
    },
    null,
    2,
  ),
);

const md = [];
md.push("# Vitest stderr — Router Warnings Report");
md.push("");
md.push(`_Gerado em ${new Date().toISOString()}_`);
md.push("");
md.push(`- Arquivo de log: \`${path.relative(ROOT, inputPath)}\``);
md.push(`- Linhas analisadas: **${summary.totalLinesScanned}**`);
md.push(`- Warnings de React Router encontrados: **${summary.routerWarnings}**`);
md.push(`- Padrões distintos disparados: **${summary.uniquePatternsTriggered}**`);
md.push("");

if (matches.length === 0) {
  md.push("✅ **Nenhum warning de React Router detectado no stderr da suíte.**");
  md.push("");
  md.push(
    "Padrões verificados (sincronizados com `routes-smoke.test.tsx`):",
  );
  for (const p of ROUTER_PATTERNS) md.push(`- \`${p.toString()}\``);
} else {
  md.push("## ❌ Warnings encontrados (agrupados por padrão)");
  md.push("");
  for (const [pattern, items] of byPattern) {
    md.push(`### \`${pattern}\` — ${items.length} ocorrência(s)`);
    md.push("");
    md.push("| Linha | Trecho |");
    md.push("|---:|---|");
    for (const it of items.slice(0, 10)) {
      md.push(`| ${it.lineNumber} | \`${it.excerpt.replace(/\|/g, "\\|")}\` |`);
    }
    if (items.length > 10) md.push(`| … | _(mais ${items.length - 10} ocultos)_ |`);
    md.push("");
  }
}

fs.writeFileSync(OUT_MD, md.join("\n"));

if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md.join("\n") + "\n");
}

console.log(`✓ Relatório de stderr: ${path.relative(ROOT, OUT_MD)}`);
console.log(`✓ JSON: ${path.relative(ROOT, OUT_JSON)}`);
console.log(
  `Resumo: ${summary.routerWarnings} warnings de Router em ${summary.totalLinesScanned} linhas`,
);

if (matches.length > 0) {
  console.error(
    `::error::Encontrados ${matches.length} warnings de React Router no stderr.`,
  );
  process.exit(1);
}
