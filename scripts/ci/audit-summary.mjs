import fs from "node:fs";

const file = process.argv[2];
let report = {};
try {
  report = JSON.parse(fs.readFileSync(file, "utf8"));
} catch {
  report = {};
}

const sev = report.metadata?.vulnerabilities ?? {};
const keys = ["info", "low", "moderate", "high", "critical"];
const total = keys.reduce((n, k) => n + (sev[k] ?? 0), 0);

const lines = [
  "## Audit semanal de dependencias (producao)",
  "",
  "Comando: `npm audit --omit=dev --audit-level=high` (modo informativo, nao bloqueia).",
  "",
  "| Severidade | Total |",
  "|---|---|",
  `| Critica | ${sev.critical ?? 0} |`,
  `| Alta | ${sev.high ?? 0} |`,
  `| Moderada | ${sev.moderate ?? 0} |`,
  `| Baixa | ${sev.low ?? 0} |`,
  `| Info | ${sev.info ?? 0} |`,
  `| **Total** | **${total}** |`,
  "",
];

const vulns = Object.entries(report.vulnerabilities ?? {});
if (vulns.length) {
  lines.push("| Pacote | Severidade | Via |", "|---|---|---|");
  for (const [name, v] of vulns) {
    const via = Array.isArray(v?.via)
      ? v.via.map((x) => (typeof x === "string" ? x : x?.title ?? "")).join("; ")
      : String(v?.via ?? "");
    lines.push(`| ${name} | ${v?.severity ?? ""} | ${via.replace(/\|/g, "/")} |`);
  }
  lines.push("");
}

const status = process.env.AUDIT_STATUS ?? "desconhecido";
lines.push(`Codigo de saida do npm audit: ${status}.`);
const out = lines.join("\n") + "\n";
if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, out);
}
console.log(out);

if (process.env.AUDIT_BLOQUEANTE === "true" && status !== "0") {
  process.exit(1);
}
