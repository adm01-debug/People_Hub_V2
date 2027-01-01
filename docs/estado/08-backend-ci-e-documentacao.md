# 08 — Edge Functions, CI e Documentação

> Auditoria de estado por medição direta do repositório em `/home/user/people-hub-v2`.
> Commit auditado: `14ef1b9` (`HEAD` == `main`, verificado com `git rev-parse HEAD main`).
> Data da auditoria: 2026-08-16. Sem acesso a runtime: nenhuma execução de workflow,
> deploy ou invocação de function foi observada — ver seção **Runtime — NAO_VERIFICADO**.

## Resumo

Foram lidas integralmente as 12 edge functions (1.945 linhas de `index.ts` + 615 linhas
de testes Deno = 2.560 linhas, conferindo com o escopo declarado), os 3 workflows,
`dependabot.yml`, os 3 scripts, os 5 relatórios e toda a documentação canônica.

Os cinco achados de maior severidade, todos medidos:

1. **CRÍTICO — os dois únicos crons que chamam edge functions enviam a chave `anon`
   como `Bearer`, mas as funções exigem `SERVICE_ROLE_KEY`.** Estaticamente, ambas as
   invocações caem no ramo `return jsonResponse({ error: "Unauthorized" }, 401)`.
   (`supabase/migrations/20260422111634_…sql:29` e `:45` vs
   `supabase/functions/notify-training-deadlines/index.ts:139-143`).
2. **CRÍTICO — bypass de autorização em `notify-sensitive-action-bursts`**: o "probe"
   de `index.ts:59-74` aceita **qualquer** bearer que consiga um HTTP 200 em
   `/rest/v1/user_roles`. A policy `"View roles"` libera `SELECT` para `authenticated`
   sobre a própria linha, e PostgREST devolve 200 mesmo com resultado vazio — logo
   qualquer usuário logado passa como se fosse service role.
3. **ALTO — `ponto-reminders` e `send-email` não têm nenhuma verificação de
   autorização própria** e operam com `SUPABASE_SERVICE_ROLE_KEY`.
4. **CI que mente (1)** — o gate inline de `regressions.yml:31-42` falha por
   **falso positivo** contra um *comentário* em
   `src/test/regressions/dates-timezone-shift.test.ts:24`; como os passos seguintes
   não têm `if: always()`, **a suíte de regressão com cobertura nunca chega a rodar**.
5. **CI que mente (2)** — os 615 linhas de teste em `supabase/functions/**` são testes
   **Deno** (`Deno.test`), fora do `include` do Vitest (`vitest.config.ts:11`) e sem
   nenhum passo `deno test` em `.github/` — **nunca executam**.

Na documentação, as divergências mais graves estão em `docs/rpcs.md` (3 das 7 RPCs
listadas não existem) e em `docs/architecture.md:63` (cron `analyze-hot-tables-weekly`
citado como existente, mas nunca agendado em migração alguma).

---

## A) Edge Functions — tabela de evidência

Contagem por `wc -l` sobre `supabase/functions/*/index.ts`.
"Chamador" = evidência textual encontrada por grep em `src/`, `supabase/migrations/`,
`.github/` e `scripts/`.

