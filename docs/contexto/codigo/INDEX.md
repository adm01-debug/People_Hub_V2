# Contexto do projeto para agentes de IA

GERADO AUTOMATICAMENTE por scripts/ai-context/gerar.mjs — não editar à mão; será sobrescrito.
Publicado em `docs/contexto/codigo/` na branch `contexto` (gerada, nunca abra PR dela) a cada push em `main` e a cada 10 minutos pelo workflow `contexto.yml`; índice único das três fontes em `docs/contexto/00-INDEX.md`. Gere local com `node scripts/ai-context/gerar.mjs`. Commit-base: `f9109ea123535b619a18d9fa31b0ca2fcd3e3cda` (2026-12-30T12:16:09-03:00).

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
- linguagens: TypeScript (664), SQL (166), Markdown (44), JavaScript (17), JSON (14), YAML (7), Python (5), Shell (4)
- linguagem_principal: TypeScript
- framework: React
- backend_http: n/d
- bundler: Vite
- roteador: react-router
- banco: Supabase
- testes: vitest
- ui: tailwind, radix/shadcn
- estado: react-query
- gerenciador_pacotes: bun
- node: n/d
- python: n/d
- deploy: n/d
- monorepo: n/d
- pastas_fonte: src

## Números
| item | qtd |
|---|---|
| arquivos_total | 934 |
| arquivos_codigo | 685 |
| linhas_codigo | 97060 |
| rotas | 34 |
| rotas_http_backend | 12 |
| vistas_por_id | 0 |
| itens_menu | 24 |
| modulos | 54 |
| componentes | 329 |
| hooks | 108 |
| edge_functions | 13 |
| tabelas | 124 |
| migrations | 166 |
| cron_jobs | 6 |
| testes | 140 |
| workflows | 5 |
| scripts | 13 |
| docs_md | 44 |

## Onde ficam as coisas
- telas: src/pages (32)
- componentes: src/components (236), src/pages (89), src/hooks (3)
- hooks: src/hooks (82), src/components (15), src/pages (10)
- servicos_logica: src/lib (28), src/integrations (3), scripts/regras_negocio (2)
- testes: co-localizado (*.test) (81), co-localizado (__tests__) (41), outro (18)
- edge_functions: supabase/functions
- migrations: supabase/migrations
- scripts: scripts/ci (3), scripts/regras_negocio (3), scripts/ai-context (2)
- docs: docs (8), (raiz) (5)
- nomenclatura: {"componentes":"PascalCase (84%)","hooks":"use + PascalCase","servicos":"camelCase (94%)","edge_functions":"kebab-case (100%)","tabelas":"snake_case (84%)"}
- instruções para agentes no repo: AGENTS.md, CLAUDE.md

## Módulos (menu → domínio)
| módulo | itens de menu | telas/rotas | arquivos | hooks locais | edges | tabelas |
|---|---|---|---|---|---|---|
| components/audit | 0 | 0 | 39 | 26 | 0 | 5 |
| components/charts | 0 | 0 | 12 | 10 | 0 | 5 |
| components/clima | 0 | 0 | 15 | 15 | 1 | 7 |
| components/configuracoes | 0 | 0 | 6 | 28 | 0 | 9 |
| components/dashboard | 0 | 0 | 6 | 13 | 0 | 15 |
| components/evaluation | 0 | 0 | 6 | 11 | 0 | 7 |
| components/layout | 0 | 0 | 32 | 26 | 0 | 8 |
| components/objectives | 0 | 0 | 5 | 7 | 0 | 5 |
| components/oneonone | 0 | 0 | 11 | 6 | 0 | 3 |
| components/pdi | 0 | 0 | 7 | 9 | 0 | 4 |
| components/pinned | 0 | 0 | 14 | 13 | 0 | 7 |
| components/ponto | 0 | 0 | 26 | 19 | 1 | 10 |
| components/reports | 0 | 0 | 7 | 6 | 0 | 5 |
| components/succession | 0 | 0 | 5 | 2 | 0 | 6 |
| components/trainings | 0 | 0 | 8 | 8 | 0 | 6 |
| components/ui | 0 | 0 | 53 | 5 | 0 | 0 |
| hooks | 0 | 0 | 77 | 101 | 1 | 63 |
| hooks/pinned | 0 | 0 | 5 | 1 | 0 | 1 |
| hooks/ponto | 0 | 0 | 9 | 16 | 0 | 8 |
| lib | 0 | 0 | 17 | 9 | 0 | 5 |
| lib/ponto | 0 | 0 | 9 | 9 | 0 | 5 |
| pages | 15 | 34 | 32 | 136 | 2 | 72 |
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
- `GET /{t}` → scripts/ai-context/cenarios.mjs
- `GET /a` → scripts/ai-context/cenarios.mjs
- `GET /a` → scripts/ai-context/cenarios.mjs
- `POST /b` → scripts/ai-context/cenarios.mjs
- `POST /b` → scripts/ai-context/cenarios.mjs
- `DELETE /c` → scripts/ai-context/cenarios.mjs
- `PUT /d` → scripts/ai-context/cenarios.mjs
- `GET /items` → scripts/ai-context/gerar.unit.mjs
- `GET /u` → scripts/ai-context/cenarios.mjs
- `GET /users` → scripts/ai-context/cenarios.mjs
- `POST /users/:id` → scripts/ai-context/cenarios.mjs
- `GET /x` → scripts/ai-context/cenarios.mjs

