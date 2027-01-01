# Contexto do projeto para agentes de IA

GERADO AUTOMATICAMENTE por scripts/ai-context/gerar.mjs — não editar à mão; será sobrescrito.
Publicado em `docs/contexto/codigo/` na branch `contexto` (gerada, nunca abra PR dela) a cada push em `main` e a cada 10 minutos pelo workflow `contexto.yml`; índice único das três fontes em `docs/contexto/00-INDEX.md`. Gere local com `node scripts/ai-context/gerar.mjs`. Commit-base: `f030d9e3038c9fd933780439289571bf716f5341` (2027-01-01T20:47:57-03:00).

## Como usar (leia antes de planejar ou executar qualquer tarefa)
1. **Tela/rota/menu** → `rotas.json` (url/vista/menu → arquivo → hooks → tabelas → edges; `rotas_http_backend` para APIs) e `modulos.json` (módulo inteiro + dependências entre módulos).
2. **Hook/serviço/lógica** → `hooks.json`, `logica.json` (quem usa, o que toca, se tem teste).
3. **Edge function / serverless** → `edge-functions.json` (verify_jwt, tabelas, env, quem chama, órfãs).
4. **Banco** → `banco.json` (colunas, RLS, policies, índices, FKs, triggers, cron jobs, buckets, drift migration×types, uso no código) — visão do código; para o banco vivo use o MCP.
5. **Antes de criar arquivo** → `convencoes.json` (onde ficam as coisas, nomenclatura, alias), `componentes.json` (nomes duplicados, órfãos), `grafo.json` (hubs, ciclos de import) e `grafo-graphify.json` (grafo por AST: comunidades, símbolos mais chamados, comunidade de cada arquivo).
6. **CI/scripts/deploy/env/integrações/permissões/flags** → `ferramentas.json` e `scripts.json`.
7. **Antes de abrir PR** → `testes.json` (o que tem e não tem teste, onde os testes ficam), `baseline.json` (alertas, TODOs, hotspots, últimos commits).
Os JSONs são grandes: filtre com `grep`/`jq` pelo caminho/arquivo/tabela da sua tarefa; não carregue tudo.

## Stack
- linguagens: TypeScript (733), SQL (183), Markdown (103), JavaScript (23), JSON (14), YAML (8), Python (5), Shell (3)
- linguagem_principal: TypeScript
- framework: React
- backend_http: n/d
- bundler: Vite
- roteador: react-router
- banco: Supabase
- testes: vitest
- ui: tailwind, radix/shadcn
- estado: react-query
- gerenciador_pacotes: npm
- node: n/d
- python: n/d
- deploy: n/d
- monorepo: n/d
- pastas_fonte: src

## Números
| item | qtd |
|---|---|
| arquivos_total | 1086 |
| arquivos_codigo | 760 |
| linhas_codigo | 112100 |
| rotas | 36 |
| rotas_http_backend | 0 |
| vistas_por_id | 0 |
| itens_menu | 25 |
| modulos | 54 |
| componentes | 334 |
| hooks | 110 |
| edge_functions | 15 |
| tabelas | 132 |
| migrations | 182 |
| cron_jobs | 10 |
| testes | 198 |
| workflows | 6 |
| scripts | 14 |
| docs_md | 103 |

## Onde ficam as coisas
- telas: src/pages (34)
- componentes: src/components (237), src/pages (93), src/hooks (3)
- hooks: src/hooks (87), src/components (13), src/pages (10)
- servicos_logica: src/lib (31), src/integrations (3), scripts/regras_negocio (2)
- testes: co-localizado (*.test) (121), co-localizado (__tests__) (55), outro (22)
- edge_functions: supabase/functions
- migrations: supabase/migrations
- scripts: scripts/ci (5), scripts/regras_negocio (3), scripts/ai-context (1)
- docs: docs (8), (raiz) (5)
- nomenclatura: {"componentes":"PascalCase (88%)","hooks":"use + PascalCase","servicos":"camelCase (92%)","edge_functions":"kebab-case (100%)","tabelas":"snake_case (85%)"}
- instruções para agentes no repo: AGENTS.md, CLAUDE.md