| Função | Linhas | O que faz | Chamador (arquivo:linha) | Valida entrada / CORS | Classificação | Observação |
|---|---|---|---|---|---|---|
| `analyze-sentiment` | 163 | Classifica comentários de clima (positive/neutral/negative) via Lovable AI Gateway com tool calling | `src/hooks/useSentimentAnalysis.ts:66` (`supabase.functions.invoke("analyze-sentiment")`), hook consumido em `src/components/clima/CommentsTab.tsx:120` | **Sim** (`index.ts:38-54`: exige `{comments:[...]}`, corta id em 200 e texto em 1500 chars, limita lote a 50) / **Sim** (`index.ts:5-9`, com `OPTIONS` em `:25-27`) | ✅ **TOTAL** | Trata 429 e 402 explicitamente (`:116-127`); `try/catch` global em `:29`/`:156`. Sem `service_role`. |
| `gdpr-delete-user` | 64 | Deleta o próprio usuário via `auth.admin.deleteUser`, contando com `ON DELETE CASCADE` | **Nenhum** — grep por `gdpr` em `src/` retorna só uma menção a LGPD em comentário de teste (`src/test/regressions/clima-comments-no-pii.test.tsx:5`) | Não há payload a validar; **valida sessão** (`:24-36`) / **Sim** (`:4-7`) | ⬛ **MORTO** | Usa `SUPABASE_SERVICE_ROLE_KEY` (`:16`) mas **restringe a ação ao próprio `user.id`** obtido do JWT (`:35-41`) — não há escalada. `try/catch` em `:14`/`:56`. |
| `gdpr-export-user-data` | 61 | Exporta perfil, objetivos, feedbacks e avaliações do usuário logado | **Nenhum** (mesmo grep acima) | Não há payload; **valida sessão** (`:21-25`) / **Sim** (`:4-7`) | ⬛ **MORTO** | Usa apenas `SUPABASE_ANON_KEY` + JWT do chamador (`:15-19`) → RLS aplicada. `req.headers.get('Authorization')!` sem guarda (`:18`) → erro se ausente, capturado pelo `catch` `:55`. |
| `notify-compensation-alerts` | 270 | Recalcula banco de horas de todos os perfis e notifica severidade `critical`, gravando em `compensation_alert_log` | **Nenhum** — nenhum `cron.schedule` referencia esta URL; grep no repo só acha strings de UI (`src/components/ponto/CompensationAlertsHistoryCard.tsx:95`, chave de filtro) | Não recebe payload; **valida autorização** (`:130-137`) / **Sim** (`:8-12`, com `x-cron-secret` no allow-headers) | ⬛ **MORTO** | Escrito para cron (`x-cron-secret` OU `Bearer SERVICE_ROLE_KEY`), mas **o cron nunca foi agendado**. `try/catch` global `:142`/`:266`. |
| `notify-cron-failures` | 158 | Lê `get_cron_failures_recent(10)` e notifica todos os admins, com dedupe por `link` | **Nenhum** — o nome de job `notify-cron-failures-every-5min` só aparece em **fixtures de teste** (`src/test/regressions/job-history-view.test.tsx:15,25,35,47`), nunca em `cron.schedule` | Não recebe payload; **valida autorização** (`:36-47`) / **Sim** (`:8-12`) | ⬛ **MORTO** | **Sem `try/catch` global**: erros são tratados só por retorno (`:59-62`, `:81-84`); exceção fora desses ramos vira 500 não instrumentado. |
| `notify-one-on-one-reminders` | 173 | Lembretes D-1 e D+0 de 1:1 para gestor e liderado | `supabase/migrations/20260422111634_14cf3e7e-…sql:37-50` (`cron.schedule('notify-one-on-one-reminders-hourly','0 * * * *')` → `net.http_post` para `/functions/v1/notify-one-on-one-reminders`) | Não recebe payload; **valida autorização** (`:35-45`) / **Sim** (`:9-13`) | 🟨 **PARCIAL** | **O chamador não passa na autorização**: o cron envia `Bearer <JWT anon>` (`…sql:45`) e a função exige `bearer === SERVICE_ROLE_KEY` (`:42`) ou `x-cron-secret` (não enviado) → ramo 401 em `:44`. Sem `try/catch` global. |
| `notify-sensitive-action-bursts` | 151 | Detecta rajadas de ações sensíveis e notifica admins respeitando cooldown | **Nenhum** — sem `cron.schedule` e sem `functions.invoke` | Não recebe payload; autorização em `:48-79` / **Sim** (`:8-12`) | 🟨 **PARCIAL** | **Achado crítico de autorização** — ver seção abaixo (`:59-74`). Sem `try/catch` global. Lê `SUPABASE_ANON_KEY` e descarta com `void anonKey` (`:50`, `:75`) — variável morta. |
| `notify-training-deadlines` | 354 | Notificações de prazo de treinamento (D-7/D-3/D-1/D+0/D+7) para aluno, gestor, instrutor e admins, com dedupe diário | **Dois**: (a) cron `supabase/migrations/20260422111634_…sql:21-34`; (b) frontend `src/pages/treinamentos-visao-geral/useFireAlerts.ts:19-22`, botão em `src/pages/TreinamentosVisaoGeral.tsx:20` | Não valida payload (aceita `{}`); **valida autorização** (`:133-143`) / **Sim** (`:11-15`) | 🟨 **PARCIAL** | **Ambos os chamadores falham na autorização por leitura estática**: o cron manda `Bearer <anon>` (`…sql:29`) e o `functions.invoke` manda o JWT do usuário — nenhum é `SERVICE_ROLE_KEY` (`:140`), e nenhum envia `x-cron-secret` → 401 em `:142`. Único ponto que lê `TRAINING_SECONDARY_OFFSETS` (`:266`). |
| `ponto-insights` | 194 | Gera insights de banco de horas via Lovable AI Gateway a partir de resumo pré-computado no cliente | `src/components/ponto/AiInsightsCard.tsx:108`, montado em `src/pages/ponto/HistoryTab.tsx:23` | **Sim** (`:42-48` exige `days` array; recorta a 60 dias em `:51`) / **Sim** (`:5-9`) | ✅ **TOTAL** | Trata 429/402 (`:147-158`) e resposta inválida da IA (502 em `:177-182`). `try/catch` global `:33`/`:187`. Sem `service_role` (comentário `:3` confirma: sem acesso ao DB). |
| `ponto-reminders` | 186 | Lembretes de bater ponto de entrada/saída a cada 5 min, respeitando feriados, ausências e dedupe do dia | **Nenhum** — o comentário `:2` afirma "Executado periodicamente via pg_cron (a cada 5 min)", mas **não existe `cron.schedule` para esta função** em `supabase/migrations/` | Não recebe payload; **NÃO valida autorização alguma** / **Sim** (`:5-8`) | ⬛ **MORTO | achado de segurança** | `Deno.serve` em `:48` vai direto ao `createClient(..., SUPABASE_SERVICE_ROLE_KEY)` em `:52-55` sem checar `x-cron-secret`, bearer ou papel. `try/catch` `:51`/`:179`. |
| `public-api` | 85 | API pública Bearer-token (`api_tokens`) com 3 endpoints: `employees`, `vacancies`, `departments` | **Externo por design** (consumidores fora do repo). Tokens são emitidos pela UI `src/pages/AdminIntegracoes.tsx:36` (`create_api_token`) e listados em `:26` | **Sim, para autenticação** (`:20-32`, RPC `verify_api_token`) e **escopos** (`:75-79`) / **Sim** (`:9-13`, com `Allow-Methods`) | 🟨 **PARCIAL** | Sem chamador interno verificável; **bug medido**: `:42` faz `.select("user_id,…")` em `profiles`, mas a tabela não tem coluna `user_id` (PK é `id` — `src/integrations/supabase/types.ts:1259`+ e uso em `gdpr-export-user-data/index.ts:29`). O erro do PostgREST **não é checado** (`:40-43`), então `/employees` responde `{"data":null}` com **status 200** e grava 200 no `api_audit_log` (`:62-70`). |
| `send-email` | 86 | Envia e-mail via Resend a partir de template em `email_templates` com interpolação `{{var}}` | **Nenhum** — grep por `send-email`/`functions.invoke` em `src/` não retorna nada; `email_templates` aparece só em `src/integrations/supabase/types.ts:1259` | **Parcial** (`req.json()` sem schema, `:32`; template inexistente → 404 em `:43-48`) / **Sim** (`:6-9`) | ⬛ **MORTO | achado de segurança** | **Sem qualquer verificação de autorização** e opera com `SUPABASE_SERVICE_ROLE_KEY` (`:28-30`): qualquer chamador que passe pelo gateway pode disparar e-mail para destinatário arbitrário (`payload.to`, `:53`) com remetente arbitrário (`payload.from`, `:54`). Degrada bem sem `RESEND_API_KEY` (`:56-62`). `try/catch` `:26`/`:80`. |

### Achado crítico de autorização — `notify-sensitive-action-bursts/index.ts:59-74`

