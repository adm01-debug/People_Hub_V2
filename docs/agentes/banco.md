# Banco de dados — referência para agentes

Ler quando for rodar SQL, criar/aplicar migration, montar Postgres local ou auditar RLS.
Resumo das regras no `AGENTS.md`; aqui está o detalhe.

## Banco OFICIAL

| O que | Valor |
|---|---|
| Projeto Supabase | **`smcbyapunlwwukpoixrj`** (Lovable Cloud) — `supabase/config.toml:1` |
| URL | `https://smcbyapunlwwukpoixrj.supabase.co` |
| Dashboard | https://supabase.com/dashboard/project/smcbyapunlwwukpoixrj |
| Chave no front | `VITE_SUPABASE_URL` + `VITE_SUPABASE_PUBLISHABLE_KEY` (`src/integrations/supabase/client.ts`) |
| MCP de SQL deste projeto | **continua não havendo** um MCP dedicado ao `smcbyapunlwwukpoixrj` — ver abaixo |
| `verify_jwt` desligado | só em `functions.migrate-helper` (`supabase/config.toml`) |

### Não existe MCP de SQL deste projeto carregado

Os MCPs de Supabase que aparecem na sessão são de **outros sistemas**. Como a lista muda a cada
sessão, o filtro é o project ref, não o nome: **só `smcbyapunlwwukpoixrj` aceita escrita**; qualquer
outro ref é no máximo leitura para diagnóstico — e de preferência nem isso.

Sem MCP do People Hub, **diagnóstico de banco é leitura pelo painel do Supabase/Lovable** ou por consulta
feita pelo front/edge com a chave publicável — e escrita (DDL, DML de correção) depende do dono. Pedir
ao dono para conectar um MCP deste project ref é o caminho para parar de depender disso.

> **Atualização de 01/01/2027:** continua sem MCP dedicado. O que mudou é que agora existe Postgres
> descartável local (`pg-descartavel`) para testar SQL sem tocar em produção — ver "Onde se trabalha".

## Onde se trabalha

| Situação | Banco | Como |
|---|---|---|
| Diagnóstico | **produção, só leitura** | painel do Supabase/Lovable; nunca escrita para "testar" |
| Migration nova | arquivo em `supabase/migrations/` | nasce no Lovable/painel e volta como arquivo no repo |
| Teste de comportamento de banco | **Postgres descartável** | `pg-descartavel subir` (Docker, dados em memória, some ao parar); `pg-descartavel apagar <nome>` ao terminar. Nunca o oficial |
| Migration destrutiva, segredos, rotação de chave | **só com o dono** | — |

1. **`.env` está versionado** (`git ls-files .env` devolve o arquivo) e aponta para `smcbyapunlwwukpoixrj`.
   Consequência: `npm run dev`, `npm run test` e o build do Vercel falam com a **produção**. Não existe
   variável de desvio para banco local neste repo — se você precisa de banco local, aponte
   `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLISHABLE_KEY` por env de shell e **não** commite.
2. **Teste bate em produção:** `src/test/rls/feature_flags.test.ts` roda contra o projeto real
   (`docs/estado/09`). Qualquer teste novo que escreva no banco tem de usar Postgres descartável.
3. `supabase/functions/migrate-helper` existe com `verify_jwt = false` — é uma porta de execução de SQL por
   HTTP. Antes de mexer nela, leia a função inteira e confirme com o dono.

## Regras de migration

1. **Ordem:** arquivo em `supabase/migrations/` → PR → merge em `main` → deploy do código → DDL em produção.
   Nunca DDL a partir de branch aberta. `REVOKE`, `DROP`, rename ou mudança de contrato de função usada pelo
   front/edges: **nunca** antes do deploy do código correspondente.
2. **Nome de arquivo:** o padrão do repo é o gerado pelo Lovable, `<timestamp>_<uuid>.sql`
   (**171** arquivos em 01/01/2027). Mantenha o formato e o timestamp crescente; nunca renomeie nem edite migration já
   aplicada — rename = delete + create em commits separados.
