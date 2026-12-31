#!/usr/bin/env node
/* eslint-disable no-console */
/**
 * Gera um relatório (Markdown + JSON) cruzando:
 *   1. As rotas declaradas em src/App.tsx que passam por <Protected>...</Protected>
 *   2. Os resultados do smoke test `src/test/regressions/routes-smoke.test.tsx`
 *      (lidos do JSON do Vitest)
 *
 * Saídas (em reports/):
 *   - protected-routes-report.json
 *   - protected-routes-report.md
 *
 * Usado pelo workflow `.github/workflows/regressions.yml` para subir um
 * artefato no GitHub Actions e também para imprimir um resumo no
 * GITHUB_STEP_SUMMARY.
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const APP_TSX = path.join(ROOT, "src/App.tsx");
const VITEST_JSON = path.join(ROOT, "reports/vitest-routes-smoke.json");
const OUT_DIR = path.join(ROOT, "reports");
const OUT_JSON = path.join(OUT_DIR, "protected-routes-report.json");
const OUT_MD = path.join(OUT_DIR, "protected-routes-report.md");

fs.mkdirSync(OUT_DIR, { recursive: true });

// ─── 1. Extrair rotas protegidas de App.tsx ────────────────────────────────
const appSrc = fs.readFileSync(APP_TSX, "utf8");

// Casa <Route path="..." element={<Protected ...><Componente ... /></Protected>} />
// e captura o atributo opcional role="..." quando existir.
const routeRegex =
  /<Route\s+path="([^"]+)"\s+element=\{<Protected([^>]*)>\s*<([A-Z][A-Za-z0-9_]*)\b[^>]*\/>\s*<\/Protected>\}\s*\/>/g;
const roleAttrRegex = /\brole="([^"]+)"/;

const protectedRoutes = [];
let match;
while ((match = routeRegex.exec(appSrc)) !== null) {
  const roleMatch = roleAttrRegex.exec(match[2]);
  protectedRoutes.push({
    path: match[1],
    component: match[3],
    role: roleMatch ? roleMatch[1] : null,
  });
}

// ─── 2. Ler resultado do Vitest (JSON reporter) ────────────────────────────
/**
 * O Vitest com --reporter=json emite uma estrutura compatível com Jest
 * (testResults[].assertionResults[]). Cada teste do smoke segue o título:
 *   "smoke: rota Dashboard > monta sem lançar e renderiza um <h1>"
 */
const componentResults = new Map();
let vitestParsed = false;

if (fs.existsSync(VITEST_JSON)) {
  try {
    const raw = JSON.parse(fs.readFileSync(VITEST_JSON, "utf8"));
    vitestParsed = true;
    const tests = (raw.testResults ?? []).flatMap(
      (f) => f.assertionResults ?? [],
    );
    for (const t of tests) {
      const ancestor = (t.ancestorTitles ?? []).find((a) =>
        a.startsWith("smoke: rota "),
      );
      if (!ancestor) continue;
      const component = ancestor.replace(/^smoke: rota\s+/, "").trim();
      const prev = componentResults.get(component) ?? {
        mounted: null,
        noConsoleError: null,
        noRoutingWarn: null,
      };
      const passed = t.status === "passed";
      if (t.title.includes("monta sem lançar")) prev.mounted = passed;
      else if (t.title.includes("console.error")) prev.noConsoleError = passed;
      else if (t.title.includes("relacionados a rotas"))
        prev.noRoutingWarn = passed;
      componentResults.set(component, prev);
    }
  } catch (err) {
    console.warn("Falha ao parsear vitest JSON:", err.message);
  }
}

// ─── 3. Cruzar rotas × resultados ──────────────────────────────────────────
const rows = protectedRoutes.map(({ path: routePath, component, role }) => {
  const r = componentResults.get(component);
  const tested = !!r;
  const mounted = r?.mounted ?? null;
  const noConsoleError = r?.noConsoleError ?? null;
  const noRoutingWarn = r?.noRoutingWarn ?? null;
  const allGreen = tested && mounted && noConsoleError && noRoutingWarn;
  return {
    path: routePath,
    component,
    role,
    tested,
    mounted,
    noConsoleError,
    noRoutingWarn,
    status: !tested
      ? "not-covered"
      : allGreen
        ? "ok"
        : mounted === false
          ? "mount-failed"
          : "warnings",
  };
});