```ts
if (!okBySecret && !okByService && bearer) {
  const probe = await fetch(`${supabaseUrl}/rest/v1/user_roles?select=user_id&limit=1`,
    { headers: { apikey: bearer, Authorization: `Bearer ${bearer}` } });
  if (probe.status === 200) { okByService = true; }
```

Medição do contexto: a policy vigente sobre `user_roles` é
`supabase/migrations/20260418221001_0c536014-…sql:18-25` — `FOR SELECT TO authenticated
USING (user_id = auth.uid() OR has_role(...,'admin') OR is_manager_of(...))`. PostgREST
devolve **200 com `[]`** quando a RLS filtra tudo, então o `probe` **não distingue**
service role de um usuário comum autenticado. Consequência estática: qualquer JWT
`authenticated` válido satisfaz `okByService` e passa a executar a função — que a
partir de `:81` opera com `SUPABASE_SERVICE_ROLE_KEY` e dispara
`notify_sensitive_action_burst` para admins.

### Exposição de `service_role`

Nenhuma function **retorna** o valor de `SUPABASE_SERVICE_ROLE_KEY` no corpo da resposta
(verificado lendo as 12 integralmente). O risco medido é de **uso com autorização
ausente ou contornável**, não de vazamento do segredo:

| Função | Usa `service_role` | Autorização exigida antes do uso |
|---|---|---|
| `notify-compensation-alerts` | Sim (`:140`) | `x-cron-secret` OU `Bearer SERVICE_ROLE_KEY` (`:130-137`) — adequada |
| `notify-cron-failures` | Sim (`:50`) | idem (`:36-47`) — adequada |
| `notify-one-on-one-reminders` | Sim (`:48`) | idem (`:35-45`) — adequada |
| `notify-training-deadlines` | Sim (`:146`) | idem (`:133-143`) — adequada |
| `notify-sensitive-action-bursts` | Sim (`:81`) | **contornável** (`:59-74`) |
| `ponto-reminders` | Sim (`:52-55`) | **nenhuma** |
| `send-email` | Sim (`:28-30`) | **nenhuma** |
| `public-api` | Sim (`:27`) | token próprio + escopos (`:29-32`, `:75-79`) — por design |
| `gdpr-delete-user` | Sim (`:16,22`) | JWT do próprio usuário, ação limitada a `user.id` (`:35-41`) |

Observação: `supabase/config.toml` contém **apenas** `project_id` — não há bloco
`[functions.*]` com `verify_jwt`. O comportamento efetivo do gateway é
`NAO_VERIFICADO`; se `verify_jwt` estiver desligado em qualquer function sem
autorização própria (`ponto-reminders`, `send-email`), a exposição passa a ser pública.

### Divergência de projeto Supabase (achado de configuração)

- `supabase/config.toml:1` → `project_id = "smcbyapunlwwukpoixrj"`; `.env` declara
  `VITE_SUPABASE_PROJECT_ID` com o mesmo prefixo `smcb…`.
- As duas migrações de cron apontam para **outro projeto**:
  `https://ylwiaaelvwkdaocpojke.supabase.co/functions/v1/…`
  (`supabase/migrations/20260422111634_…sql:26` e `:42`), com JWT `anon` hardcoded
  (`:29`, `:45`) cujo claim `ref` é `ylwiaaelvwkdaocpojke`.
  Ou seja, mesmo que a autorização passasse, os crons chamariam um projeto diferente
  do configurado no repo.
- `.env` está **versionado** (`git ls-files .env` retorna o arquivo) e o `.gitignore`
  não o cobre. Contém `VITE_SUPABASE_PROJECT_ID`, `VITE_SUPABASE_URL` e
  `VITE_SUPABASE_PUBLISHABLE_KEY` — todas públicas por design, portanto **não é
  vazamento de segredo**, mas é higiene ruim.

## Segredos e variáveis de ambiente usados (só nomes)

| Variável | Onde é lida (arquivo:linha) |
|---|---|
| `LOVABLE_API_KEY` | `analyze-sentiment/index.ts:30`; `ponto-insights/index.ts:34` |
| `SUPABASE_URL` | `gdpr-delete-user:15`, `gdpr-export-user-data:16`, `notify-compensation-alerts:139`, `notify-cron-failures:49`, `notify-one-on-one-reminders:47`, `notify-sensitive-action-bursts:51`, `notify-training-deadlines:145`, `ponto-reminders:53`, `public-api:27`, `send-email:27` |
| `SUPABASE_SERVICE_ROLE_KEY` | `gdpr-delete-user:16`, `notify-compensation-alerts:133`, `notify-cron-failures:37`, `notify-one-on-one-reminders:36`, `notify-sensitive-action-bursts:49`, `notify-training-deadlines:134`, `ponto-reminders:54`, `public-api:27`, `send-email:28` |
| `SUPABASE_ANON_KEY` | `gdpr-delete-user:31`, `gdpr-export-user-data:17`, `notify-sensitive-action-bursts:50` (lida e descartada em `:75`) |
| `CRON_SECRET` | `notify-compensation-alerts:130`, `notify-cron-failures:36`, `notify-one-on-one-reminders:35`, `notify-sensitive-action-bursts:48`, `notify-training-deadlines:133` |
| `RESEND_API_KEY` | `send-email/index.ts:29` |
| `TRAINING_SECONDARY_OFFSETS` | `notify-training-deadlines/index.ts:266` (fallback `"3,1,0,-7"`) |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID` | `.env` (versionado); `src/integrations/supabase/client.ts:5-6` |
| `VITE_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | testes Deno: `notify-sensitive-action-bursts/index.test.ts:11-12`, `notify-training-deadlines/_probe.test.ts:2-3` |
| `CI` | `vitest.config.ts:26` (liga `retry: 2`) |

Nenhum valor de segredo foi lido, transcrito ou inferido nesta auditoria.

---

## B) CI/CD — o que os gates realmente cobrem