3. **Não há ledger nem workflow de migration neste repo** (ao contrário do Zapp Web V2): a verdade do schema
   é o banco ao vivo + `src/integrations/supabase/types.ts` (gerado). Depois de qualquer DDL, peça a regeração
   de `types.ts` pelo Lovable e confira na PR. O que existe de guard é o `.github/workflows/types-sync.yml`:
   o job `drift` reconstrói o schema das migrations (`scripts/regras_negocio/generate.py`) e compara os
   conjuntos de tabelas, views e enums com o `types.ts` (`node scripts/ci/types-drift.mjs --context <ctx>`);
   o job `banco` só funciona com o secret `SUPABASE_DB_URL` e, quando os tipos do banco oficial divergem do
   arquivo commitado, abre/atualiza a PR `automation/types-sync` — nunca dá push na `main`.
4. `CREATE INDEX CONCURRENTLY` não roda dentro de transação — em gateway que envolve tudo numa transação, use
   `CREATE INDEX` simples (as tabelas são pequenas).
5. RLS é obrigatória em tabela nova, com `GRANT` explícito e política por papel (`has_role`), no padrão das
   migrations existentes. Tabela sem política = tabela invisível ou aberta, nunca "neutra".

## Armadilhas já medidas (auditoria do commit `14ef1b9`, `docs/estado/08`, `11`, `12`)

- **Crons apontando para outro projeto:** os dois únicos `cron.schedule` que chamam edge functions estão
  em `supabase/migrations/20260422111634_*.sql:26` (`notify-training-deadlines-daily`, `0 12 * * *`) e
  `:42` (`notify-one-on-one-reminders-hourly`, `0 * * * *`). Os dois mandam `url :=` para
  `ylwiaaelvwkdaocpojke.supabase.co` — **outro projeto**, não o `smcbyapunlwwukpoixrj` — e um
  `Bearer <anon JWT>` como credencial. As funções aceitam `x-cron-secret` ou
  `Authorization: Bearer <SERVICE_ROLE_KEY>` (`notify-training-deadlines/index.ts:135-144`); chave `anon`
  não passa → **401 em todas as execuções, dos dois jobs**. Correção (DDL, regra 8) ainda pendente.
- **Bypass de autorização** em `notify-sensitive-action-bursts/index.ts:59-74`: o "probe" aceita qualquer
  bearer que consiga HTTP 200 em `/rest/v1/user_roles` — e o PostgREST devolve 200 com `[]` para usuário
  comum.
- **`ponto-reminders` e `send-email` não verificam autorização nenhuma** e operam com
  `SUPABASE_SERVICE_ROLE_KEY`.
- **Storage:** nenhum bucket era declarado no repo; o front sobe avatar para um bucket `avatars` sem
  política. **Corrigido em 01/01/2027** pela PR #66, que cria `20261230215000_*.sql` com o bucket público
  `avatars` e 4 políticas (leitura pública; escrita, atualização e exclusão restritas ao dono pela pasta
  `<uid>/`). A migration ainda **não foi executada** em produção — DDL depende do dono.
- **Realtime:** `time_entries` e `training_reviews` são assinadas pelo código mas nunca entraram em
  `ALTER PUBLICATION supabase_realtime` — feature morta em silêncio. **Resolvido em 01/01/2027** por
  migration de correção que adiciona as duas tabelas à publicação.
- **`public-api/index.ts:42`** faz `.select("user_id,…")` em `profiles`, que não tem essa coluna, e não checa
  o erro: `/employees` responde `{"data":null}` com status 200.
- `docs/rpcs.md` lista 3 RPCs que não existem e `docs/architecture.md:63` cita o cron
  `analyze-hot-tables-weekly` como agendado, sem `cron.schedule` em migration alguma.

Esses achados são de 16/08/2026. Os itens de **cron**, **Storage** e **Realtime** foram reverificados em
01/01/2027: cron é o mais grave e continua **ABERTO na prática**; Storage e Realtime têm correção em PR,
aguardando execução do DDL pelo dono. Os demais — bypass do `notify-sensitive-action-bursts`,
`ponto-reminders`/`send-email` sem autorização, `public-api` lendo coluna inexistente e os docs
desalinhados — **não foram reverificados**: confirme no estado atual antes de agir, e corrija só o que
foi pedido.