## Módulos (menu → domínio)
| módulo | itens de menu | telas/rotas | arquivos | hooks locais | edges | tabelas |
|---|---|---|---|---|---|---|
| components/audit | 0 | 0 | 39 | 25 | 0 | 5 |
| components/charts | 0 | 0 | 12 | 9 | 0 | 5 |
| components/clima | 0 | 0 | 27 | 35 | 2 | 18 |
| components/configuracoes | 0 | 0 | 7 | 31 | 2 | 11 |
| components/dashboard | 0 | 0 | 6 | 12 | 0 | 15 |
| components/evaluation | 0 | 0 | 6 | 10 | 0 | 7 |
| components/layout | 0 | 0 | 32 | 27 | 0 | 10 |
| components/objectives | 0 | 0 | 5 | 6 | 0 | 5 |
| components/oneonone | 0 | 0 | 12 | 5 | 0 | 3 |
| components/pdi | 0 | 0 | 7 | 8 | 0 | 4 |
| components/pinned | 0 | 0 | 14 | 12 | 0 | 7 |
| components/ponto | 0 | 0 | 27 | 18 | 1 | 10 |
| components/reports | 0 | 0 | 7 | 5 | 0 | 5 |
| components/succession | 0 | 0 | 5 | 2 | 0 | 6 |
| components/trainings | 0 | 0 | 8 | 7 | 0 | 6 |
| components/ui | 0 | 0 | 39 | 3 | 0 | 0 |
| hooks | 0 | 0 | 81 | 115 | 2 | 69 |
| hooks/pinned | 0 | 0 | 5 | 1 | 0 | 1 |
| hooks/ponto | 0 | 0 | 9 | 16 | 0 | 8 |
| lib | 0 | 0 | 19 | 9 | 0 | 5 |
| lib/ponto | 0 | 0 | 11 | 12 | 0 | 7 |
| pages | 24 | 36 | 34 | 155 | 5 | 81 |
| pages/avaliacao | 0 | 0 | 10 | 15 | 0 | 12 |
| pages/dashboard | 0 | 0 | 7 | 10 | 0 | 13 |
| pages/notificacoes | 0 | 0 | 11 | 6 | 0 | 3 |
| pages/notificacoes-historico | 0 | 0 | 6 | 1 | 0 | 2 |
| pages/pinned-searches | 0 | 0 | 6 | 14 | 0 | 7 |
| pages/ponto | 0 | 0 | 13 | 20 | 1 | 10 |
| pages/status | 0 | 0 | 9 | 4 | 0 | 0 |
| pages/treinamentos | 0 | 0 | 12 | 9 | 0 | 11 |
| pages/treinamentos-visao-geral | 0 | 0 | 9 | 9 | 0 | 6 |

## Rotas (url → arquivo)
- `/` [tela] → src/pages/Dashboard.tsx (protegida)
- `/*` [tela] → src/pages/NotFound.tsx
- `/admin/feature-flags` [tela] → src/pages/AdminFeatureFlags.tsx (protegida)
- `/admin/integracoes` [tela] → src/pages/AdminIntegracoes.tsx (protegida)
- `/admin/relatorios/:code` [tela] → src/pages/ReportRunner.tsx (protegida)
- `/agenda` [tela] → src/pages/Agenda.tsx (protegida)
- `/ajuda/realtime` [tela] → src/pages/AjudaRealtime.tsx (protegida)
- `/analytics` [tela] → src/pages/PeopleAnalytics.tsx (protegida)
- `/atestados` [tela] → src/pages/Atestados.tsx (protegida)
- `/ausencias` [tela] → src/pages/AusenciasWorkflow.tsx (protegida)
- `/auth` [tela] → src/pages/Auth.tsx (protegida)
- `/avaliacao/*` [tela] → src/pages/Avaliacao.tsx (protegida)
- `/clima/*` [tela] → src/pages/Clima.tsx (protegida)
- `/configuracoes/*` [tela] → src/pages/Configuracoes.tsx (protegida)
- `/configuracoes/favoritos` [tela] → src/pages/PinnedSearches.tsx (protegida)
- `/configuracoes/organizacao` [tela] → src/pages/Organizacao.tsx (protegida)
- `/dashboard` [tela] → src/pages/Dashboard.tsx (protegida)
- `/demo/feedback-announce` [tela] → src/pages/DemoFeedbackAnnounce.tsx (protegida)
- `/feedback/*` [tela] → src/pages/Feedback.tsx (protegida)
- `/metas/*` [tela] → src/pages/Metas.tsx (protegida)
- `/meu-perfil` [tela] → src/pages/MeuPerfil.tsx (protegida)
- `/notificacoes` [tela] → src/pages/Notificacoes.tsx (protegida)
- `/notificacoes/historico` [tela] → src/pages/NotificacoesHistorico.tsx (protegida)
- `/one-on-one/*` [tela] → src/pages/OneOnOne.tsx (protegida)
- `/pdi` [tela] → src/pages/PDI.tsx (protegida)
- `/pdi/employee/:employeeId` [tela] → src/pages/PDIEmployee.tsx (protegida)
- `/plano-carreira` [tela] → src/pages/PlanoCarreira.tsx (protegida)
- `/ponto` [tela] → src/pages/Ponto.tsx (protegida)
- `/realtime-status` [tela] → src/pages/Status.tsx (protegida)
- `/reconhecimento` [tela] → src/pages/Reconhecimento.tsx (protegida)
- `/relatorios/desenvolvimento` [tela] → src/pages/RelatorioDesenvolvimento.tsx (protegida)
- `/reset-password` [tela] → src/pages/ResetPassword.tsx
- `/status` [tela] → src/pages/Status.tsx (protegida)
- `/sucessao` [tela] → src/pages/Sucessao.tsx (protegida)
- `/treinamentos/*` [tela] → src/pages/Treinamentos.tsx (protegida)
- `/treinamentos/visao-geral` [tela] → src/pages/TreinamentosVisaoGeral.tsx (protegida)