| Workflow | Dispara em | Jobs | Comando existe? | Achado |
|---|---|---|---|---|
| `.github/workflows/ci.yml` | `push` e `pull_request` em `[main, master]` (`:4-7`) | `build` (`:10`), runner ubuntu-latest, `oven-sh/setup-bun@v2` (`:14`), `bun install` (`:16`) | `bun run lint` → `"lint": "eslint ."` (`package.json:10`) ✅; `bunx tsc --noEmit` ✅; `bun run test` → `"test": "vitest run"` (`package.json:13`) ✅ | **`master` não existe** (`git branch -a` → só `main`, `claude/system-status-roadmap-5plfjn`) → metade dos gatilhos é morta. **O gate `Lint` falha nesta árvore**: `npx eslint .` sai com código 1 (35 errors / 37 warnings). `tsc --noEmit` sai 0. |
| `.github/workflows/regressions.yml` | `push` e `pull_request` em `[main]` + `workflow_dispatch` (`:4-9`) | `route-smoke-regressions` em matriz Node `["18","20"]`, `fail-fast: false` (`:14-20`) | `npm ci` ✅ (há `package-lock.json`); `npx vitest run …` ✅; `node scripts/protected-routes-report.mjs` ✅; `node scripts/stderr-warnings-report.mjs` ✅ | **Gate inline falha por falso positivo** (`:31-42`) — detalhe abaixo. **Node 18 é incompatível**: `node_modules/vitest/package.json` declara `engines.node: "^20.0.0 \|\| ^22.0.0 \|\| >=24.0.0"` (vitest 4.1.10). |
| `.github/workflows/a11y.yml` | `push` e `pull_request` em `[main]` (`:3-7`) | `a11y` (`:10`), `npm ci` (`:18`) | `npx vitest run src/test/a11y` ✅ — diretório existe com `live-announcer.test.tsx` e `pages.test.tsx` | **O comando falha nesta árvore**: 2 testes reprovam (`a11y: Metas` e `a11y: OneOnOne`, violação `aria-required-parent`); saída `Test Files 1 failed \| 1 passed`, exit 1. |
| `.github/dependabot.yml` | `weekly` | ecossistemas `npm` (`:3-9`) e `github-actions` (`:11-14`) | — | Não cobre o **bun**, que é o gerenciador usado por `ci.yml:16`. `bun.lock` está congelado em `afa4d82` (2026-07-23) enquanto `package-lock.json` foi atualizado em `615b154` (2026-08-16) por PRs do Dependabot. |

### Achados de "CI que mente"

1. **Gate inline de `regressions.yml:31-42` falha por falso positivo, e isso pula a
   suíte de regressão inteira.**
   O padrão `new Date\([^)]*\b(start_date|end_date|due_date)\b[^)]*\)` (`:34`) casa com
   um **comentário** em `src/test/regressions/dates-timezone-shift.test.ts:24`
   (` *    \`new Date(start_date|end_date|due_date)\` cru no código de produção.`).
   A lista `EXCLUDE` (`:35`) cobre `no-raw-date-parsing.test.ts` mas **não**
   `dates-timezone-shift.test.ts`. Executando o mesmo bloco shell localmente o
   resultado é `GUARD FALHA` com essa única linha.
   Como os passos `Install coverage provider` (`:43`) e
   `Run route + smoke regression suite` (`:45`) **não têm `if: always()`**, eles são
   pulados; só os passos com `if: always()` (`:60`, `:67`, `:70`) rodam. Resultado:
   **o workflow "Route + Smoke Regressions" reprova sem nunca ter rodado a suíte de
   regressão com cobertura.**
2. **Os testes das edge functions nunca rodam.**
   `supabase/functions/notify-sensitive-action-bursts/index.test.ts` (438 linhas),
   `notify-training-deadlines/index.test.ts` (165) e `notify-training-deadlines/_probe.test.ts`
   (12) usam `Deno.test` e imports `https://deno.land/std@0.224.0/…`.
   `vitest.config.ts:11` restringe a coleta a `src/**/*.{test,spec}.{ts,tsx}` —
   confirmado: `npx vitest list` coleta 1.081 entradas e **zero** de `supabase/functions`.
   `grep -rin "deno" .github/` não retorna nada. São 615 linhas de teste (24% do total
   de linhas do escopo `supabase/functions/`) que **nenhum gate executa**.
3. **`ci.yml` escuta um branch inexistente.** `on.push.branches: [ main, master ]`
   (`ci.yml:5-7`); `git branch -a` lista apenas `main` (+ branch de trabalho). `master`
   nunca dispara. Não quebra nada, mas dá falsa impressão de cobertura de dois fluxos.
4. **Três pipelines concorrem pelo mesmo alvo** (`push`/`PR` em `main`): `ci.yml`,
   `regressions.yml` e `a11y.yml`. Não há `concurrency:` em nenhum dos três — pushes
   em sequência acumulam execuções. Além disso, `ci.yml` instala com **bun** e os
   outros dois com **npm ci**: os gates rodam contra árvores de dependências
   resolvidas por gerenciadores diferentes, com lockfiles de datas diferentes.
5. **Matriz Node 18 x engines do Vitest.** `regressions.yml:19` roda Node 18 e 20;
   `vitest@4.1.10` declara `engines.node ^20 || ^22 || >=24`. Com `fail-fast: false`
   as duas versões rodam, mas a coluna Node 18 tende a reprovar por incompatibilidade
   de runtime, não por regressão de produto.
6. **Nenhum job tem filtro `paths:`** — `grep -n "paths" .github/workflows/*.yml` não
   retorna nada. Não há, portanto, job que nunca dispara por filtro de caminho.
7. **Nenhum workflow está rotulado "deprecated" / "não usar"** —
   `grep -rni "deprecat|não usar|do not use|legacy" .github/workflows/*.yml` não retorna
   nada. Os três estão ativos.
8. **Versões de action fora do comum**: `actions/setup-node@v7` (`a11y.yml:14`,
   `regressions.yml:25`) e `actions/upload-artifact@v7` (`regressions.yml:77`, `:84`).
   Vieram de PRs do Dependabot (`14ef1b9`: "dependabot/github_actions/actions/setup-node-7").
   Se essas majors existem no marketplace é `NAO_VERIFICADO` (sem acesso à rede do
   GitHub Actions).
