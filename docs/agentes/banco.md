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
| MCP de SQL deste projeto | **não há** nas sessões de hoje — ver abaixo |
| `verify_jwt` desligado | só em `functions.migrate-helper` (`supabase/config.toml`) |

### Não existe MCP de SQL deste projeto carregado

Os MCPs de Supabase que aparecem na sessão são de **outros sistemas**. Confirme o project ref antes de
qualquer SQL e **nunca escreva** neles:

| MCP | Projeto | Dono |
|---|---|---|
| `SUPABASE - ZAPP WEB V2 - MCP` | `tnnnlkbymytvtqngbbqh` | Zapp Web V2 |
| `SUPABASE - GESTÃO DE CLIENTES` | `pgxfvjmuubtbowutlide` | CRM |
| `SUPABASE - GESTÃO DE PRODUTOS` | `doufsxqlfjyuvxuezpln` | Catálogo de Produtos |

Sem MCP do People Hub, **diagnóstico de banco é leitura pelo painel do Supabase/Lovable** ou por consulta
feita pelo front/edge com a chave publicável — e escrita (DDL, DML de correção) depende do dono. Pedir ao
dono para conectar um MCP deste project ref é o caminho para parar de depender disso.

## Onde se trabalha

| Situação | Banco | Como |
|---|---|---|
| Diagnóstico | **produção, só leitura** | painel do Supabase/Lovable; nunca escrita para "testar" |
| Migration nova | arquivo em `supabase/migrations/` | nasce no Lovable/painel e volta como arquivo no repo |
| Teste de comportamento de banco | **Postgres descartável** | `supabase start` (Docker) ou `initdb` local; nunca o oficial |
| Migration destrutiva, segredos, rotação de chave | **só com o dono** | — |

1. **`.env` está versionado** (`git ls-files .env` devolve o arquivo) e aponta para `smcbyapunlwwukpoixrj`.
   Consequência: `bun run dev`, `bun run test` e o build do Vercel falam com a **produção**. Não existe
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
   (164 arquivos hoje). Mantenha o formato e o timestamp crescente; nunca renomeie nem edite migration já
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

- **Crons que não autenticam:** os dois únicos `cron.schedule` que chamam edge functions mandam a chave
  `anon` como `Bearer`, mas as funções exigem `SERVICE_ROLE_KEY` → 401 em todas as execuções
  (`supabase/migrations/20260422111634_*.sql:29` e `:45` vs
  `supabase/functions/notify-training-deadlines/index.ts:139-143`).
- **Bypass de autorização** em `notify-sensitive-action-bursts/index.ts:59-74`: o "probe" aceita qualquer
  bearer que consiga HTTP 200 em `/rest/v1/user_roles` — e o PostgREST devolve 200 com `[]` para usuário
  comum.
- **`ponto-reminders` e `send-email` não verificam autorização nenhuma** e operam com
  `SUPABASE_SERVICE_ROLE_KEY`.
- **Storage:** nenhum bucket é declarado no repo; o front sobe avatar para um bucket `avatars` **sem
  política**, e as 8 políticas existentes protegem buckets que nenhuma linha de código usa.
- **Realtime:** `time_entries` e `training_reviews` são assinadas pelo código mas nunca entraram em
  `ALTER PUBLICATION supabase_realtime` — feature morta em silêncio.
- **`public-api/index.ts:42`** faz `.select("user_id,…")` em `profiles`, que não tem essa coluna, e não checa
  o erro: `/employees` responde `{"data":null}` com status 200.
- `docs/rpcs.md` lista 3 RPCs que não existem e `docs/architecture.md:63` cita o cron
  `analyze-hot-tables-weekly` como agendado, sem `cron.schedule` em migration alguma.

Esses achados são de 16/08/2026 e **não foram reverificados**: confirme no estado atual antes de agir — e
corrija só o que foi pedido, o resto vai para "Próximos passos".