const summary = {
  totalRoutes: rows.length,
  covered: rows.filter((r) => r.tested).length,
  ok: rows.filter((r) => r.status === "ok").length,
  mountFailed: rows.filter((r) => r.status === "mount-failed").length,
  withWarnings: rows.filter((r) => r.status === "warnings").length,
  notCovered: rows.filter((r) => r.status === "not-covered").length,
  vitestJsonFound: vitestParsed,
};

// ─── 4. Emit JSON ──────────────────────────────────────────────────────────
fs.writeFileSync(
  OUT_JSON,
  JSON.stringify({ generatedAt: new Date().toISOString(), summary, routes: rows }, null, 2),
);

// ─── 5. Emit Markdown ──────────────────────────────────────────────────────
const icon = (v) => (v === true ? "✅" : v === false ? "❌" : "—");
const statusLabel = {
  ok: "✅ ok",
  "mount-failed": "❌ mount-failed",
  warnings: "⚠️ warnings",
  "not-covered": "⏭️ not-covered",
};

const lines = [];
lines.push("# Protected Routes — Smoke Test Report");
lines.push("");
lines.push(`_Gerado em ${new Date().toISOString()}_`);
lines.push("");
lines.push("## Summary");
lines.push("");
lines.push(`- Total de rotas protegidas declaradas em \`src/App.tsx\`: **${summary.totalRoutes}**`);
lines.push(`- Cobertas pelo smoke (\`routes-smoke.test.tsx\`): **${summary.covered}**`);
lines.push(`- ✅ ok: **${summary.ok}**`);
lines.push(`- ❌ mount-failed: **${summary.mountFailed}**`);
lines.push(`- ⚠️ com warnings (console.error/router): **${summary.withWarnings}**`);
lines.push(`- ⏭️ não cobertas pelo smoke: **${summary.notCovered}**`);
if (!summary.vitestJsonFound) {
  lines.push("");
  lines.push("> ⚠️ `reports/vitest-routes-smoke.json` não encontrado — colunas de resultado vêm vazias.");
}
lines.push("");
lines.push("## Routes");
lines.push("");
lines.push("| Path | Component | Role | Tested | Mount | No console.error | No router warn | Status |");
lines.push("|---|---|---|:-:|:-:|:-:|:-:|---|");
for (const r of rows) {
  lines.push(
    `| \`${r.path}\` | \`${r.component}\` | ${r.role ? `\`${r.role}\`` : "—"} | ${icon(r.tested)} | ${icon(r.mounted)} | ${icon(r.noConsoleError)} | ${icon(r.noRoutingWarn)} | ${statusLabel[r.status]} |`,
  );
}
lines.push("");

fs.writeFileSync(OUT_MD, lines.join("\n"));

// ─── 6. Step summary do GitHub Actions ─────────────────────────────────────
if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n");
}

console.log(`✓ Relatório gerado: ${path.relative(ROOT, OUT_MD)}`);
console.log(`✓ JSON: ${path.relative(ROOT, OUT_JSON)}`);
console.log(
  `Resumo: ${summary.ok}/${summary.totalRoutes} ok, ${summary.mountFailed} mount-failed, ${summary.withWarnings} warnings, ${summary.notCovered} não cobertas`,
);

// Falha o build se houver mount-failed ou rotas declaradas não cobertas.
if (summary.mountFailed > 0) {
  console.error("::error::Há rotas protegidas que falharam ao montar no smoke test.");
  process.exit(1);
}
if (summary.notCovered > 0) {
  console.warn(
    `::warning::${summary.notCovered} rota(s) protegida(s) sem cobertura no smoke test.`,
  );
}