9. **A conclusão real de qualquer check é `NAO_VERIFICADO`** — não há acesso ao
   histórico de execuções. O que está medido acima é o **resultado local dos mesmos
   comandos** nesta árvore (`HEAD` == `main` == `14ef1b9`), o que é indício forte mas
   não prova de execução.

### Medições locais dos comandos dos gates (nesta árvore, `14ef1b9`)

| Comando (origem) | Resultado medido |
|---|---|
| `npx eslint .` (`ci.yml:18`) | **exit 1** — `✖ 72 problems (35 errors, 37 warnings)`. Erros incluem `supabase/functions/analyze-sentiment/index.ts:50,51`, `notify-sensitive-action-bursts/index.ts:56` (`prefer-const`), `notify-training-deadlines/index.ts:278`, `ponto-reminders/index.ts:97,123`, `tailwind.config.ts:146`. |
| `npx tsc --noEmit` (`ci.yml:20`) | **exit 0** |
| bloco `Lint — no raw date parsing` (`regressions.yml:32-42`) | **FALHA** — 1 match: `src/test/regressions/dates-timezone-shift.test.ts:24` |
| `npx vitest run src/test/regressions/routes-smoke.test.tsx` (`regressions.yml:64`) | **exit 0** — 75 testes passam |
| `npx vitest run src/test/a11y` (`a11y.yml:19`) | **exit 1** — `Tests 2 failed \| 11 passed (13)` |
| `bun run test` / suíte completa (`ci.yml:22`) | **NAO_VERIFICADO** (não executada nesta auditoria) |

Observação sobre o lint: `eslint.config.js:8` ignora apenas `dist`, e `:11` aplica a
`**/*.{ts,tsx}` — por isso `supabase/functions/**` **é** linado pelo gate do `ci.yml`
com `globals.browser` (`:14`), apesar de ser código Deno.

---

## C) Divergências entre documentação e código

Cada linha abaixo foi testada individualmente contra o código/migrações.

