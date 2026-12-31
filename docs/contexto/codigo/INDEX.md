# Contexto do projeto para agentes de IA

GERADO AUTOMATICAMENTE por scripts/ai-context/gerar.mjs — não editar à mão; será sobrescrito.
Publicado em `docs/contexto/codigo/` na branch `contexto` (gerada, nunca abra PR dela) a cada push em `main` e a cada 10 minutos pelo workflow `contexto.yml`; índice único das três fontes em `docs/contexto/00-INDEX.md`. Gere local com `node scripts/ai-context/gerar.mjs`. Commit-base: `85fe4bff6185c1b74fe5a802ae10fd72e8b89835` (2026-12-30T21:25:11-03:00).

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
- linguagens: TypeScript (685), SQL (173), Markdown (45), JavaScript (23), JSON (16), YAML (8), Python (5), Shell (4)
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
| arquivos_total | 971 |
| arquivos_codigo | 712 |
| linhas_codigo | 104079 |
| rotas | 35 |
| rotas_http_backend | 0 |
| vistas_por_id | 0 |
| itens_menu | 24 |
| modulos | 54 |
| componentes | 340 |
| hooks | 110 |
| edge_functions | 14 |
| tabelas | 130 |
| migrations | 173 |
| cron_jobs | 6 |
| testes | 149 |
| workflows | 6 |
| scripts | 15 |
| docs_md | 45 |

## Onde ficam as coisas
- telas: src/pages (33)
- componentes: src/components (246), src/pages (90), src/hooks (3)
- hooks: src/hooks (85), src/components (15), src/pages (10)
- servicos_logica: src/lib (28), src/integrations (3), scripts/regras_negocio (2)
- testes: co-localizado (*.test) (85), co-localizado (__tests__) (43), outro (21)
- edge_functions: supabase/functions
- migrations: supabase/migrations
- scripts: scripts/ci (5), scripts/regras_negocio (3), scripts/ai-context (1)
- docs: docs (8), (raiz) (5)
- nomenclatura: {"componentes":"PascalCase (84%)","hooks":"use + PascalCase","servicos":"camelCase (94%)","edge_functions":"kebab-case (100%)","tabelas":"snake_case (85%)"}
- instruções para agentes no repo: AGENTS.md, CLAUDE.md

## Módulos (menu → domínio)
| módulo | itens de menu | telas/rotas | arquivos | hooks locais | edges | tabelas |
|---|---|---|---|---|---|---|
| components/audit | 0 | 0 | 39 | 26 | 0 | 5 |
| components/charts | 0 | 0 | 12 | 10 | 0 | 5 |
| components/clima | 0 | 0 | 26 | 36 | 2 | 18 |
| components/configuracoes | 0 | 0 | 6 | 28 | 0 | 8 |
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
| hooks | 0 | 0 | 80 | 114 | 2 | 68 |
| hooks/pinned | 0 | 0 | 5 | 1 | 0 | 1 |
| hooks/ponto | 0 | 0 | 9 | 16 | 0 | 8 |
| lib | 0 | 0 | 17 | 10 | 0 | 5 |
| lib/ponto | 0 | 0 | 9 | 9 | 0 | 5 |
| pages | 23 | 35 | 33 | 150 | 3 | 77 |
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
- hosts mais citados: ai.gateway.lovable.dev, api.resend.com, multiplique-se.com, x.supabase.co
- webhooks recebidos: migrate-helper
- env de integração (só nomes): CRON_SECRET, LOVABLE_API_KEY, RESEND_API_KEY

