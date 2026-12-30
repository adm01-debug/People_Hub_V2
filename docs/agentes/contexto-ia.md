# Contexto para agentes de IA — estado real do repositório

Automação que mantém, sozinha, um retrato do que o sistema **é hoje**, para o agente ler antes de
planejar em vez de reler o repo inteiro a cada sessão. Workflow: `.github/workflows/contexto.yml`.

## Onde está e como ler (sem trocar de branch)

Tudo é publicado na branch gerada **`contexto`** — nunca na `main`. A `main` deste repo é escrita pelo
editor do Lovable e cada push nela é deploy de produção no Vercel; contexto gerado não entra lá.

```sh
git fetch origin contexto
git show origin/contexto:docs/contexto/00-INDEX.md                      # comece aqui
git show origin/contexto:docs/contexto/codigo/INDEX.md                  # rotas, hooks, módulos, edges
git show origin/contexto:docs/contexto/supabase/README.md               # banco oficial ao vivo
git show origin/contexto:docs/contexto/supabase/tables/public/<tabela>.md
git show origin/contexto:docs/contexto/supabase/lints.md                # antes de mexer em RLS/índice
git show origin/contexto:docs/contexto/regras/07-REGRAS-DE-NEGOCIO.md   # o que pode / não pode
```

Sem clone: `https://raw.githubusercontent.com/adm01-debug/People_Hub_V2/contexto/docs/contexto/00-INDEX.md`
(repo privado — precisa de token). Pelo MCP do GitHub: `github_get_file` com `ref=contexto`.

Não abra PR da branch `contexto` e não edite nada nela: o próximo run sobrescreve.

## Cada fato tem um dono

| Pasta | Produtor | Fonte da verdade | É dona de |
|---|---|---|---|
| `codigo/` | `scripts/ai-context/gerar.mjs` | código em `main` | rotas, menu, módulos, componentes, hooks, edge functions, grafo, testes, convenções, baseline |
| `supabase/` | `scripts/supabase_snapshot/snapshot.py` | banco **oficial ao vivo** (`smcbyapunlwwukpoixrj`) | tabelas, colunas, RLS, functions, triggers, índices, cron, storage, grants, lints |
| `regras/` | `scripts/regras_negocio/generate.py` | código + migrations + `regras/manual/` | RLS por operação, máquinas de estado, validações, fórmulas, prazos, lacunas |
| `00-INDEX.md` | `scripts/regras_negocio/indice.py` | o `manifest.json` de cada pasta | qual fonte está `ok`, `parcial`, `desatualizada` ou ausente |

Schema real → `supabase/`. Onde fica o código → `codigo/`. O que pode/não pode → `regras/`.

## Regras humanas (a única parte que você edita à mão)

`docs/contexto/regras/manual/*.md` vive na **`main`**, entra na seção A do `07-REGRAS-DE-NEGOCIO.md` com
prioridade máxima e nunca é sobrescrito. Comece copiando `manual/TEMPLATE-regras-de-negocio.md` para
`manual/regras.md`. Editar `manual/` na `main` dispara o workflow.

O resto de `docs/contexto/` é ignorado pelo git na `main` (ver `.gitignore`).

## Quando roda

- push em `main` que toque `src/`, `supabase/`, os scripts das automações, `package.json`, `tsconfig*.json`,
  `.env.example`, `.github/workflows/` ou `docs/contexto/regras/manual/`;
- a cada 10 min (minuto 7), e aí o job `gate` compara o HEAD da `main` com o `commit` de cada manifest
  publicado: nada mudou → `codigo/` e `regras/` não rodam. O banco sempre coleta no agendamento (muda sem push);
- `workflow_dispatch`, com `force` (ignora o estado anterior) e `graphify` (liga/desliga o grafo).

Só há commit na branch quando o conteúdo mudou. Mudança apenas em `stats.*`, `cron-runs.md`, `manifest.json`
ou `baseline.json` (métricas e metadados) publica no máximo 1×/hora; mudança estrutural publica na hora. Falha de um produtor não apaga a pasta dele: a versão anterior é mantida e o erro aparece em
`supabase/errors.md` / `codigo/manifest.json`.

## Pendência do dono: secret `SUPABASE_DB_URL`

> Estado em 2027-01-01: o secret **continua ausente** — `docs/contexto/supabase/` segue vazia e o job `banco`
> permanece verde com aviso. É a única pendência deste módulo que depende de você.

Sem esse secret o job `banco` sai **verde com aviso** e `docs/contexto/supabase/` fica vazia — as outras
duas fontes funcionam sozinhas. Para ligar, em Settings → Secrets and variables → Actions:

- use o **Session pooler** (`postgresql://postgres.<ref>:<senha>@aws-0-<regiao>.pooler.supabase.com:5432/postgres`);
  o host direto `db.<ref>.supabase.co` é só IPv6 e o runner do GitHub não alcança;
- usuário `postgres` (tem `BYPASSRLS`, necessário para ver `cron.job`). A sessão é aberta em
  `default_transaction_read_only = on` — o coletor nunca escreve;
- detalhe e alternativa com role somente-leitura: `scripts/supabase_snapshot/README.md`.

## Rodar local

```sh
node scripts/ai-context/gerar.mjs --out docs/contexto/codigo
python3 scripts/regras_negocio/generate.py --repo . --out docs/contexto/regras \
  --profile regras --schema-snapshot docs/contexto/supabase --no-pointer
python3 scripts/regras_negocio/indice.py --repo . --out docs/contexto/00-INDEX.md \
  --fonte "banco real=docs/contexto/supabase" --fonte "código=docs/contexto/codigo" \
  --fonte "regras de negócio=docs/contexto/regras"
SUPABASE_DB_URL='postgresql://...' python3 scripts/supabase_snapshot/snapshot.py   # precisa do secret
```

Testes (nenhum acessa banco, rede ou credencial):

```sh
node --test scripts/ai-context/gerar.unit.mjs
python3 scripts/regras_negocio/test_generate.py -v
python3 scripts/supabase_snapshot/test_snapshot.py -v
node --test scripts/ci/*.unit.mjs    # 9 arquivos: adaptadores dos produtores, índice, ratchets e drift
```

## O que não veio do Zapp Web V2, de propósito

- `scripts/inventario/gerar-rotas.mjs` e `gerar-banco.mjs`: leem arquivos que só existem lá
  (`src/pages/ViewRouter.tsx`, `src/services/navigation.service.ts`) e a Management API com project-ref
  fixo. O `gerar.mjs` genérico já cobre rotas/menu/hooks/edges e o `snapshot.py` cobre o banco.
- `scripts/ci/render-workflow-docs.mjs` (gera `docs/ci/README.md` dos cabeçalhos `# docs:` dos workflows):
  exigiria editar os 6 workflows existentes só para documentação.
- Guardas vivos de banco do Zapp (`db-live-guard`, drift de migration contra o banco ao vivo): dependem de
  secret de banco e de um fluxo de migration que este repo não tem (DDL entra pelo Lovable). O drift de
  tipos tem versão própria aqui: `.github/workflows/types-sync.yml` (ver `docs/agentes/banco.md`).
