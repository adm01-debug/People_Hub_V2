// Testes do gate de mensagem de commit: node --test scripts/ci/*.unit.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { validarMensagem, cabecalhoDaMensagem, TIPOS, SUBJECT_MIN_LENGTH } from "./commit-msg-lint.mjs";

test("aceita cabecalho no padrao, com e sem escopo", () => {
  assert.equal(validarMensagem("feat: adiciona painel de clima").ok, true);
  assert.equal(validarMensagem("fix(ponto): corrige fuso do banco de horas").ok, true);
  assert.equal(validarMensagem("refactor!: remove rota antiga de metas").ok, true);
});

test("recusa tipo fora da lista", () => {
  const r = validarMensagem("infra: sobe workflow de deploy");
  assert.equal(r.ok, false);
  assert.match(r.problemas.join(" "), /tipo "infra" nao aceito/);
});

test("recusa cabecalho sem o padrao tipo: assunto", () => {
  const r = validarMensagem("ajustes gerais no projeto");
  assert.equal(r.ok, false);
  assert.match(r.problemas[0], /fora do padrao/);
});

test("recusa escopo maiusculo", () => {
  const r = validarMensagem("fix(Ponto): corrige fuso do banco de horas");
  assert.equal(r.ok, false);
  assert.match(r.problemas.join(" "), /minusculo/);
});

test(`recusa assunto com menos de ${SUBJECT_MIN_LENGTH} caracteres`, () => {
  const r = validarMensagem("fix: ajuste");
  assert.equal(r.ok, false);
  assert.match(r.problemas.join(" "), /o minimo e 10/);
});

test("recusa ponto final no assunto", () => {
  const r = validarMensagem("docs: documenta o fluxo de agentes.");
  assert.equal(r.ok, false);
  assert.match(r.problemas.join(" "), /ponto final/);
});

test("deixa passar mensagens geradas pelo git", () => {
  for (const m of ["Merge pull request #22 from x/y", "Revert \"feat: x\"", "fixup! feat: x", "squash! feat: x"]) {
    assert.equal(validarMensagem(m).ok, true, m);
  }
});

test("ignora comentarios e linhas vazias ao achar o cabecalho", () => {
  assert.equal(cabecalhoDaMensagem("\n# comentario do git\nfeat: adiciona coisa nova\n"), "feat: adiciona coisa nova");
  assert.equal(cabecalhoDaMensagem("# so comentario\n"), "");
  assert.equal(validarMensagem("# so comentario\n").ok, true);
});

test("a lista de tipos e a do AGENTS.md e nao inclui infra", () => {
  assert.deepEqual(TIPOS, ["feat", "fix", "docs", "style", "refactor", "perf", "test", "build", "ci", "chore", "security", "revert"]);
  assert.equal(TIPOS.includes("infra"), false);
});