## Vistas por id (menu/ViewRouter → arquivo)
- (nenhum)

## Edge functions
- `analyze-sentiment` — tabelas: -; chamada por 1 arquivo(s) do front
- `gdpr-delete-user` — tabelas: -; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `gdpr-export-user-data` — tabelas: evaluations, feedbacks, objectives, profiles; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `migrate-helper` (verify_jwt=false) — tabelas: -; chamada por 0 arquivo(s) do front
- `notify-compensation-alerts` — tabelas: compensation_alert_log, profiles, time_configurations, time_entries; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `notify-cron-failures` — tabelas: notifications, user_roles; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `notify-one-on-one-reminders` — tabelas: one_on_ones, profiles; chamada por 0 arquivo(s) do front, por SQL/cron
- `notify-sensitive-action-bursts` — tabelas: security_alert_settings; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `notify-training-deadlines` — tabelas: notifications, profiles, training_enrollments, trainings, user_roles; chamada por 0 arquivo(s) do front, por SQL/cron
- `ponto-insights` — tabelas: -; chamada por 1 arquivo(s) do front
- `ponto-reminders` — tabelas: absences, holidays, notifications, time_configurations, time_entries; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `public-api` — tabelas: api_audit_log, departments, profiles, vacancies; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `send-email` — tabelas: email_templates; chamada por 0 arquivo(s) do front — **ÓRFÃ**

## Cron jobs (pg_cron / vercel)
- `check-cleanup-staleness-hourly` 0 * * * * (20260712212703_808a372f-e742-41e9-b7ef-a9451d849fbf.sql)
- `cleanup-notification-rate-limits` */10 * * * * (20260420171042_c4043c5b-3c84-4e50-b992-f9a461a57411.sql)
- `cleanup-rate-limits-every-15min` */15 * * * * (20260712212750_f23eb44b-c268-4ab6-af6a-84f35c231398.sql)
- `generate-pulse-occurrences-daily` 15 6 * * * (20261229184500_3f7a91c2-5e14-4b8d-9a06-2c7d4e8f1b53.sql)
- `notify-one-on-one-reminders-hourly` 0 * * * * → edge notify-one-on-one-reminders (20260422111634_14cf3e7e-d0b6-4591-95e9-be0289f1c2e5.sql)
- `notify-training-deadlines-daily` 0 12 * * * → edge notify-training-deadlines (20260422111634_14cf3e7e-d0b6-4591-95e9-be0289f1c2e5.sql)

## Integrações externas
- SDKs: Supabase, react-query, zod
- hosts mais citados: ai.gateway.lovable.dev, api.resend.com, multiplique-se.com, x.supabase.co, api.x.com
- webhooks recebidos: migrate-helper
- env de integração (só nomes): CRON_SECRET, LOVABLE_API_KEY, RESEND_API_KEY