| Documento (arquivo:linha) | Afirma | Realidade verificada (arquivo:linha) | Veredito |
|---|---|---|---|
| `docs/rpcs.md:14` | Existe `analyze_survey_sentiment` ("Edge Function Hook") | `grep -r "FUNCTION public.analyze_survey_sentiment" supabase/migrations/` → 0 resultados; ausente também em `src/integrations/supabase/types.ts` (tipos gerados do banco) | ❌ **DIVERGE — RPC inexistente** |
| `docs/rpcs.md:17` | Existe `cleanup_old_data` | 0 resultados em `supabase/migrations/`; ausente em `types.ts`. O que existe é `public.cleanup_notification_rate_limits` (`supabase/migrations/20260420171042_…sql:16`) | ❌ **DIVERGE — RPC inexistente (nome errado)** |
| `docs/rpcs.md:18` | Existe `get_diagnostics_summary` | 0 resultados em `supabase/migrations/`; ausente em `types.ts` | ❌ **DIVERGE — RPC inexistente** |
| `docs/rpcs.md:6,7,10,13` | Existem `get_security_audit_log`, `has_role`, `notify_user`, `get_survey_text_responses` | Todas presentes: `types.ts:7357`, `:7454`, `:7493`, `:7424`; e em migrações (`20260422003038_…sql:1`, `20260419144039_…sql:1`, etc.) | ✅ Confere |
| `docs/rpcs.md` (lista completa) | Documenta 7 RPCs do schema `public` | O schema tem **87** funções `public.*` distintas criadas em migrações (`grep -rhoiE "CREATE (OR REPLACE )?FUNCTION public\.[a-z0-9_]+" \| sort -u \| wc -l`) | ⚠️ **DIVERGE por omissão — 8% de cobertura**; a própria nota `:20` admite que a lista deveria ser atualizada a cada migração |
| `docs/architecture.md:63` | "Estatísticas do planner são mantidas frescas pelo cron semanal `analyze-hot-tables-weekly`" | A função `public.analyze_hot_tables()` existe (`supabase/migrations/20260712221351_…sql:2`), mas o nome do job só aparece **dentro de um `COMMENT ON FUNCTION`** (`:37`). Os únicos `cron.schedule` do repo são: `cleanup-notification-rate-limits`, `cleanup-rate-limits-every-15min`, `check-cleanup-staleness-hourly`, `notify-training-deadlines-daily`, `notify-one-on-one-reminders-hourly` | ❌ **DIVERGE — cron nunca agendado em migração** |
| `docs/architecture.md:55` | Índice `idx_survey_responses_survey_q` / `_created` | O primeiro existe (`20260712221952_…sql:25`); o segundo, expandido, seria `idx_survey_responses_created`, que **não existe** — o índice real chama-se `idx_survey_responses_survey_created` (`:27`) | ⚠️ **DIVERGE (nome)** |
| `docs/architecture.md:49-57` (demais linhas) | 13 índices nomeados | Todos os outros 12 confirmados em `supabase/migrations/20260712221952_…sql:3,4,7,8,11,12,15,16,19,21,31` e `20260712220614_…sql:1` | ✅ Confere |
| `docs/architecture.md:41` | "Edge Functions: usadas para processamento assíncrono (análise de sentimento, lembretes de 1:1)" | Existem **12** edge functions, incluindo API pública, GDPR, e-mail transacional e alertas de segurança | ⚠️ **DIVERGE por omissão** (2 de 12 citadas) |
| `docs/architecture.md:40` | "Backend: Supabase (Postgres + Auth + Storage)" | O `README.md:3` inclui Edge Functions e Realtime; ambos existem no código | ⚠️ Inconsistência interna entre os dois documentos |
| `docs/architecture.md:59-62` | `EXPLAIN ANALYZE` "ambiente atual", `0.053 ms` em `notifications` | Sem acesso a runtime/banco | `NAO_VERIFICADO` |
| `README.md:130` | "`src/components/router/AppRouter.tsx` é o único lugar que instancia `<BrowserRouter>`" | `grep -rn "BrowserRouter" src/` → única instanciação em `AppRouter.tsx:19`; as demais ocorrências são comentários (`:10,15`; `src/lib/routerFutureFlags.ts:3-4`; `src/test/utils/testRouter.tsx:7`). `src/App.tsx:83` consome `<AppRouter>` | ✅ **Confere** |
| `README.md:143-144` | Rotas splat: `/avaliacao/*`, `/metas/*`, `/feedback/*`, `/one-on-one/*`, `/clima/*`, `/treinamentos/*`, `/configuracoes/*`, `/pdi` | Todas presentes em `src/App.tsx:99,103,106,107,108,110,113` e `/pdi` em `:104` (+ `/pdi/employee/:employeeId` em `:105`) | ✅ Confere |
| `README.md:10,19,163` | URL do projeto Lovable | Literal `https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID` — placeholder nunca substituído, em 3 lugares | ❌ **DIVERGE — documentação com placeholder** |
| `README.md:27,39` | "O único requisito é ter Node.js & npm"; `npm i` | `docs/onboarding.md:7,14` diz que o runtime é **Bun (recomendado)** e manda `bun install`; `ci.yml:16` usa `bun install` | ⚠️ **Contradição entre README e onboarding** |
| `README.md:95` / `docs/a11y-assertive-announces.md:5` | `src/hooks/usePDIMutations.ts` é a referência canônica | Arquivo existe | ✅ Confere |
| `CHANGELOG.md:24-26` | "`routes-navigation.test.tsx` percorre as 10 rotas protegidas" | `grep -c "<Route path=" src/test/regressions/routes-navigation.test.tsx` → **10** | ✅ Confere |
| `CHANGELOG.md:16-19` | Arquivos `AppRouter.tsx`, `src/test/utils/renderWithProviders.tsx`, `src/test/utils/routerFutureFlags.ts` | Todos existem | ✅ Confere |
| `CHANGELOG.md:7` | Tudo está sob `[Unreleased]` | Não há nenhuma entrada versionada, apesar do histórico do repo e das "etapas 54/55/58/60/61" citadas em `docs/architecture.md:43,57,63` | ⚠️ **DIVERGE — changelog não reflete as etapas entregues** |
| `docs/slo.md:22-23` | "> 70% de cobertura de linhas em `src/`", janela "por build (CI)" | `vitest.config.ts:28-33` define `coverage` **sem `thresholds`**; nenhum workflow verifica percentual (`regressions.yml:53-59` só gera relatórios e sobe artefato). Além disso a cobertura só é medida sobre `src/test/regressions`, não sobre `src/` inteiro | ❌ **DIVERGE — SLO declarado, não instrumentado nem barrado no CI** |
| `docs/slo.md:28` | "0 vulnerabilidades críticas/altas", janela semanal (Audit) | Não há passo de `npm audit`/`bun audit` em nenhum workflow (`grep -rin "audit" .github/workflows/` → nada). Só o Dependabot semanal (`.github/dependabot.yml:6`), que abre PRs mas não é gate | ❌ **DIVERGE — SLO sem mecanismo de medição** |
| `docs/slo.md:8,15-16` | SLOs de disponibilidade e latência (p95/p99) | Nenhum instrumento de medição no repo | `NAO_VERIFICADO` |
| `docs/slo.md:32` | "Última atualização: 13/05/2026" | Último commit do repo: 2026-08-16 (`14ef1b9`) | ⚠️ 3 meses de defasagem declarada |
| `docs/onboarding.md:16` | "Rode os testes: `bun test`" | `bun test` aciona o **test runner nativo do Bun**, não o script `"test": "vitest run"` (`package.json:13`). O comando correto é `bun run test`, que é o usado em `ci.yml:22` e `docs/runbook-restore.md:23` | ❌ **DIVERGE — comando incorreto** |
| `docs/onboarding.md:19` | "utiliza `tsconfig.strict.json` como baseline" | O arquivo existe (`tsconfig.strict.json`), mas nenhum script de `package.json` e nenhum workflow o referenciam; `ci.yml:20` roda `tsc --noEmit` com o `tsconfig.json` padrão | ⚠️ **DIVERGE — baseline declarado e não aplicado** |
| `docs/adr/0002-…md:12` | "Global query defaults (5 minutes stale time) são definidos em `App.tsx`" | `src/App.tsx:58` → `staleTime: 1000 * 60 * 5` | ✅ **Confere** |
| `docs/adr/0003-…md:17` | "All SQL functions must set `search_path = public`" | 1 exceção medida: `public.increment_version()` em `supabase/migrations/20260513165150_…sql:7` não define `search_path` (é `SECURITY INVOKER`, risco menor). 77 dos arquivos de migração com função definem `search_path` | ⚠️ **DIVERGE parcialmente (1 exceção)** |
| `docs/adr/0001-…md:12-15` | Layout feature-based (`src/components/{feature}/`, `src/hooks/`, `src/pages/`, `src/lib/`) | Os 4 diretórios existem com a estrutura descrita | ✅ Confere |
| Todos os docs | Caminhos de arquivo citados (`src/…`, `scripts/…`, `supabase/…`) | Verificação automática de existência de **todos** os caminhos `.ts/.tsx/.mjs/.sql/.json/.sh` citados em `docs/*.md`, `docs/adr/*.md`, `README.md`, `CHANGELOG.md`: **nenhum link quebrado** | ✅ Confere |
| `supabase/functions/ponto-reminders/index.ts:2` (comentário como doc) | "Executado periodicamente via pg_cron (a cada 5 min)" | Nenhum `cron.schedule` referencia `ponto-reminders` | ❌ **DIVERGE — cron inexistente** |
| `supabase/migrations/20260712221351_…sql:37` (`COMMENT ON FUNCTION`) | "Scheduled weekly by pg_cron (job: `analyze-hot-tables-weekly`)" | Idem acima — job nunca agendado | ❌ **DIVERGE** |

---

## D) Scripts e relatórios

### `scripts/` (3 arquivos)

