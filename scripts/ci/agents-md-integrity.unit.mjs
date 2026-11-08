// Testes do guard de integridade das instrucoes de agente: node --test scripts/ci/*.unit.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const RAIZ = resolve(import.meta.dirname, "../..");
const GUARD = join(RAIZ, "scripts/ci/check-claude-md-integrity.mjs");

const SECOES = [
  "## Postura",
  "## Bugs e funcionalidades",
  "## Comunicação",
  "## Fluxo Git",
  "## Banco",
  "## Serviços",
  "## Stack e comandos",
  "## Grafo de código",
];

function rodar(cwd) {
  try {
    const stdout = execFileSync(process.execPath, [GUARD], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { code: 0, saida: stdout };
  } catch (erro) {
    return { code: erro.status ?? 1, saida: `${erro.stdout ?? ""}${erro.stderr ?? ""}` };
  }
}

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), "agents-md-guard-"));
  mkdirSync(join(dir, "docs/agentes"), { recursive: true });
  cpSync(join(RAIZ, "AGENTS.md"), join(dir, "AGENTS.md"));
  cpSync(join(RAIZ, "CLAUDE.md"), join(dir, "CLAUDE.md"));
  cpSync(join(RAIZ, "docs/agentes"), join(dir, "docs/agentes"), { recursive: true });
  return dir;
}

test("o AGENTS.md do repo tem as 8 secoes obrigatorias", () => {
  const conteudo = readFileSync(join(RAIZ, "AGENTS.md"), "utf8");
  for (const secao of SECOES) assert.ok(conteudo.includes(secao), `secao ausente: ${secao}`);
});

test("CLAUDE.md e so o ponteiro para AGENTS.md", () => {
  assert.equal(readFileSync(join(RAIZ, "CLAUDE.md"), "utf8").trim(), "@AGENTS.md");
});

test("passa no repo atual (sem base git, compara so as secoes)", () => {
  const dir = sandbox();
  const r = rodar(dir);
  assert.equal(r.code, 0, r.saida);
  assert.match(r.saida, /AGENTS\.md OK: 8 secoes presentes/);
});

test("falha quando uma secao obrigatoria desaparece", () => {
  const dir = sandbox();
  const conteudo = readFileSync(join(dir, "AGENTS.md"), "utf8").replace("## Banco", "## Banco de dados zzz").replace("## Grafo de código", "## Grafo");
  writeFileSync(join(dir, "AGENTS.md"), conteudo);
  const r = rodar(dir);
  assert.equal(r.code, 1);
  assert.match(r.saida, /secao obrigatoria ausente/);
});

test("falha quando o AGENTS.md foi apagado", () => {
  const dir = mkdtempSync(join(tmpdir(), "agents-md-guard-vazio-"));
  const r = rodar(dir);
  assert.equal(r.code, 1);
  assert.match(r.saida, /AGENTS\.md nao encontrado/);
});

test("recusa AGENTS.md com o bloco de pointer injetado pelo generate.py", () => {
  const dir = sandbox();
  const alvo = join(dir, "AGENTS.md");
  writeFileSync(
    alvo,
    `${readFileSync(alvo, "utf8")}\n<!-- ai-context-sync:start -->\nveja /tmp/x/00-INDEX.md\n<!-- ai-context-sync:end -->\n`,
  );
  const r = rodar(dir);
  assert.equal(r.code, 1, r.saida);
  assert.match(r.saida, /ai-context-sync:start.*injetado pelo generate\.py/);
});

test("recusa CLAUDE.md com o bloco de pointer injetado pelo generate.py", () => {
  const dir = sandbox();
  const alvo = join(dir, "CLAUDE.md");
  writeFileSync(alvo, `@AGENTS.md\n\n<!-- ai-context-sync:start -->\nveja /tmp/x\n<!-- ai-context-sync:end -->\n`);
  const r = rodar(dir);
  assert.equal(r.code, 1, r.saida);
  assert.match(r.saida, /CLAUDE\.md tem o bloco/);
});
