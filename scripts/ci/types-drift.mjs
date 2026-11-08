#!/usr/bin/env node
/**
 * Guarda de drift entre o schema das migrations e `src/integrations/supabase/types.ts`.
 *
 * Por que existe: `types.ts` e gerado pelo Lovable, nao por este repo. Quando um DDL entra pelo
 * painel do Supabase ou pelo editor do Lovable e o arquivo nao e regerado (ou o contrario), o front
 * passa a compilar contra um schema que nao existe mais — e o erro so aparece em producao.
 *
 * O que compara (conjuntos de nomes, nao colunas):
 *   - tabelas e views declaradas nas migrations x `Database.public.{Tables,Views}`
 *   - enums declarados nas migrations x `Database.public.Enums`
 * O schema das migrations vem do `context.json` do produtor `scripts/regras_negocio/generate.py`
 * (reconstrucao estatica dos .sql), para nao duplicar parsing de SQL aqui.
 *
 * O reconstrutor das migrations nao separa view de tabela: as duas entram em `schema.tables`.
 * Por isso a comparacao e feita contra a uniao de Tables + Views do `types.ts`.
 *
 * Uso:
 *   node scripts/ci/types-drift.mjs --context <context.json> [--types src/integrations/supabase/types.ts]
 * Exit 0 = sem drift; exit 1 = drift (lista a diferenca); exit 2 = entrada invalida.
 */
import { readFileSync } from 'node:fs';

/** Nomes de um bloco `nome: {` de `Database.public` (Tables/Views/Enums). */
export function extrairBloco(texto, nome) {
  const abertura = new RegExp(`^ {4}${nome}: \\{$`, 'm');
  const inicio = texto.search(abertura);
  if (inicio < 0) return '';
  const fim = texto.indexOf('\n    }', inicio);
  return fim < 0 ? texto.slice(inicio) : texto.slice(inicio, fim);
}

/** Conjuntos de tabelas, views e enums declarados no types.ts. */
export function lerTypes(texto) {
  const nomes = (bloco) => new Set([...bloco.matchAll(/^ {6}(\w+):/gm)].map((m) => m[1]));
  return {
    tables: nomes(extrairBloco(texto, 'Tables')),
    views: nomes(extrairBloco(texto, 'Views')),
    enums: nomes(extrairBloco(texto, 'Enums')),
  };
}

/** Conjuntos de relacoes e enums reconstruidos das migrations (context.json do produtor regras). */
export function lerContexto(contexto) {
  const schema = contexto?.schema;
  if (!schema || typeof schema !== 'object') {
    throw new Error('context.json sem a chave `schema` — rode scripts/regras_negocio/generate.py antes');
  }
  return {
    relacoes: new Set(Object.keys(schema.tables ?? {})),
    enums: new Set(Object.keys(schema.enums ?? {})),
  };
}

const semOrdem = (a, b) => [...a].filter((x) => !b.has(x)).sort();

/** Compara os dois lados e devolve as diferencas por categoria. */
export function comparar(migrations, types) {
  const relacoesTypes = new Set([...types.tables, ...types.views]);
  return {
    relacoes_sem_tipo: semOrdem(migrations.relacoes, relacoesTypes),
    tipos_sem_migration: semOrdem(relacoesTypes, migrations.relacoes),
    enums_sem_tipo: semOrdem(migrations.enums, types.enums),
    enums_sem_migration: semOrdem(types.enums, migrations.enums),
  };
}

const ROTULOS = {
  relacoes_sem_tipo: 'tabela/view nas migrations e ausente no types.ts (regerar os tipos)',
  tipos_sem_migration: 'tabela/view no types.ts e ausente nas migrations (DDL fora do repo ou tipo velho)',
  enums_sem_tipo: 'enum nas migrations e ausente no types.ts',
  enums_sem_migration: 'enum no types.ts e ausente nas migrations',
};

export function relatorio(diff) {
  const linhas = [];
  for (const [chave, itens] of Object.entries(diff)) {
    if (itens.length > 0) linhas.push(`${ROTULOS[chave]}: ${itens.join(', ')}`);
  }
  return linhas;
}

function arg(nome, padrao) {
  const i = process.argv.indexOf(nome);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : padrao;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const caminhoContexto = arg('--context');
  const caminhoTypes = arg('--types', 'src/integrations/supabase/types.ts');
  if (!caminhoContexto) {
    console.error('::error::uso: node scripts/ci/types-drift.mjs --context <context.json> [--types <types.ts>]');
    process.exit(2);
  }
  let migrations;
  let types;
  try {
    migrations = lerContexto(JSON.parse(readFileSync(caminhoContexto, 'utf8')));
    types = lerTypes(readFileSync(caminhoTypes, 'utf8'));
  } catch (erro) {
    console.error(`::error::entrada invalida: ${erro.message}`);
    process.exit(2);
  }
  if (types.tables.size === 0) {
    console.error(`::error::${caminhoTypes}: nenhuma tabela em Database.public.Tables — arquivo inesperado`);
    process.exit(2);
  }
  const linhas = relatorio(comparar(migrations, types));
  if (linhas.length === 0) {
    const total = migrations.relacoes.size;
    console.log(
      `types.ts em dia com as migrations: ${total} relacoes e ${migrations.enums.size} enums conferem ` +
        `(${types.tables.size} tabelas + ${types.views.size} views no arquivo).`,
    );
    process.exit(0);
  }
  for (const linha of linhas) console.error(`::error::${linha}`);
  console.error('Regere os tipos (Lovable ou `supabase gen types typescript`) e comite o resultado.');
  process.exit(1);
}