## Permissões / papéis
- papéis no código: admin (43), alert (20), status (19), gestor (10), group (10), img (5), article (4), button (4), region (3), user (3), colaborador (2), columnheader (2), combobox (2), dialog (2), gridcell (2), list (2), navigation (2), row (2), rowheader (2), system (2), textbox (2), Papel (1), agent (1), grid (1), link (1), main (1), menuitemradio (1), presentation (1), progressbar (1), radio (1), radiogroup (1), search (1), searchbox (1), separator (1), sup (1), toolbar (1)
- enums de papel: app_role: admin|gestor|colaborador
- guards: src/components/auth/ProtectedRoute.tsx · rotas protegidas: 32 · públicas: /*, /reset-password
- feature flags: FEATURE_X, nova-tela, novo-inbox

## Alertas (baseline.json → alertas)
- rotas_sem_arquivo: 0
- componentes_ambiguos: 0
- menu_sem_destino: 9 — ex.: 1:1 -> /one-on-one, Avaliação de Desempenho -> /avaliacao, Configurações -> /configuracoes
- edges_orfas: 8 — ex.: gdpr-delete-user, gdpr-export-user-data, notify-compensation-alerts
- edges_chamadas_sem_pasta: 0
- tabelas_sem_rls: 8 — ex.: employee_addresses, employee_dependents, employee_documents
- tabelas_usadas_sem_definicao: 1 — ex.: avatars
- tabelas_com_drift_migration_vs_types: 3 — ex.: email_configurations, feature_flags, i18n_translations
- rpcs_sem_definicao: 0
- componentes_orfaos: 14 — ex.: src/components/NavLink.tsx, src/components/ui/accordion.tsx, src/components/ui/breadcrumb.tsx
- componentes_com_nome_duplicado: 1 — ex.: SummaryGrid
- scripts_orfaos: 0
- env_usadas_nao_declaradas: 4 — ex.: DEV, TZ, VITE_SUPABASE_PUBLISHABLE_KEY
- ciclos_de_import: 0
- possiveis_segredos_no_codigo: 1 — ex.: scripts/ai-context/cenarios.mjs:102

## Grafo de código (graphify)
- 5391 nós · 14740 arestas · 418 comunidades · grafo do commit `f9109ea1`
- comunidades maiores: snapshot.py (102), lucide-react (94), cn (93), gerar.mjs (81), vitest (81), MeuPerfil.tsx (81), CronJobsTab.tsx (76), generate.py (73), useTrainings.ts (72), react-router-dom (70), usePinnedSearches.ts (68), dependencies (66)
- símbolos mais chamados: cn() (src/lib/utils.ts), useAuth() (src/hooks/useAuth.tsx), q() (scripts/supabase_snapshot/snapshot.py), useAnnounce() (src/hooks/useAnnounce.ts), parseLocalDate() (src/lib/dates.ts), .collect() (scripts/supabase_snapshot/test_snapshot.py), excluded_sql() (scripts/supabase_snapshot/snapshot.py), formatLocalDateBR() (src/lib/dates.ts), .metadata() (scripts/supabase_snapshot/test_snapshot.py), asArray() (src/lib/rpc.ts), header() (scripts/regras_negocio/generate.py), uniq() (scripts/ai-context/gerar.mjs)
- consulta local: `graphify query "<pergunta>"`, `graphify path "<A>" "<B>"`, `graphify explain "<X>"`

## Hotspots (arquivos mais alterados, 90 dias)
- AGENTS.md (4)
- .github/workflows/types-sync.yml (2)
- docs/agentes/banco.md (2)
- docs/agentes/github-ci.md (2)
- docs/agentes/mapa-repo.md (2)
- docs/agentes/regras-dominio.md (2)
- scripts/ci/types-drift.mjs (2)
- scripts/ci/types-drift.unit.mjs (2)
- src/components/configuracoes/SecurityTab.tsx (2)
- src/integrations/supabase/types.ts (2)
- src/pages/AdminIntegracoes.tsx (2)
- supabase/functions/notify-sensitive-action-bursts/index.ts (2)
- .claude/ecc-tools.json (1)
- .claude/homunculus/instincts/inherited/people-hub-v2-instincts.yaml (1)
- .claude/hooks/session-start.sh (1)

## Workflows
- `a11y.yml` — Accessibility Tests (pull_request, push)
- `ci.yml` — CI (pull_request, push)
- `contexto.yml` — Contexto para agentes de IA (10 min) (push, schedule, workflow_dispatch; cron 7-59/10 * * * *)
- `regressions.yml` — Route + Smoke Regressions (pull_request, push, workflow_dispatch)
- `types-sync.yml` — types-sync (pull_request, push, schedule, workflow_dispatch; cron 49 5 * * 1)

## Scripts npm
- `dev`: `vite`
- `build`: `vite build`
- `build:dev`: `vite build --mode development`
- `lint`: `eslint .`
- `format`: `prettier --write "src/**/*.{ts,tsx,css,md}"`
- `preview`: `vite preview`
- `test`: `vitest run`
- `test:coverage`: `vitest run --coverage`
- `prepare`: `husky`