## Rotas HTTP de backend
- (nenhum)

## Vistas por id (menu/ViewRouter → arquivo)
- (nenhum)

## Edge functions
- `analyze-sentiment` — tabelas: -; chamada por 1 arquivo(s) do front
- `engagement-insights` — tabelas: ai_insights; chamada por 1 arquivo(s) do front
- `gdpr-delete-user` — tabelas: -; chamada por 1 arquivo(s) do front
- `gdpr-export-user-data` — tabelas: -; chamada por 1 arquivo(s) do front
- `migrate-helper` (verify_jwt=false) — tabelas: -; chamada por 0 arquivo(s) do front
- `notify-compensation-alerts` — tabelas: compensation_alert_log, profiles, time_configurations, time_entries; chamada por 0 arquivo(s) do front, por SQL/cron
- `notify-cron-failures` — tabelas: notifications, user_roles; chamada por 0 arquivo(s) do front, por SQL/cron
- `notify-one-on-one-reminders` — tabelas: one_on_ones, profiles; chamada por 0 arquivo(s) do front, por SQL/cron
- `notify-sensitive-action-bursts` — tabelas: security_alert_settings; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `notify-training-deadlines` — tabelas: notifications, profiles, training_enrollments, trainings, user_roles; chamada por 0 arquivo(s) do front, por SQL/cron
- `ponto-insights` — tabelas: -; chamada por 1 arquivo(s) do front
- `ponto-reminders` — tabelas: absences, holidays, notifications, time_configurations, time_entries; chamada por 0 arquivo(s) do front, por SQL/cron
- `public-api` — tabelas: api_audit_log, departments, profiles, vacancies; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `send-email` — tabelas: email_templates; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `webhook-dispatch` — tabelas: webhook_deliveries, webhook_subscriptions; chamada por 0 arquivo(s) do front, por SQL/cron

## Cron jobs (pg_cron / vercel)
- `check-cleanup-staleness-hourly` 0 * * * * (20260712212703_808a372f-e742-41e9-b7ef-a9451d849fbf.sql)
- `cleanup-notification-rate-limits` */10 * * * * (20260420171042_c4043c5b-3c84-4e50-b992-f9a461a57411.sql)
- `cleanup-rate-limits-every-15min` */15 * * * * (20260712212750_f23eb44b-c268-4ab6-af6a-84f35c231398.sql)
- `generate-pulse-occurrences-daily` 15 6 * * * (20261229184500_3f7a91c2-5e14-4b8d-9a06-2c7d4e8f1b53.sql)
- `notify-compensation-alerts-daily` 0 22 * * 1-5 → edge notify-compensation-alerts (20270106110000_compensation_alerts_cron.sql)
- `notify-cron-failures-every-5min` */5 * * * * → edge notify-cron-failures (20270106120000_notify_cron_failures_cron.sql)
- `notify-one-on-one-reminders-hourly` 0 * * * * → edge notify-one-on-one-reminders (20260422111634_14cf3e7e-d0b6-4591-95e9-be0289f1c2e5.sql)
- `notify-training-deadlines-daily` 0 12 * * * → edge notify-training-deadlines (20260422111634_14cf3e7e-d0b6-4591-95e9-be0289f1c2e5.sql)
- `ponto-reminders-every-5min` */5 * * * * → edge ponto-reminders (20270106100000_ponto_reminders_cron.sql)
- `webhook-dispatch-every-minute` * * * * * → edge webhook-dispatch (20270106090000_webhook_circuit.sql)

## Integrações externas
- SDKs: Supabase, react-query, zod
- hosts mais citados: ai.gateway.lovable.dev, api.resend.com, multiplique-se.com, x.supabase.co, exemplo.supabase.co, proj.supabase.co
- webhooks recebidos: migrate-helper
- env de integração (só nomes): CRON_SECRET, LOVABLE_API_KEY, RESEND_API_KEY