| Script | Chamado por | Evidência | Situação |
|---|---|---|---|
| `scripts/protected-routes-report.mjs` (7.235 bytes) | `.github/workflows/regressions.yml:69` (`node scripts/protected-routes-report.mjs`, com `if: always()`) | — | **Vivo no CI**, mas nunca invocado por `package.json` (não há script npm correspondente). Roda mesmo quando o gate anterior falha. |
| `scripts/stderr-warnings-report.mjs` (5.324 bytes) | `.github/workflows/regressions.yml:72` (com `if: always()`) | — | **Vivo no CI**. Consome `reports/vitest-stderr.log`, gerado em `regressions.yml:59` — passo que **é pulado** quando o gate inline falha, então o script roda sobre entrada ausente/obsoleta. |
| `scripts/qa-clima-end-date.sh` (1.934 bytes) | **Ninguém** | `grep -rn "qa-clima-end-date"` fora do próprio arquivo → 0 resultados | **Órfão** — helper de QA manual (documenta o uso em `:6-8`), depende de `psql` e de `PGHOST` (`:15`). Sem gancho em `package.json` nem em workflow. |

Observação de acoplamento: `protected-routes-report.mjs:34-35` casa apenas
`element={<Protected>` **sem atributos**. As 3 rotas com `<Protected role="admin">`
(`/status`, `/admin/integracoes`, `/admin/relatorios/:code` — `src/App.tsx:117,124,125`)
são estruturalmente invisíveis ao relatório: nunca aparecerão como "não cobertas".

### `reports/` (5 arquivos)

Todos os 5 foram commitados juntos em `afa4d82` (**2026-07-23**), enquanto o `HEAD` é de
**2026-08-16**. Nenhum é regenerado fora do CI, e o CI os sobe como *artifact*
(`regressions.yml:82-88`) — os arquivos versionados são cópias congeladas.

| Arquivo | Gerado por | `generatedAt` interno | Defasagem medida |
|---|---|---|---|
| `reports/protected-routes-report.json` | `scripts/protected-routes-report.mjs` | `2026-07-11T15:36:30.483Z` | **Obsoleto.** Declara `totalRoutes: 22`; o regex do script casa **28** rotas no `src/App.tsx` atual. Faltam 6 rotas: `/meu-perfil`, `/ausencias`, `/sucessao`, `/analytics`, `/reconhecimento`, `/configuracoes/organizacao`. Nenhuma rota do relatório sumiu do código. |
| `reports/protected-routes-report.md` | idem | — | Mesma defasagem (mesmo commit). |
| `reports/stderr-warnings-report.json` | `scripts/stderr-warnings-report.mjs` | `2026-04-23T12:10:58.768Z` | **~4 meses de defasagem.** `totalLinesScanned: 23`, `routerWarnings: 0` — 23 linhas é uma amostra minúscula perto de uma execução real da suíte, sugerindo que o log de entrada estava truncado quando foi gerado. |
| `reports/stderr-warnings-report.md` | idem | — | Mesma defasagem. |
| `reports/vitest-routes-smoke.json` | `npx vitest run … --reporter=json` (`regressions.yml:64-66`) | (sem campo) — commit 2026-07-23 | Declara `numTotalTests: 75, numPassedTests: 75`. A execução local de `routes-smoke.test.tsx` hoje também dá **75/75 passando** — este é o único relatório cujo conteúdo ainda bate com a realidade. |

Nenhum arquivo de `reports/` foi regenerado nesta auditoria (isso sobrescreveria
arquivos do repositório fora do escopo de escrita autorizado).

---

## Runtime — NAO_VERIFICADO

Sem acesso a runtime, painel Supabase, GitHub Actions ou banco de dados. São
**hipóteses não testadas**, jamais afirmações:

- `NAO_VERIFICADO` — se qualquer edge function está **deployada** no projeto Supabase.
  O repositório contém o código-fonte; deploy é ato externo.
- `NAO_VERIFICADO` — se qualquer edge function **já foi invocada** alguma vez.
- `NAO_VERIFICADO` — se os `cron.schedule` das migrações estão **aplicados** no banco
  (a migração pode não ter rodado; `cron.job` não é observável daqui).
- `NAO_VERIFICADO` — a resposta HTTP real das invocações de cron. A conclusão de 401
  acima é **dedução estática** a partir do bearer enviado vs. a condição de autorização
  no código, não observação de log.
- `NAO_VERIFICADO` — se `CRON_SECRET`, `LOVABLE_API_KEY`, `RESEND_API_KEY`,
  `TRAINING_SECONDARY_OFFSETS` estão configuradas no ambiente das functions.
- `NAO_VERIFICADO` — o valor efetivo de `verify_jwt` por function (não há bloco
  `[functions.*]` em `supabase/config.toml`).
- `NAO_VERIFICADO` — a **conclusão real** de qualquer check de CI (verde/vermelho) em
  qualquer commit. Não há acesso ao histórico de execuções. O que está medido é o
  resultado dos mesmos comandos **executados localmente nesta árvore**.
- `NAO_VERIFICADO` — se `actions/setup-node@v7` e `actions/upload-artifact@v7` existem
  no GitHub Marketplace.
- `NAO_VERIFICADO` — se `bun install` (`ci.yml:16`) resolve a mesma árvore que o
  `npm ci` usado nos outros dois workflows.
- `NAO_VERIFICADO` — o resultado da suíte completa (`bun run test` / `vitest run`,
  1.081 testes coletados); só foram executados `src/test/a11y` e
  `src/test/regressions/routes-smoke.test.tsx`.
- `NAO_VERIFICADO` — números de latência e cobertura citados em
  `docs/architecture.md:59-62` e `docs/slo.md`.
- `NAO_VERIFICADO` — o comportamento do gateway PostgREST diante de um JWT de usuário
  no header `apikey` (base da análise do bypass em `notify-sensitive-action-bursts`);
  a conclusão vem da leitura do código e das policies, não de teste.

## Cobertura declarada

**Lido integralmente:**

