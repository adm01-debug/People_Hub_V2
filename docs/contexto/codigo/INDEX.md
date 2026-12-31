# Contexto do projeto para agentes de IA

GERADO AUTOMATICAMENTE por scripts/ai-context/gerar.mjs — não editar à mão; será sobrescrito.
Publicado em `docs/contexto/codigo/` na branch `contexto` (gerada, nunca abra PR dela) a cada push em `main` e a cada 10 minutos pelo workflow `contexto.yml`; índice único das três fontes em `docs/contexto/00-INDEX.md`. Gere local com `node scripts/ai-context/gerar.mjs`. Commit-base: `421accd10aa5f638823c1b38452864a135a7b7ed` (2026-12-31T11:55:44-03:00).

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
- linguagens: TypeScript (701), SQL (181), Markdown (82), JavaScript (23), JSON (17), YAML (8), Python (5), Shell (4)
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
| arquivos_total | 1034 |
| arquivos_codigo | 728 |
| linhas_codigo | 106480 |
| rotas | 35 |
| rotas_http_backend | 0 |
| vistas_por_id | 0 |
| itens_menu | 24 |
| modulos | 54 |
| componentes | 330 |
| hooks | 110 |
| edge_functions | 15 |
| tabelas | 131 |
| migrations | 181 |
| cron_jobs | 10 |
| testes | 173 |
| workflows | 6 |
| scripts | 15 |
| docs_md | 82 |

## Onde ficam as coisas
- telas: src/pages (33)
- componentes: src/components (236), src/pages (90), src/hooks (3)
- hooks: src/hooks (86), src/components (14), src/pages (10)
- servicos_logica: src/lib (29), src/integrations (3), scripts/regras_negocio (2)
- testes: co-localizado (*.test) (104), co-localizado (__tests__) (48), outro (21)
- edge_functions: supabase/functions
- migrations: supabase/migrations
- scripts: scripts/ci (5), scripts/regras_negocio (3), scripts/ai-context (1)
- docs: docs (8), (raiz) (5)
- nomenclatura: {"componentes":"PascalCase (88%)","hooks":"use + PascalCase","servicos":"camelCase (92%)","edge_functions":"kebab-case (100%)","tabelas":"snake_case (85%)"}
- instruções para agentes no repo: AGENTS.md, CLAUDE.md

## Módulos (menu → domínio)
| módulo | itens de menu | telas/rotas | arquivos | hooks locais | edges | tabelas |
|---|---|---|---|---|---|---|
| components/audit | 0 | 0 | 39 | 26 | 0 | 5 |
| components/charts | 0 | 0 | 12 | 10 | 0 | 5 |
| components/clima | 0 | 0 | 26 | 36 | 2 | 18 |
| components/configuracoes | 0 | 0 | 7 | 32 | 2 | 11 |
| components/dashboard | 0 | 0 | 6 | 13 | 0 | 15 |
| components/evaluation | 0 | 0 | 6 | 11 | 0 | 7 |
| components/layout | 0 | 0 | 32 | 28 | 0 | 10 |
| components/objectives | 0 | 0 | 5 | 7 | 0 | 5 |
| components/oneonone | 0 | 0 | 12 | 6 | 0 | 3 |
| components/pdi | 0 | 0 | 7 | 9 | 0 | 4 |
| components/pinned | 0 | 0 | 14 | 13 | 0 | 7 |
| components/ponto | 0 | 0 | 27 | 19 | 1 | 10 |
| components/reports | 0 | 0 | 7 | 6 | 0 | 5 |
| components/succession | 0 | 0 | 5 | 2 | 0 | 6 |
| components/trainings | 0 | 0 | 8 | 8 | 0 | 6 |
| components/ui | 0 | 0 | 40 | 3 | 0 | 0 |
| hooks | 0 | 0 | 81 | 116 | 2 | 69 |
| hooks/pinned | 0 | 0 | 5 | 1 | 0 | 1 |
| hooks/ponto | 0 | 0 | 9 | 17 | 0 | 8 |
| lib | 0 | 0 | 18 | 10 | 0 | 5 |
| lib/ponto | 0 | 0 | 9 | 12 | 0 | 6 |
| pages | 23 | 35 | 33 | 154 | 5 | 80 |
| pages/avaliacao | 0 | 0 | 10 | 16 | 0 | 12 |
| pages/dashboard | 0 | 0 | 7 | 11 | 0 | 13 |
| pages/notificacoes | 0 | 0 | 11 | 7 | 0 | 3 |
| pages/notificacoes-historico | 0 | 0 | 6 | 1 | 0 | 2 |
| pages/pinned-searches | 0 | 0 | 6 | 15 | 0 | 7 |
| pages/ponto | 0 | 0 | 13 | 21 | 1 | 10 |
| pages/status | 0 | 0 | 9 | 5 | 0 | 0 |
| pages/treinamentos | 0 | 0 | 12 | 10 | 0 | 11 |
| pages/treinamentos-visao-geral | 0 | 0 | 9 | 10 | 0 | 6 |