## Permissões / papéis
- papéis no código: admin (61), alert (37), status (20), gestor (12), group (9), img (6), article (4), button (4), user (4), colaborador (3), system (3), columnheader (2), combobox (2), dialog (2), gridcell (2), list (2), navigation (2), region (2), row (2), rowheader (2), textbox (2), Papel (1), grid (1), main (1), menuitemradio (1), progressbar (1), radio (1), radiogroup (1), search (1), searchbox (1), toolbar (1)
- enums de papel: app_role: admin|gestor|colaborador
- guards: src/components/auth/ProtectedRoute.tsx · rotas protegidas: 34 · públicas: /*, /reset-password
- feature flags: new-dashboard-v2, novo-inbox

## Alertas (baseline.json → alertas)
- rotas_sem_arquivo: 0
- componentes_ambiguos: 0
- menu_sem_destino: 1 — ex.: Multiplique-se -> https://multiplique-se.com
- edges_orfas: 3 — ex.: notify-sensitive-action-bursts, public-api, send-email
- edges_chamadas_sem_pasta: 0
- tabelas_sem_rls: 0
- tabelas_usadas_sem_definicao: 0
- tabelas_com_drift_migration_vs_types: 0
- rpcs_sem_definicao: 0
- componentes_orfaos: 0
- componentes_com_nome_duplicado: 1 — ex.: SummaryGrid
- scripts_orfaos: 0
- env_usadas_nao_declaradas: 4 — ex.: DEV, TEST_SUPABASE_ANON_KEY, TEST_SUPABASE_URL
- ciclos_de_import: 0
- possiveis_segredos_no_codigo: 0

## Grafo de código (graphify)
- 6997 nós · 17789 arestas · 497 comunidades · grafo do commit `f030d9e3`
- comunidades maiores: Communities (489 total, 159 thin omitted) (331), lucide-react (207), react (184), vitest (111), cn (94), useAnnounceSuccess (91), ponto/PontoHistoryTable.tsx (91), App.tsx (89), gerar.mjs (81), generate.py (75), useAnnounce (75), react-router-dom (73)
- símbolos mais chamados: cn() (src/lib/utils.ts), useAuth() (src/hooks/useAuth.tsx), q() (scripts/supabase_snapshot/snapshot.py), useAnnounce() (src/hooks/useAnnounce.ts), parseLocalDate() (src/lib/dates.ts), toLocalDateString() (src/lib/dates.ts), useAnnounceSuccess() (src/hooks/useAnnounce.ts), formatLocalDateBR() (src/lib/dates.ts), .collect() (scripts/supabase_snapshot/test_snapshot.py), excluded_sql() (scripts/supabase_snapshot/snapshot.py), asArray() (src/lib/rpc.ts), useAnnounceError() (src/hooks/useAnnounce.ts)
- consulta local: `graphify query "<pergunta>"`, `graphify path "<A>" "<B>"`, `graphify explain "<X>"`

## Hotspots (arquivos mais alterados, 90 dias)
- docs/plano-execucao-2026-12-25/plano_200_etapas.csv (32)
- docs/plano-execucao-2026-12-25/matriz_rastreabilidade.md (24)
- src/integrations/supabase/types.ts (10)
- src/pages/Clima.tsx (8)
- docs/agentes/mapa-repo.md (7)
- package-lock.json (7)
- package.json (7)
- src/components/clima/index.ts (6)
- AGENTS.md (5)
- src/pages/AdminIntegracoes.tsx (5)
- tailwind.config.ts (5)
- .github/workflows/contexto.yml (4)
- docs/agentes/regras-dominio.md (4)
- docs/plano-execucao-2026-12-25/etapas/05-onda-5-c.md (4)
- scripts/ci/eslint-baseline.json (4)

## Workflows
- `a11y.yml` — Accessibility Tests (pull_request, push)
- `ci.yml` — CI (pull_request, push)
- `contexto.yml` — Contexto para agentes de IA (10 min) (push, schedule, workflow_dispatch; cron 7-59/10 * * * *)
- `ratchets.yml` — Ratchets (lint + typecheck) (pull_request, push)
- `regressions.yml` — Route + Smoke Regressions (pull_request, push, workflow_dispatch)
- `types-sync.yml` — types-sync (pull_request, push, schedule, workflow_dispatch; cron 49 5 * * 1)

## Scripts npm
- `dev`: `vite`
- `build`: `vite build`
- `build:dev`: `vite build --mode development`
- `lint`: `eslint .`
- `typecheck`: `tsc -b --force`
- `format`: `prettier --write "src/**/*.{ts,tsx,css,md}"`
- `preview`: `vite preview`
- `test`: `vitest run`
- `test:coverage`: `vitest run --coverage`
- `prepare`: `husky`