- 12 × `supabase/functions/*/index.ts` (1.945 linhas) — todas linha a linha.
- 3 × testes Deno em `supabase/functions/**` (615 linhas: `notify-sensitive-action-bursts/index.test.ts` 438, `notify-training-deadlines/index.test.ts` 165, `notify-training-deadlines/_probe.test.ts` 12). Total do diretório: **2.560 linhas**, batendo com o escopo declarado.
- `.github/workflows/ci.yml` (22 linhas), `regressions.yml` (88), `a11y.yml` (19), `.github/dependabot.yml` (14).
- `scripts/protected-routes-report.mjs`, `scripts/stderr-warnings-report.mjs` (parcial — cabeçalho, extração de rotas e caminhos de saída), `scripts/qa-clima-end-date.sh` (integral).
- `reports/` — 5 arquivos inspecionados (JSON via cabeçalho/summary; comparação programática do `protected-routes-report.json` contra o `src/App.tsx` atual).
- `README.md`, `CHANGELOG.md`, `docs/architecture.md`, `docs/rpcs.md`, `docs/slo.md`, `docs/onboarding.md`, `docs/runbook-restore.md`, `docs/adr/0001..0003`. Skim direcionado em `docs/a11y-assertive-announces.md`, `docs/qa-cmdk-sync-two-tabs.md`, `docs/repro-radar-axes.md` (verificação de caminhos e comandos citados).

**Consultado como evidência (fora do escopo de auditoria):** `supabase/migrations/`
(greps por `cron.schedule`, `net.http_post`, nomes de RPC, nomes de índice, policies de
`user_roles`), `src/` (greps por `functions.invoke`, `BrowserRouter`, rotas, staleTime),
`package.json`, `vitest.config.ts`, `eslint.config.js`, `supabase/config.toml`, `.env`
(apenas **nomes** de variáveis — nenhum valor lido ou transcrito).

**Não auditado (fora do escopo):** implementação de `src/` e conteúdo das
`supabase/migrations/`.

**Comandos executados (medição, não suposição):** `git branch -a`, `git rev-parse`,
`git log`, `git ls-files`, `wc -l`, greps diversos, `npx eslint .`, `npx tsc --noEmit`,
`npx vitest run src/test/a11y`, `npx vitest run src/test/regressions/routes-smoke.test.tsx`,
`npx vitest list`, reprodução do bloco shell de `regressions.yml:32-42`, e um script
Node ad-hoc (em diretório temporário) para comparar `reports/protected-routes-report.json`
com `src/App.tsx`. **Nenhum arquivo do repositório foi modificado** além da criação
deste documento.

## Nota datada — E193 (2027-01-01) — leitura por inteiro de `scripts/stderr-warnings-report.mjs` e dos 3 guias de `docs/`

**Escopo:** fecha o que a E193 pediu (BE-062). Nenhum código, configuração ou guia foi alterado; tudo foi lido por inteiro, linha a linha, nesta data.

**Arquivos lidos por inteiro (linha a linha, nesta data):**

| Arquivo | Linhas nesta main | Observação |
|---|---|---|
| `scripts/stderr-warnings-report.mjs` | 185 | antes lido só parcialmente (:328) |
| `docs/a11y-assertive-announces.md` | 158 | guia |
| `docs/qa-cmdk-sync-two-tabs.md` | 146 | guia |
| `docs/repro-radar-axes.md` | 59 | guia |

Total: 548 linhas lidas por inteiro.

**Resultado da conferência dos caminhos e comandos citados:**
- Caminhos citados nos 3 guias: todos os 14 existem na main; 0 inexistentes. `serverSync.ts` é `src/hooks/pinned/serverSync.ts`; `SyncStatusBadge.tsx` existe e é consumido por `PinnedSection.tsx`, `PinnedShortcuts.tsx` e `PinnedPageHeader.tsx`.
- `user_pinned_searches` está publicada para realtime (`migration 20260422141246_f964696e-9532-4b4d-9b96-a2d673e1ba54.sql:2,96-97`).
- Comandos dos guias (`npm run dev`, `npm run lint`, `npm test -- …`) existem em `package.json:7,10,14`; **não foram executados** nesta etapa (só documentação lida/conferida).
- `docs/estado/05-ui-layout-e-infra-front.md:98-106` ainda descreve `/realtime-status` sem papel admin; a main já corrigiu (`src/App.tsx:118,120` exigem `role="admin"` nas duas rotas). Texto desatualizado, já apontado na observação da E193.

**Achado novo (registrado, não corrigido — fora do escopo desta etapa):**
- **Divergência entre o script de CI e o teste de regressão.** `scripts/stderr-warnings-report.mjs:62-78` define `ROUTER_PATTERNS` (15 regex, casando mensagens específicas de React Router v7, ex.: `Future Flag Warning`, `v7_startTransition`, `relative splat path`, `may be used only in the context of a <Router>`) e o comentário em `:59-61` diz "Mantemos sincronizados com ROUTING_PATTERNS de `src/test/regressions/routes-smoke.test.tsx`". O teste (`src/test/regressions/routes-smoke.test.tsx:46-61`) define `ROUTING_PATTERNS` com 15 substrings diferentes (ex.: `"React Router"`, `"<Outlet>"`, `"v7_"`, `"matched location"`). As duas listas **não** são equivalentes: há mensagens que o teste pega e o relatório de CI não (ex.: `"<Outlet>"`, `"React Router"` genérico) e formas em que o script é mais estrito (regex ancorada). Na prática o relatório de CI pode sair vazio/verde para um aviso que o assert in-process falharia, ou vice-versa. Não há falha observada; é diferença de cobertura entre o relatório e o teste.
- Observação: rodar `node scripts/stderr-warnings-report.mjs` sem `reports/vitest-stderr.log` imprime warning de log ausente e gera relatório vazio com exit 0 (`:34-54`); é o comportamento esperado.

**Ressalvas:**
- `docs/estado/12-lacunas-e-contradicoes.md:70-72` continua registrando `time_entries` e `training_reviews` assinadas em realtime sem publicação; não é deste escopo.
- Os achados já existentes das seções anteriores continuam como estavam.

**Fechamento:** BE-062 fica `resolvido (E193)` na matriz; o achado novo vira item aberto no inventário (`BE-063`), sem etapa no plano, para decisão futura. Ver `docs/plano-execucao-2026-12-25/matriz_rastreabilidade.md`.