## Rotas (url → arquivo)
- `/` [tela] → src/pages/Dashboard.tsx (protegida)
- `/*` [tela] → src/pages/NotFound.tsx
- `/admin/feature-flags` [tela] → src/pages/AdminFeatureFlags.tsx (protegida)
- `/admin/integracoes` [tela] → src/pages/AdminIntegracoes.tsx (protegida)
- `/admin/relatorios/:code` [tela] → src/pages/ReportRunner.tsx (protegida)
- `/agenda` [tela] → src/pages/Agenda.tsx (protegida)
- `/ajuda/realtime` [tela] → src/pages/AjudaRealtime.tsx (protegida)
- `/analytics` [tela] → src/pages/PeopleAnalytics.tsx (protegida)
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
- hosts mais citados: ai.gateway.lovable.dev, api.resend.com, multiplique-se.com, x.supabase.co
- webhooks recebidos: migrate-helper
- env de integração (só nomes): CRON_SECRET, LOVABLE_API_KEY, RESEND_API_KEY

## Permissões / papéis
- papéis no código: admin (58), alert (32), status (20), gestor (11), group (9), img (6), article (4), button (4), user (4), colaborador (3), system (3), columnheader (2), combobox (2), dialog (2), gridcell (2), list (2), navigation (2), region (2), row (2), rowheader (2), textbox (2), Papel (1), grid (1), main (1), menuitemradio (1), progressbar (1), radio (1), radiogroup (1), search (1), searchbox (1), toolbar (1)
- enums de papel: app_role: admin|gestor|colaborador
- guards: src/components/auth/ProtectedRoute.tsx · rotas protegidas: 33 · públicas: /*, /reset-password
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
- env_usadas_nao_declaradas: 4 — ex.: DEV, TZ, VITE_SUPABASE_PUBLISHABLE_KEY
- ciclos_de_import: 0
- possiveis_segredos_no_codigo: 0

## Grafo de código (graphify)
- 6638 nós · 16870 arestas · 489 comunidades · grafo do commit `421accd1`
- comunidades maiores: Communities (489 total, 159 thin omitted) (331), react (162), lucide-react (155), App.tsx (132), cn (114), CronJobsTab.tsx (109), snapshot.py (108), useAuth (106), vitest (102), ponto/PontoHistoryTable.tsx (92), gerar.mjs (81), generate.py (71)
- símbolos mais chamados: cn() (src/lib/utils.ts), useAuth() (src/hooks/useAuth.tsx), q() (scripts/supabase_snapshot/snapshot.py), useAnnounce() (src/hooks/useAnnounce.ts), parseLocalDate() (src/lib/dates.ts), toLocalDateString() (src/lib/dates.ts), .collect() (scripts/supabase_snapshot/test_snapshot.py), excluded_sql() (scripts/supabase_snapshot/snapshot.py), formatLocalDateBR() (src/lib/dates.ts), asArray() (src/lib/rpc.ts), .metadata() (scripts/supabase_snapshot/test_snapshot.py), header() (scripts/regras_negocio/generate.py)
- consulta local: `graphify query "<pergunta>"`, `graphify path "<A>" "<B>"`, `graphify explain "<X>"`

## Hotspots (arquivos mais alterados, 90 dias)
- src/integrations/supabase/types.ts (9)
- docs/plano-execucao-2026-12-25/plano_200_etapas.csv (7)
- src/pages/Clima.tsx (7)
- AGENTS.md (5)
- src/components/clima/index.ts (5)
- .github/workflows/contexto.yml (4)
- src/components/ponto/HoursBankCard.tsx (4)
- docs/agentes/banco.md (3)
- docs/agentes/contexto-ia.md (3)
- docs/agentes/github-ci.md (3)
- docs/agentes/mapa-repo.md (3)
- docs/agentes/regras-dominio.md (3)
- package-lock.json (3)
- package.json (3)
- scripts/ci/types-drift.unit.mjs (3)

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
- `README.md` — RH360 — Ecossistema de Gestão de Pessoas (172 linhas)
- `docs/a11y-assertive-announces.md` — Padrão de announces assertivos em mutações (RH) (159 linhas)
- `docs/architecture.md` — Arquitetura do Sistema RH360 (65 linhas)
- `docs/onboarding.md` — Guia de Onboarding para Desenvolvedores (34 linhas)
- `docs/qa-cmdk-sync-two-tabs.md` — Guia de teste manual — Indicador de sincronização do Cmd+K em duas abas (147 linhas)
- `docs/repro-radar-axes.md` — Repro — Recharts Radar invariant (`angleAxisId` / `radiusAxisId`) (60 linhas)
- `docs/rpcs.md` — Dicionário de Funções SQL (RPCs) (21 linhas)
- `docs/runbook-restore.md` — Runbook: Recuperação de Dados (Restore) (28 linhas)
- `docs/slo.md` — SLO (Service Level Objectives) — RH360 (38 linhas)
- subpastas de docs/: docs/plano-execucao-2026-12-25 (33), docs/estado (12), docs/agentes (7), docs/contexto (6), docs/adr (3)
- CHANGELOG topo: [Unreleased]

## Últimos commits
- 2026-12-31 `421accd` fix(lint): seletor real de data em UTC e baseline regerado (E060) (#116)
- 2026-12-31 `327ba6c` fix(auditoria): remove simulação de perfil inexistente e ativa botão Ver no histórico de EXPLAIN (#118)
- 2026-12-31 `929b1af` chore(plano): marcar etapas E044-E048, E058 e E059 como concluidas (#117)
- 2026-12-31 `0cc8a3b` feat(oneonone): listar reunioes 1:1 fora do horario da grade (E048) (#114)
- 2026-12-31 `8b51876` fix(export): usa data local, nao UTC, nos nomes de arquivo e no ponto (#115)
- 2026-12-31 `1b0b0b1` feat(oneonone): clique na agenda abre e rola ate a reuniao (#113)
- 2026-12-31 `b66e1ec` fix(relatorio): aplicar periodo selecionado e avisar truncamento no relatorio de desenvolvimento (#112)
- 2026-12-31 `bc0a940` chore(docs): registrar PRs 108, 109 e 110 no plano de 200 etapas (#111)
- 2026-12-31 `0e97080` feat(ponto): avisar quando uma lista exibida foi cortada (E043) (#110)
- 2026-12-31 `efa3c92` fix(ponto): calcular historico e banco de horas sobre o periodo inteiro (E042) (#109)
- 2026-12-31 `cf49f7b` fix(ponto): exibir falha da lista de execucoes na comparacao de limpeza (#108)
- 2026-12-31 `add4521` chore: marcar no plano as 17 etapas ja entregues entre #91 e #106 (#107)
- 2026-12-31 `45e9ec9` fix: feriados visíveis no banco de horas e recarga confiável (E038/E039) (#106)
- 2026-12-31 `cf35261` fix(erros): expor falha de carga na busca global, no ranking e no PDI (#105)
- 2026-12-31 `32b18ae` fix(alertas): expor falha dos tipos e nao gravar payload cru no resumo (#104)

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