## Documentos (raiz e docs/)
- `AGENTS.md` — AGENTS.md — People Hub V2 (RH360) (136 linhas)
- `CHANGELOG.md` — Changelog (70 linhas)
- `CLAUDE.md` (2 linhas)
- `ESTADO_ATUAL.md` — ESTADO ATUAL — RH360 (471 linhas)
- `README.md` — RH360 — Ecossistema de Gestão de Pessoas (181 linhas)
- `docs/a11y-assertive-announces.md` — Padrão de announces assertivos em mutações (RH) (159 linhas)
- `docs/architecture.md` — Arquitetura do Sistema RH360 (65 linhas)
- `docs/onboarding.md` — Guia de Onboarding para Desenvolvedores (34 linhas)
- `docs/qa-cmdk-sync-two-tabs.md` — Guia de teste manual — Indicador de sincronização do Cmd+K em duas abas (147 linhas)
- `docs/repro-radar-axes.md` — Repro — Recharts Radar invariant (`angleAxisId` / `radiusAxisId`) (60 linhas)
- `docs/rpcs.md` — Dicionário de Funções SQL (RPCs) (21 linhas)
- `docs/runbook-restore.md` — Runbook: Recuperação de Dados (Restore) (28 linhas)
- `docs/slo.md` — SLO (Service Level Objectives) — RH360 (53 linhas)
- subpastas de docs/: docs/plano-execucao-2026-12-25 (53), docs/estado (14), docs/agentes (7), docs/contexto (6), docs/adr (3), docs/db (1)
- CHANGELOG topo: [Unreleased]

## Últimos commits
- 2027-01-01 `f030d9e` docs: conciliacao do banco da producao ate a E481 com menor conjunto provado (#199)
- 2027-01-01 `07ba31e` feat(e481): atestado pelo celular com anexo e validacao pelo DP (#197)
- 2027-01-01 `135a91d` docs: registra PR 195 e nota da E193 na matriz, CSV e verificacao (#196)
- 2027-01-01 `0187458` docs: registra leitura por inteiro da E193 (LB-027, BE-062) e achado BE-063 (#195)
- 2027-01-01 `14bd030` docs: registra E083 (resumo mensal no Clima) no inventario e no plano (#194)
- 2027-01-01 `c5da484` feat(clima): liga resumo mensal de engajamento na visao geral do Clima (E083) (#193)
- 2027-01-01 `0755928` docs(governanca): registra E078 em andamento na PR #190 e o estado de E063 e E183 (#192)
- 2027-01-01 `39f1429` docs(clima): registra o estado real das etapas A-H do roteiro de engajamento (E183) (#191)
- 2027-01-01 `7055331` docs(registro): registra E154 e resposta D24 por padrao (#189)
- 2027-01-01 `0aa5381` fix(clima): alinha descricao do risco de engajamento a formula real (E154, D24) (#188)
- 2027-01-01 `7d41db2` docs: registra verificacao da E135 (#187)
- 2027-01-01 `98886a2` test(notify-cron-failures): testa o codigo real do aviso de falha de cron (#186)
- 2027-01-01 `6e73022` docs: registra verificacao da E136 (#185)
- 2027-01-01 `c0a0ddd` fix(dates): emulacao de fuso compartilhada nos testes de data (E136) (#184)
- 2026-12-31 `8fa64a1` docs(plano): registra verificacao da E134 (PR #182) (#183)

## Arquivos deste diretório
- `docs/contexto/codigo/rotas.json`
- `docs/contexto/codigo/modulos.json`
- `docs/contexto/codigo/componentes.json`
- `docs/contexto/codigo/hooks.json`
- `docs/contexto/codigo/edge-functions.json`
- `docs/contexto/codigo/banco.json`
- `docs/contexto/codigo/ferramentas.json`
- `docs/contexto/codigo/scripts.json`
- `docs/contexto/codigo/testes.json`
- `docs/contexto/codigo/logica.json`
- `docs/contexto/codigo/grafo.json`
- `docs/contexto/codigo/grafo-arestas.json`
- `docs/contexto/codigo/convencoes.json`
- `docs/contexto/codigo/grafo-graphify.json`
- `docs/contexto/codigo/baseline.json`
- `docs/contexto/codigo/manifest.json` (commit, data, hashes, erros — único arquivo com data/hora)