## Documentos (raiz e docs/)
- `AGENTS.md` — AGENTS.md — People Hub V2 (RH360) (133 linhas)
- `CHANGELOG.md` — Changelog (70 linhas)
- `CLAUDE.md` (2 linhas)
- `ESTADO_ATUAL.md` — ESTADO ATUAL — RH360 (468 linhas)
- `README.md` — RH360 — Ecossistema de Gestão de Pessoas (172 linhas)
- `docs/a11y-assertive-announces.md` — Padrão de announces assertivos em mutações (RH) (159 linhas)
- `docs/architecture.md` — Arquitetura do Sistema RH360 (65 linhas)
- `docs/onboarding.md` — Guia de Onboarding para Desenvolvedores (34 linhas)
- `docs/qa-cmdk-sync-two-tabs.md` — Guia de teste manual — Indicador de sincronização do Cmd+K em duas abas (147 linhas)
- `docs/repro-radar-axes.md` — Repro — Recharts Radar invariant (`angleAxisId` / `radiusAxisId`) (60 linhas)
- `docs/rpcs.md` — Dicionário de Funções SQL (RPCs) (21 linhas)
- `docs/runbook-restore.md` — Runbook: Recuperação de Dados (Restore) (28 linhas)
- `docs/slo.md` — SLO (Service Level Objectives) — RH360 (33 linhas)
- subpastas de docs/: docs/estado (12), docs/agentes (7), docs/adr (3), docs/contexto (2)
- CHANGELOG topo: [Unreleased]

## Últimos commits
- 2026-12-30 `f9109ea` feat(clima): aba Pesquisa continua com tendencia do pulso (Etapa B) (#41)
- 2026-12-30 `2d36db8` feat(clima): conclui o construtor de enquetes da etapa C (#49)
- 2026-12-30 `03acb11` fix(ci): alinhar gates de regressao com a regra canonica e Node 20+ (#44)
- 2026-12-30 `8bf4181` fix(hardening): corrigir api publica, autorizacao de burst e completar MFA (#47)
- 2026-12-30 `8351a54` fix(ponto): usar a meta diária de time_configurations no heatmap da equipe (#46)
- 2026-12-30 `0779cef` fix(hardening): remover bypass de papel e dados ficticios no Ponto e na carreira (#45)
- 2026-12-30 `1237655` fix(router): remove prop future extinta no react-router 7 (#43)
- 2026-12-29 `c27fd23` fix(a11y): corrige roles ARIA do skeleton e da agenda semanal (#42)
- 2026-12-08 `03d8d49` Merge pull request #36 from adm01-debug/claude/feat-types-sync-261108-2250
- 2026-11-08 `d9886ff` fix(lint): elimina os 35 erros de eslint herdados da main
- 2026-11-08 `304853e` docs(agentes): corrige números e fatos achados na auditoria adversarial (#39)
- 2026-11-08 `c94cb71` fix(types): tira a circularidade do guard e compara valor de enum e RPC
- 2026-11-08 `bcef29d` feat(types): guard de drift entre migrations e types.ts com PR de sincronizacao
- 2026-11-08 `0251655` feat(contexto): publica estado real do repo na branch contexto a cada 10 min (#35)
- 2026-11-08 `cf67584` fix(deps): resincroniza package-lock.json com o package.json (#33)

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
