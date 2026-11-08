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

/**
 * Recorta `Database.public` do types.ts. Sem este recorte, um bloco de outro schema
 * (`graphql_public:`, `storage:`, que `gen types --schema a,public` emite) ou o
 * `export const Constants` do fim do arquivo seriam lidos como se fossem o schema public.
 */
export function extrairPublic(texto) {
  const db = texto.indexOf('export type Database = {');
  const base = db < 0 ? texto : texto.slice(db);
  const inicio = base.search(/^ {2}public: \{$/m);
  if (inicio < 0) return '';
  const fim = base.indexOf('\n  }', inicio);
  return fim < 0 ? base.slice(inicio) : base.slice(inicio, fim);
}

/** Nomes de um bloco `nome: {` dentro de `Database.public` (Tables/Views/Enums). */
export function extrairBloco(texto, nome) {
  const pub = extrairPublic(texto);
  const abertura = new RegExp(`^ {4}${nome}: \\{$`, 'm');
  const inicio = pub.search(abertura);
  if (inicio < 0) return '';
  const fim = pub.indexOf('\n    }', inicio);
  return fim < 0 ? pub.slice(inicio) : pub.slice(inicio, fim);
}

/** Tabelas, views, enums (com valores) e funcoes declarados no types.ts. */
export function lerTypes(texto) {
  // `"nome-com-hifen"` e nome acentuado sao identificadores validos no Postgres e aparecem
  // entre aspas no types.ts; \w sozinho os perderia em silencio.
  const nomes = (bloco) => new Set([...bloco.matchAll(/^ {6}"?([\p{L}\p{N}_$-]+)"?:/gmu)].map((m) => m[1]));
  const blocoEnums = extrairBloco(texto, 'Enums');
  const valores = new Map();
  for (const m of blocoEnums.matchAll(/^ {6}"?([\p{L}\p{N}_$-]+)"?:\s*((?:\s*\|?\s*"[^"]+")+)/gmu)) {
    valores.set(m[1], [...m[2].matchAll(/"([^"]+)"/g)].map((v) => v[1]));
  }
  return {
    tables: nomes(extrairBloco(texto, 'Tables')),
    views: nomes(extrairBloco(texto, 'Views')),
    enums: nomes(blocoEnums),
    valoresEnum: valores,
    functions: nomes(extrairBloco(texto, 'Functions')),
  };
}

/**
 * Conjuntos de relacoes e enums reconstruidos SO das migrations.
 *
 * `generate.py` usa o proprio `types.ts` como fonte secundaria de schema (ele semeia
 * `schema.tables` com `origin: "types.ts"` e completa `schema.enums` sem marcador de origem).
 * Um `context.json` gerado assim compara o types.ts consigo mesmo: tabela, view ou enum que
 * existe no tipo e nao existe em migration nenhuma passaria batido — exatamente o caso "DDL
 * entrou pelo painel do Supabase". Por isso aqui e fail-closed: `schema.types_file` preenchido
 * prova que o arquivo foi lido e o contexto e recusado.
 */
export function lerContexto(contexto) {
  const schema = contexto?.schema;
  if (!schema || typeof schema !== 'object') {
    throw new Error('context.json sem a chave `schema` — rode scripts/regras_negocio/generate.py antes');
  }
  if (schema.types_file) {
    throw new Error(
      `context.json contaminado: generate.py leu ${schema.types_file} como fonte de schema. ` +
        'Gere o contexto num worktree sem esse arquivo (ver .github/workflows/types-sync.yml).',
    );
  }
  const tabelas = Object.entries(schema.tables ?? {})
    .filter(([, t]) => (t?.origin ?? 'migration') !== 'types.ts')
    .map(([nome]) => nome);
  // `CREATE VIEW` das migrations vive em `schema.views`, nao em `schema.tables`; o types.ts
  // mistura os dois em Tables+Views, entao a comparacao e contra a uniao.
  const enums = schema.enums ?? {};
  return {
    relacoes: new Set([...tabelas, ...Object.keys(schema.views ?? {})]),
    enums: new Set(Object.keys(enums)),
    valoresEnum: new Map(Object.entries(enums).map(([k, v]) => [k, Array.isArray(v) ? v : []])),
    functions: new Set(Object.keys(schema.functions ?? {})),
  };
}

const semOrdem = (a, b) => [...a].filter((x) => !b.has(x)).sort();

/** Compara os dois lados e devolve as diferencas por categoria. */
export function comparar(migrations, types) {
  const relacoesTypes = new Set([...types.tables, ...types.views]);
  // Valor de enum muda RLS e `switch` do front sem mudar nome nenhum: comparar so os nomes
  // deixaria passar um `ALTER TYPE ... ADD VALUE` aplicado no banco e nao refletido no tipo.
  const valores = [];
  for (const nome of migrations.enums) {
    if (!types.enums.has(nome)) continue;
    const a = [...(migrations.valoresEnum?.get(nome) ?? [])].sort();
    const b = [...(types.valoresEnum?.get(nome) ?? [])].sort();
    if (JSON.stringify(a) !== JSON.stringify(b)) valores.push(`${nome} (migrations: ${a.join('|')} / types.ts: ${b.join('|')})`);
  }
  // Só a direção types.ts -> migrations: funcao de trigger existe nas migrations e NUNCA aparece
  // no types.ts (o `gen types` só expõe o que é chamável por RPC), o que daria falso positivo.
  const fnSemMigration = semOrdem(types.functions ?? new Set(), migrations.functions ?? new Set());
  return {
    relacoes_sem_tipo: semOrdem(migrations.relacoes, relacoesTypes),
    tipos_sem_migration: semOrdem(relacoesTypes, migrations.relacoes),
    enums_sem_tipo: semOrdem(migrations.enums, types.enums),
    enums_sem_migration: semOrdem(types.enums, migrations.enums),
    enums_com_valores_diferentes: valores,
    funcoes_sem_migration: fnSemMigration,
  };
}

const ROTULOS = {
  relacoes_sem_tipo: 'tabela/view nas migrations e ausente no types.ts (regerar os tipos)',
  tipos_sem_migration: 'tabela/view no types.ts e ausente nas migrations (DDL fora do repo ou tipo velho)',
  enums_sem_tipo: 'enum nas migrations e ausente no types.ts',
  enums_sem_migration: 'enum no types.ts e ausente nas migrations',
  enums_com_valores_diferentes: 'enum com valores diferentes entre migrations e types.ts',
  funcoes_sem_migration: 'funcao (RPC) no types.ts e ausente nas migrations',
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
      `types.ts em dia com as migrations: ${total} relacoes, ${migrations.enums.size} enums (nomes e valores) ` +
        `e ${types.functions.size} funcoes RPC conferem (${types.tables.size} tabelas + ${types.views.size} views no arquivo).`,
    );
    process.exit(0);
  }
  for (const linha of linhas) console.error(`::error::${linha}`);
  console.error('Regere os tipos (Lovable ou `supabase gen types typescript`) e comite o resultado.');
  process.exit(1);
}