## Permissões / papéis
- papéis no código: admin (43), alert (23), status (19), gestor (11), group (10), img (6), article (4), button (4), user (4), region (3), system (3), colaborador (2), columnheader (2), combobox (2), dialog (2), gridcell (2), list (2), navigation (2), row (2), rowheader (2), textbox (2), Papel (1), grid (1), link (1), main (1), menuitemradio (1), presentation (1), progressbar (1), radio (1), radiogroup (1), search (1), searchbox (1), separator (1), toolbar (1)
- enums de papel: app_role: admin|gestor|colaborador
- guards: src/components/auth/ProtectedRoute.tsx · rotas protegidas: 33 · públicas: /*, /reset-password
- feature flags: new-dashboard-v2, novo-inbox

## Alertas (baseline.json → alertas)
- rotas_sem_arquivo: 0
- componentes_ambiguos: 0
- menu_sem_destino: 1 — ex.: Multiplique-se -> https://multiplique-se.com
- edges_orfas: 8 — ex.: gdpr-delete-user, gdpr-export-user-data, notify-compensation-alerts
- edges_chamadas_sem_pasta: 0
- tabelas_sem_rls: 0
- tabelas_usadas_sem_definicao: 0
- tabelas_com_drift_migration_vs_types: 0
- rpcs_sem_definicao: 0
- componentes_orfaos: 14 — ex.: src/components/NavLink.tsx, src/components/ui/accordion.tsx, src/components/ui/breadcrumb.tsx
- componentes_com_nome_duplicado: 1 — ex.: SummaryGrid
- scripts_orfaos: 0
- env_usadas_nao_declaradas: 4 — ex.: DEV, TZ, VITE_SUPABASE_PUBLISHABLE_KEY
- ciclos_de_import: 0
- possiveis_segredos_no_codigo: 0

## Grafo de código (graphify)
- 5713 nós · 15654 arestas · 434 comunidades · grafo do commit `85fe4bff`
- comunidades maiores: react (150), lucide-react (145), App.tsx (132), snapshot.py (108), cn (93), vitest (92), ponto/PontoHistoryTable.tsx (92), react-router-dom (82), gerar.mjs (81), utils.ts (75), useAnnounce (74), parseLocalDate (71)
- símbolos mais chamados: cn() (src/lib/utils.ts), useAuth() (src/hooks/useAuth.tsx), q() (scripts/supabase_snapshot/snapshot.py), useAnnounce() (src/hooks/useAnnounce.ts), parseLocalDate() (src/lib/dates.ts), .collect() (scripts/supabase_snapshot/test_snapshot.py), excluded_sql() (scripts/supabase_snapshot/snapshot.py), asArray() (src/lib/rpc.ts), formatLocalDateBR() (src/lib/dates.ts), .metadata() (scripts/supabase_snapshot/test_snapshot.py), header() (scripts/regras_negocio/generate.py), uniq() (scripts/ai-context/gerar.mjs)
- consulta local: `graphify query "<pergunta>"`, `graphify path "<A>" "<B>"`, `graphify explain "<X>"`

## Hotspots (arquivos mais alterados, 90 dias)
- src/integrations/supabase/types.ts (7)
- src/pages/Clima.tsx (6)
- AGENTS.md (5)
- src/components/clima/index.ts (5)
- .github/workflows/contexto.yml (4)
- docs/agentes/banco.md (3)
- docs/agentes/contexto-ia.md (3)
- docs/agentes/github-ci.md (3)
- docs/agentes/mapa-repo.md (3)
- docs/agentes/regras-dominio.md (3)
- package-lock.json (3)
- package.json (3)
- scripts/ci/types-drift.unit.mjs (3)
- src/components/clima/ClimaMetricCard.tsx (3)
- src/components/clima/PillarsTab.tsx (3)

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
- subpastas de docs/: docs/estado (12), docs/agentes (7), docs/adr (3), docs/contexto (2)
- CHANGELOG topo: [Unreleased]

## Últimos commits
- 2026-12-30 `85fe4bf` fix(infra): guard do contexto/ nao pode abortar por causa da palavra service_role (#77)
- 2026-12-30 `1007f3b` chore: remover cache local da ferramenta do versionamento (#76)
- 2026-12-30 `f8813b7` fix(deps): forcar dompurify 3.5.2 e lodash 4.18.1 via overrides (#74)
- 2026-12-30 `18bc681` feat(flags): ligar useFeatureFlag ao Dashboard e criar tela admin (#75)
- 2026-12-30 `730d68e` fix(infra): cron das notificacoes apontava para o projeto Supabase errado (#70)
- 2026-12-30 `9f9a444` feat(ui): eliminar tamanhos de fonte abaixo de 12px (#73)
- 2026-12-30 `187ea8f` perf(build): carregar jsPDF sob demanda e remover manualChunks (#72)
- 2026-12-30 `9d7e9d3` feat(ui): escala tipografica semantica do dashboard de clima (#71)
- 2026-12-30 `c0f1b0c` fix(seo): restaurar noindex, CSP dura, og-cover próprio e bloqueio de crawlers (#69)
- 2026-12-30 `17059af` docs(agentes): alinhar os 6 guias com o estado real do repo (#68)
- 2026-12-30 `09ee252` fix(ai_insights): indice unico com NULLS NOT DISTINCT para o cache deduplicar (#64)
- 2026-12-30 `8d3cf84` fix(storage): policy e bucket do avatar versionados + upload por usuario (#66)
- 2026-12-30 `e343eea` chore(ci): consolidar workflows em npm e adicionar typecheck real (#67)
- 2026-12-30 `57f521e` feat(clima): abas de risco de engajamento e score de liderança (Etapa G) (#60)
- 2026-12-30 `e3f5967` fix(contexto): autentica o fetch da branch `contexto` — repo privado deixava o workflow quebrado (#38)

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
