# 06 — Bibliotecas, Integrações e Configuração

## Resumo

Auditoria por medição direta (grep/sed/git) do escopo `src/lib/` (27 arquivos não-teste,
2.904 linhas — confirmado por `find src/lib -name "*.ts" ! -name "*.test.ts" ! -path "*__tests__*" | wc -l`),
`src/schemas/` (1 arquivo, 44 linhas), `src/integrations/supabase/client.ts`,
`src/integrations/lovable/index.ts`, o contrato gerado `src/integrations/supabase/types.ts`
(7.752 linhas) e os arquivos de configuração da raiz.

Achados principais:

1. **`.env` está versionado no Git** (`git ls-files .env` → `.env`, exit 0) e o `.gitignore`
   **não** contém entrada para `.env` (só `*.local`). Achado de segurança — detalhado em (C).
2. O contrato declarado em `types.ts` expõe **121 tabelas / 19 views / 70 funções / 13 enums**
   no schema `public`. Este número é a *declaração do repositório*; **não é evidência de que
   esses objetos existam no banco** — não houve acesso a runtime.
3. **2 módulos sem consumidor de produção**: `src/schemas/index.ts` (⬛ MORTO, zero referências
   em todo o repo) e `src/lib/evaluation/stateMachine.ts` (🟨 PARCIAL, consumido apenas pelo
   próprio teste co-locado).
4. **Duplicação real**: `csvEscape` existe em `src/lib/csv.ts:10` e reimplementado em
   `src/pages/notificacoes-historico/helpers.ts:9`, com regex divergente.
5. `client.ts` usa variáveis de ambiente (não hardcoded), mas **sem validação/fallback** —
   ver (C).

---

## A) Contrato de dados declarado em `types.ts`

Fonte: `src/integrations/supabase/types.ts`. Estrutura medida:
`Database.public.Tables` linhas 16–6449, `Views` 6450–6922, `Functions` 6923–7584,
`Enums` 7585–7604, `CompositeTypes` 7605–7607 (vazio: `[_ in never]: never`).

Método de extração (não leitura sequencial): recorte por `sed -n` de cada bloco +
`grep -oE "^      [A-Za-z_][A-Za-z0-9_]*:"` (chaves com indentação de 6 espaços = nomes de
objeto) + `sort -u`. A primeira passagem com o padrão `: \{` perdeu 1 função
(`get_security_audit_log`, declarada como sobrecarga em linha própria sem `{`); o padrão
final `:` a captura — a lista abaixo já está corrigida.

Além de `public`, o tipo declara apenas `__InternalSupabase` (linhas 12–14,
`PostgrestVersion: "14.5"`), que não é um schema de banco.

### Contagens (tabelas / views / funções / enums)

| Bloco | Linhas em `types.ts` | Contagem (sem duplicatas) |
|---|---|---|
| `Tables:` | 16–6449 | **121** |
| `Views:` | 6450–6922 | **19** |
| `Functions:` | 6923–7584 | **70** |
| `Enums:` | 7585–7604 | **13** |
| `CompositeTypes:` | 7605–7607 | 0 (bloco vazio) |

### Lista de tabelas

121 nomes:

`absences`, `api_audit_log`, `api_tokens`, `asset_assignments`, `assets`, `benefits`,
`calibration_items`, `calibration_participants`, `calibration_sessions`,
`candidate_applications`, `candidates`, `career_paths`, `career_steps`,
`cleanup_explain_log`, `cleanup_run_log`, `climate_surveys`, `company_values`,
`compensation_alert_log`, `competencies`, `cycle_competencies`, `departments`,
`disciplinary_records`, `document_acknowledgments`, `email_configurations`,
`email_templates`, `employee_addresses`, `employee_dependents`, `employee_documents`,
`employee_education`, `employee_emergency_contacts`, `employee_languages`,
`employee_onboarding`, `employee_onboarding_tasks`, `employee_skills`,
`employee_work_experience`, `employee_work_shifts`, `employment_statuses`,
`engagement_factors`, `engagement_pillars`, `evaluation_cycles`, `evaluation_ratings`,
`evaluations`, `feature_flags`, `feedback_reactions`, `feedbacks`, `holidays`,
`i18n_languages`, `i18n_translations`, `interview_feedback`, `interviews`, `job_titles`,
`key_result_updates`, `key_results`, `languages_catalog`, `learning_badges`,
`learning_path_enrollments`, `learning_path_items`, `learning_paths`, `learning_points_log`,
`leave_approvals`, `leave_entitlements`, `leave_request_comments`, `leave_request_days`,
`leave_types`, `locations`, `nine_box_configs`, `nine_box_placements`,
`notification_rate_limit_hits`, `notification_rate_limits`, `notifications`, `objectives`,
`onboarding_checklists`, `onboarding_tasks`, `one_on_one_actions`, `one_on_one_topics`,
`one_on_ones`, `organization_documents`, `pay_grades`, `payroll_records`, `pdi_actions`,
`pdi_plans`, `profiles`, `recognition_reactions`, `recognitions`, `report_definitions`,
`report_executions`, `security_alert_last_fired`, `security_alert_settings`,
`security_audit_log`, `skills_catalog`, `succession_candidates`, `succession_plans`,
`survey_participants`, `survey_questions`, `survey_responses`, `talent_pool_members`,
`talent_pools`, `time_adjustments`, `time_configurations`, `time_entries`, `time_records`,
`training_enrollments`, `training_reviews`, `trainings`, `transportation_vouchers`,
`user_career_progress`, `user_pinned_searches`, `user_preferences`, `user_roles`,
`user_view_preferences`, `vacancies`, `vacation_records`, `variable_compensation`,
`webhook_deliveries`, `webhook_subscriptions`, `work_shifts`, `workflow_definitions`,
`workflow_history`, `workflow_instances`, `workflow_states`, `workflow_transitions`

> Observação para o comparador de migrations: existem **dois** nomes muito próximos —
> `time_entries` e `time_records`. Ambos estão declarados; não presuma que um é typo do outro.

### Lista de views

19 nomes:

`public_profiles`, `v_ajustes_ponto_por_status`, `v_ativos_por_colaborador`,
`v_ausencias_calendar`, `v_ausencias_mensal`, `v_ausencias_por_colaborador`,
`v_ausencias_por_status`, `v_avaliacoes_por_ciclo`, `v_clima_por_pesquisa`,
`v_feedbacks_por_periodo`, `v_headcount_por_departamento`, `v_okr_progresso`,
`v_onboarding_progresso`, `v_one_on_ones_por_gestor`, `v_pdi_progresso`,
`v_ponto_horas_trabalhadas`, `v_recrutamento_pipeline`,
`v_treinamentos_conclusao_por_area`, `v_treinamentos_por_status`

> `public_profiles` é a única view sem prefixo `v_`. Isso importa porque
> `src/lib/reportQuery.ts:24` define `SAFE_VIEW_RE = /^v_[a-z0-9_]{1,60}$/` — ou seja,
> `public_profiles` **nunca** poderá ser usada como fonte de um relatório dinâmico,
> por construção da allowlist.

### Lista de funções (RPCs)

70 nomes:

`_cleanup_index_created_at`, `_cleanup_job_id`, `analyze_hot_tables`,
`cancel_leave_request`, `check_cleanup_staleness`, `cleanup_notification_rate_limits`,
`compare_cleanup_duration_around_index`, `create_api_token`, `decide_leave_approval`,
`enqueue_webhook`, `explain_cleanup_rate_limits`, `generate_cycle_assignments`,
`generate_due_pulse_occurrences`, `generate_pulse_occurrence`, `get_cleanup_explain_log`,
`get_cleanup_job_runs`, `get_cleanup_recent_runs`, `get_cleanup_run_log`,
`get_climate_enps_history`, `get_climate_heatmap`, `get_climate_metrics`,
`get_compensation_alerts_by_user`, `get_cron_failures_recent`, `get_cron_job_history`,
`get_cron_jobs_status`, `get_cron_run_details`, `get_current_shift`, `get_cycle_progress`,
`get_db_connections_stats`, `get_db_storage_stats`, `get_engagement_scores`,
`get_feedback_metrics`, `get_learning_leaderboard`, `get_my_competency_radar`,
`get_my_email`, `get_my_manager_id`, `get_nine_box_matrix`, `get_okr_metrics`,
`get_okr_periods`, `get_one_on_one_metrics`, `get_people_analytics`,
`get_rate_limit_hit_types`, `get_rate_limit_hits`, `get_rate_limit_hits_summary`,
`get_recent_sensitive_action_bursts`, `get_recognition_metrics`,
`get_security_audit_by_actor`, `get_security_audit_log`, `get_slow_queries`,
`get_survey_keyword_cloud`, `get_survey_text_responses`, `get_trainings_metrics`,
`get_user_email`, `get_weighted_scores`, `has_role`, `is_calibration_participant`,
`is_calibration_session_closed`, `is_manager_of`, `is_profile_related`,
`leave_balance_remaining`, `log_security_event`, `notify_sensitive_action_burst`,
`notify_user`, `replace_user_pinned`, `resend_compensation_alert`,
`run_cleanup_rate_limits_logged`, `start_employee_onboarding`, `submit_leave_request`,
`update_security_alert_settings`, `verify_api_token`

> Notas de forma (relevantes para diff com migrations):
> - `get_security_audit_log` está declarada como **sobrecarga** (linha própria, seguida de
>   união `| { Args...; Returns... }`) — as demais são objeto único inline ou multilinha.
> - `_cleanup_index_created_at` e `_cleanup_job_id` têm prefixo `_` (convenção de função
>   interna), mas estão expostas no tipo `public.Functions` como as demais.

### Lista de enums

13 nomes (valores conferidos em `types.ts:7586-7603` e replicados em
`export const Constants` a partir de `types.ts:7729`):

| Enum | Valores declarados |
|---|---|
| `app_role` | `admin`, `gestor`, `colaborador` |
| `cycle_status` | `draft`, `active`, `closed` |
| `enrollment_status` | `not_started`, `in_progress`, `completed` |
| `evaluation_status` | `pending`, `in_progress`, `submitted` |
| `evaluation_type` | `self`, `peer`, `manager`, `subordinate` |
| `feedback_type` | `praise`, `constructive`, `suggestion`, `request` |
| `meeting_status` | `scheduled`, `completed`, `cancelled` |
| `objective_scope` | `individual`, `team`, `company` |
| `objective_status` | `not_started`, `in_progress`, `at_risk`, `completed`, `cancelled` |
| `pdi_status` | `draft`, `active`, `completed`, `cancelled` |
| `question_type` | `scale`, `enps`, `text`, `multiple_choice` |
| `survey_status` | `draft`, `active`, `closed` |
| `training_type` | `course`, `trail`, `workshop`, `reading` |

---

## B) Utilitários de `src/lib` — tabela de evidência

Método de prova de consumidor: para cada módulo, `grep -rn` sobre `src/` e `scripts/` com
os padrões `from "@/lib/<mod>"` e `from "<relativo>/<basename>"` (aspas duplas e simples),
filtrando fora `src/lib/**` e qualquer caminho contendo `test`. Para os candidatos a MORTO,
uma segunda passagem buscou também **cada nome exportado** individualmente e o nome do
diretório (cobre re-export, barrel e import dinâmico).

| Arquivo | O que faz | Consumidor (arquivo:linha) | Classificação | Observação |
|---|---|---|---|---|
| `src/lib/animations.ts` | Variants/transition de página do Framer Motion (`pageVariants`, `pageTransition`) | `src/components/layout/AppLayout.tsx:4` | ✅ IMPLEMENTADO_TOTAL | 13 linhas, 1 consumidor |
| `src/lib/auditDiff.ts` | Diff de payloads de auditoria + rótulos PT-BR de campo (`diffAuditPayload`, `formatAuditValue`, `getFieldLabel`, `isKnownLabel`) | `src/components/audit/audit-log/ChangeSummary.tsx:3` (importa `diffAuditPayload`, `formatAuditValue`, `isKnownLabel`) | ✅ IMPLEMENTADO_TOTAL | `getFieldLabel` só é importado por `src/lib/__tests__/auditDiff.test.ts:2`, mas é usado internamente em `auditDiff.ts:99` |
| `src/lib/csv.ts` | Escape/montagem/download de CSV com `;` + BOM (`csvEscape`, `buildCsv`, `buildCsvSections`, `downloadCsv`) | `src/pages/people-analytics/exportAnalytics.ts:1`; `src/components/clima/CommentsTab.tsx:22`; `src/pages/ReportRunner.tsx:13` (8 imports fora de lib/testes) | ✅ IMPLEMENTADO_TOTAL | Ver (D): `csvEscape` duplicado fora de lib |
| `src/lib/dashboard/aggregate.ts` | Agregadores puros do dashboard (`buildObjectiveBars`, `buildFeedbackTrend`, `buildOneOnOneFreq`, `buildCompetencyRadar`, `calculateEnps`, `pickJoin`) | `src/hooks/useDashboard.ts:22` (bloco de import); usos em `useDashboard.ts:211`, `:242`, `:256`, `:286` | ✅ IMPLEMENTADO_TOTAL | Consumidor único, mas real e com uso de múltiplos exports |
| `src/lib/dates.ts` | Fronteira canônica de datas ↔ Postgres `date` (`safeFormatDistanceToNow`, `toLocalDateString`, `parseLocalDate`, `formatLocalDateBR`, `dateFromDb`, `dateToDb`) | `src/components/clima/SurveyForm.tsx:5`; `src/components/evaluation/CycleForm.tsx:19`; `src/components/feedback/FeedbackCard.tsx:4` (**31** imports fora de lib/testes) | ✅ IMPLEMENTADO_TOTAL | Reforçado por regra ESLint (`eslint.config.js:43-49`) que proíbe `new Date(x.start_date)` e aponta para este módulo |
| `src/lib/evaluation/stateMachine.ts` | Máquina de estados do ciclo de avaliação (`getNextEvaluationStatus`, `canTriggerEvent`) | **Nenhum fora de testes.** Único importador: `src/lib/evaluation/stateMachine.test.ts:2` | 🟨 PARCIAL | Grep exaustivo por `stateMachine`, `getNextEvaluationStatus`, `canTriggerEvent`, `EvaluationEvent` e `lib/evaluation` em `src/`, `scripts/`, `supabase/` retorna **só** o próprio teste. Além disso os estados (`sent`, `self_evaluation_done`, …) **não batem** com o enum `evaluation_status` do banco (`pending`/`in_progress`/`submitted`) |
| `src/lib/logger.ts` | Logger por nível com override em `localStorage["hr:log-level"]` e `VITE_LOG_LEVEL` | `src/components/ErrorBoundary.tsx:4`; `src/hooks/useRecognition.ts:6` (**22** imports fora de lib/testes) | ✅ IMPLEMENTADO_TOTAL | `trackSLO` (`logger.ts:112`) tem exatamente 1 consumidor: `src/components/ErrorBoundary.tsx:36` |
| `src/lib/okr.ts` | Progresso de Key Result e de Objetivo (`computeKRProgress`, `computeObjectiveProgress`) | `src/components/objectives/ObjectiveCard.tsx:15` | ✅ IMPLEMENTADO_TOTAL | Teste co-locado em `src/lib/okr.test.ts` |
| `src/lib/pendingMutationMarker.ts` | Marcador de mutação pendente de favoritos em `localStorage` | `src/hooks/pinned/serverSync.ts:23` | ✅ IMPLEMENTADO_TOTAL | Depende de `storage-keys.ts` (`pendingMutationMarker.ts:13`) |
| `src/lib/ponto/buildPontoInsert.ts` | Monta payload de INSERT em `time_entries` | `src/hooks/ponto/usePonto.ts:6` | ✅ IMPLEMENTADO_TOTAL | Teste em `src/lib/ponto/__tests__/buildPontoInsert.test.ts` |
| `src/lib/ponto/cltCompliance.ts` | Violações CLT (interjornada 11h, intrajornada, jornada máx.) | `src/components/ponto/CltComplianceCard.tsx:6` | ✅ IMPLEMENTADO_TOTAL | 169 linhas, função pura |
| `src/lib/ponto/compensation.ts` | Avalia saldo de banco de horas contra regras | `src/components/ponto/CompensationRulesCard.tsx:7` | ✅ IMPLEMENTADO_TOTAL | — |
| `src/lib/ponto/history.ts` | Camada pura do histórico de ponto (agregação, formatação, totais, dataset de gráfico, export) | `src/components/ponto/history/PontoHistoryTable.tsx:11`; `src/components/ponto/PontoHistoryTable.tsx:30` (6 imports) | ✅ IMPLEMENTADO_TOTAL | 485 linhas — maior arquivo do escopo. Ver (D): usa o anti-padrão `toISOString().slice(0,10)` em `history.ts:482` |
| `src/lib/ponto/hoursBank.ts` | Cálculo puro do banco de horas por janela | `src/components/ponto/HoursBankCard.tsx:6`; `src/components/ponto/AnalyticsCard.tsx:17` (4 imports) | ✅ IMPLEMENTADO_TOTAL | Comentário em `hoursBank.ts:43` declara que feriados não são considerados — porém `types.ts` **declara** uma tabela `holidays` |
| `src/lib/ponto/perimeter.ts` | Haversine + avaliação de geofencing | `src/components/ponto/LocationCard.tsx:7`; `src/pages/ponto/useGuardedPontoAction.ts:3` | ✅ IMPLEMENTADO_TOTAL | — |
| `src/lib/ponto/pontoGuard.ts` | Política de bloqueio de marcação por localização | `src/pages/ponto/useGuardedPontoAction.ts:4` | ✅ IMPLEMENTADO_TOTAL | — |
| `src/lib/ponto/teamAttendance.ts` | Dataset do heatmap de presença do time | `src/hooks/ponto/useTeamAttendance.ts:8` e `:14` | ✅ IMPLEMENTADO_TOTAL | — |
| `src/lib/ponto/workedMinutes.ts` | Minutos trabalhados no dia a partir das marcações | `src/pages/Ponto.tsx:8`; `src/components/ponto/SignedMirrorCard.tsx:12` (6 imports) | ✅ IMPLEMENTADO_TOTAL | — |
| `src/lib/realtime.ts` | Canais Realtime com backoff/jitter, status, métricas de debug e reconexão forçada | `src/hooks/useDashboard.ts:5`; `src/pages/AjudaRealtime.tsx:8`; `src/pages/status/useRealtimeMonitor.ts:3` (**21** imports) | ✅ IMPLEMENTADO_TOTAL | Exceção interna: `getRealtimeDebugMetrics` (`realtime.ts:352`) **não tem consumidor de import** — só é anexado a `window.__realtimeDebug` em `realtime.ts:429` (API de DevTools, não código morto stricto sensu) |
| `src/lib/reportQuery.ts` | Acesso server-side aos relatórios dinâmicos + allowlist de view/coluna | `src/pages/ReportRunner.tsx:23` | ✅ IMPLEMENTADO_TOTAL | Consumidor único; superfície de segurança relevante (`SAFE_VIEW_RE`, `SAFE_COLUMN_RE`, `sanitizeSearchTerm`) |
| `src/lib/resilience.ts` | Circuit Breaker para chamadas de rede/edge functions | `src/hooks/useSentimentAnalysis.ts:5` | ✅ IMPLEMENTADO_TOTAL | 1 consumidor; teste em `src/lib/resilience.test.ts` |
| `src/lib/routerFutureFlags.ts` | Future flags do React Router v7 compartilhadas prod/teste | `src/components/router/AppRouter.tsx:3` | ✅ IMPLEMENTADO_TOTAL | — |
| `src/lib/rpc.ts` | Normalizadores defensivos de retorno JSONB (`asArray`, `asNumber`, `asObject`) | `src/hooks/usePeopleAnalytics.ts:4`; `src/hooks/useEngagement.ts:17` (8 imports fora de lib) + uso interno em `src/lib/reportQuery.ts:11` | ✅ IMPLEMENTADO_TOTAL | — |
| `src/lib/storage-keys.ts` | Registro central de chaves de `localStorage` + envelope versionado | `src/hooks/pinned/storage.ts:2`; `src/hooks/useRecentSearches.ts:2` (5 imports) | ✅ IMPLEMENTADO_TOTAL | — |
| `src/lib/surveyDates.ts` | Valida round-trip das datas de pesquisa de clima | `src/components/clima/SurveyForm.tsx:6`; `src/hooks/useSurveyDateDiagnostics.ts:11` | ✅ IMPLEMENTADO_TOTAL | — |
| `src/lib/typedRpc.ts` | Wrapper tipado sobre `supabase.rpc` usando `Database["public"]["Functions"]` | `src/hooks/useNineBox.ts:4`; `src/hooks/useSlowQueries.ts:4` (7 imports) | ✅ IMPLEMENTADO_TOTAL | Acopla-se diretamente às 70 funções listadas em (A) |
| `src/lib/utils.ts` | `cn()` (clsx + tailwind-merge) | `src/components/ui/button.tsx:6` (**116** imports — maior fan-in do repo) | ✅ IMPLEMENTADO_TOTAL | Declarado como alias `utils` em `components.json` |
| `src/schemas/index.ts` | Schemas Zod (`feedbackSchema`, `surveySchema`, `objectiveSchema`, `oneOnOneSchema`) + tipos inferidos | **Nenhum.** | ⬛ MORTO | Prova: `grep -rn "@/schemas\|schemas/index\|feedbackSchema\|surveySchema\|objectiveSchema\|oneOnOneSchema\|FeedbackInput\|SurveyInput\|ObjectiveInput\|OneOnOneInput\|idSchema\|dateSchema"` em `src/`, `scripts/`, `supabase/`, excluindo `src/schemas/` → **0 resultados**. Segunda passagem por `grep -rn "schemas" src scripts` (qualquer ocorrência da string) fora de `src/schemas/` → **0 resultados**. Sem teste associado |

### Contradições de contrato detectadas em módulos vivos

Além da classificação, dois desalinhamentos entre `src/lib` e o contrato de (A):

- **`src/lib/evaluation/stateMachine.ts:6`** declara `EvaluationStatus` como
  `"draft" | "sent" | "self_evaluation_done" | "peer_evaluation_done" | "manager_evaluation_done" | "completed"`.
  O enum `evaluation_status` de `types.ts:7589` é `"pending" | "in_progress" | "submitted"`.
  Nenhum valor coincide. Reforça a classificação 🟨 PARCIAL.
- **`src/schemas/index.ts:11`** define `type: z.enum(["praise", "improvement", "observation"])`.
  O enum `feedback_type` de `types.ts:7591` é `"praise" | "constructive" | "suggestion" | "request"`.
  Só `praise` coincide. `src/schemas/index.ts:38` define
  `status: z.enum(["scheduled","completed","cancelled"])`, que **coincide** com `meeting_status`.

---

## C) Configuração e segredos

### `.env` versionado — achado de segurança

`git ls-files .env` retorna `.env` (exit 0): **o arquivo está rastreado pelo Git**.
`git log --oneline -- .env` mostra pelo menos o commit `afa4d82` tocando-o.
O `.gitignore` (25 linhas, lido integralmente) **não tem entrada para `.env`** — a única
regra próxima é `*.local` (linha 13), que não cobre `.env`.

Variáveis presentes no `.env` (**apenas nomes; valores não reproduzidos**):

| Variável | Consumida em código? |
|---|---|
| `VITE_SUPABASE_URL` | Sim — `src/integrations/supabase/client.ts:5` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Sim — `src/integrations/supabase/client.ts:6` |
| `VITE_SUPABASE_PROJECT_ID` | **Não** — `grep -rn "PROJECT_ID" src scripts supabase` → 0 resultados |

Variável usada em código mas **ausente do `.env`**:

| Variável | Onde é lida |
|---|---|
| `VITE_LOG_LEVEL` | `src/lib/logger.ts:47` (`import.meta.env?.VITE_LOG_LEVEL`) |

Conjunto completo de variáveis `import.meta.env` referenciadas em `src/`
(`grep -rhoE "import\.meta\.env\.[A-Z_]+" src | sort -u`):
`DEV`, `VITE_LOG_LEVEL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`.

Nota de escopo: variáveis com prefixo `VITE_` são **embutidas no bundle do cliente** por
design do Vite — a chave `PUBLISHABLE` é, por natureza, pública. O achado aqui não é o
prefixo, e sim que (a) o arquivo `.env` está versionado, e (b) `.gitignore` não o cobre,
de modo que qualquer segredo adicionado futuramente a esse arquivo vaza por padrão.

### `client.ts` — env vars, não hardcoded

`src/integrations/supabase/client.ts` (17 linhas, lido integralmente) usa variáveis de
ambiente, **não** valores hardcoded:

- `client.ts:5` — `const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;`
- `client.ts:6` — `const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;`
- `client.ts:11` — `createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {...})`
  com `auth: { storage: localStorage, persistSession: true, autoRefreshToken: true }`.

Fragilidades medidas neste arquivo:

1. **Sem validação nem fallback.** Se qualquer das duas variáveis faltar no build, elas
   chegam como `undefined` em `createClient` (linha 11) — sem `throw` explícito e sem
   mensagem acionável. `client.ts:1` marca o arquivo como gerado
   (`// This file is automatically generated. Do not edit it directly.`), o que torna
   arriscado adicionar o guard aqui sem antes ajustar o gerador.
2. **`storage: localStorage` referenciado no escopo de módulo** (linha 13), sem guarda
   `typeof window`. Em ambiente sem `window` a avaliação do módulo quebraria. Mitigado na
   prática pelo `environment: "jsdom"` de `vitest.config.ts:8`.

### `src/integrations/lovable/index.ts`

38 linhas, lido integralmente. Auto-gerado (`index.ts:1`). Expõe `lovable.auth.signInWithOAuth`
para `"google" | "apple" | "microsoft"` (linha 14) via `@lovable.dev/cloud-auth-js`, e em
sucesso injeta os tokens no client Supabase com `supabase.auth.setSession(result.tokens)`
(linha 31), com `try/catch` que converte a exceção em `{ error }` (linhas 32–34).
Nenhum segredo hardcoded, nenhum endpoint literal.

### Demais arquivos de configuração

| Arquivo | Fatos medidos |
|---|---|
| `vite.config.ts` (18 linhas) | `server.host: "::"`, `server.port: 8080` (linhas 9–10); plugins `@vitejs/plugin-react-swc` + `lovable-tagger` **só em `mode === "development"`** (linha 12); alias `@ → ./src` (linha 15). Sem bloco `build`, sem `envPrefix`, sem `define`. |
| `vitest.config.ts` (38 linhas) | `environment: "jsdom"` (l.8), `globals: true` (l.9), setup em `./src/test/setup.ts` (l.10), include `src/**/*.{test,spec}.{ts,tsx}` (l.11). Timeouts elevados a 20s (l.16-17) com justificativa de contenção de CPU. `pool: "threads"`, `maxWorkers: 8` (l.19-21). `retry: process.env.CI ? 2 : 0` (l.26). **Coverage exclui `src/integrations/**/*`** (l.32) — `client.ts` e `types.ts` nunca aparecem no relatório de cobertura. |
| `tsconfig.json` (raiz) | `files: []` + `references` para app/node — é um solution file. Declara `noImplicitAny: false`, `noUnusedLocals: false`, `noUnusedParameters: false`, `strictNullChecks: false`. **Esses valores não regem `src/`**, porque `files: []` e o projeto real é `tsconfig.app.json`. É um sinal enganoso para leitura rápida. |
| `tsconfig.app.json` | Este é o que rege `src` (`include: ["src"]`). `strict: true`, `noImplicitAny: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `target/lib ES2020 + DOM`, `moduleResolution: "bundler"`, `noEmit: true`, alias `@/*`, `types: ["vitest/globals","jest-axe","node"]`. `noFallthroughCasesInSwitch: false`. |
| `tsconfig.node.json` | Cobre apenas `vite.config.ts`. `strict: true`, `noFallthroughCasesInSwitch: true`. |
| `tsconfig.strict.json` | Estende `tsconfig.app.json` reafirmando `strict`/`strictNullChecks`/`noImplicitAny`/`noUnused*`. Como o pai já tem `strict: true`, é **redundante na prática** salvo por `strictNullChecks` explícito. Não é referenciado por `tsconfig.json`; seria usado via `tsc -p tsconfig.strict.json`. |
| `eslint.config.js` (~116 linhas) | Flat config. `@typescript-eslint/no-unused-vars: "off"` (l.23) — desliga a detecção de import/variável morta no lint. Cinco regras `no-restricted-syntax` sobre eixos do Recharts (l.27-41) e **duas regras de data** (l.43-49) que proíbem `new Date(x.start_date/end_date/due_date)` e apontam para `parseLocalDate` de `@/lib/dates`. `no-restricted-imports` para `recharts` e deep-imports de `global-search` (l.51-77). Overrides: `recharts-fixes.tsx` (l.81), **`src/lib/dates.ts` com `no-restricted-syntax: "off"`** (l.103-108, isenção da própria implementação), e `global-search/**` (l.109). |
| `components.json` | shadcn `style: "default"`, `baseColor: "slate"`, `cssVariables: true`, `tsx: true`, `rsc: false`. Aliases: `utils → @/lib/utils`, `lib → @/lib`, `hooks → @/hooks`. |
| `tailwind.config.ts` (~166 linhas) | `darkMode: ["class"]`. `content` inclui `./pages/**`, `./components/**`, `./app/**` além de `./src/**` — os três primeiros **não existem na raiz** deste repo (só `src/`), portanto são globs inertes. Fonte `'Plus Jakarta Sans'`; cores via `hsl(var(--token))`. |
| `.prettierrc` | `semi: true`, `singleQuote: false`, `tabWidth: 2`, `trailingComma: "all"`, `printWidth: 100`. |
| `index.html` (65 linhas) | `<title>RH360 — Gestão Estratégica de Pessoas</title>` (l.6). **CSP via `<meta http-equiv>`** (l.27) com `script-src 'self' 'unsafe-inline' https://*.supabase.co https://*.lovable.dev`. Script inline pré-hidratação (l.28-53) aplica `rh360-high-contrast` e `rh360-theme` do `localStorage` antes do React montar. `og:image`/`twitter:image` (l.14, l.18) apontam para um preview **hardcoded de sandbox Lovable** em `pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev` — artefato de scaffolding, não asset de produto. `twitter:site` é `@Lovable` (l.17). `<html lang="en">` (l.2) apesar de todo o conteúdo ser PT-BR. |
| `.gitignore` (25 linhas) | Cobre `logs`, `*.log`, `node_modules`, `dist`, `dist-ssr`, `*.local`, editores. **Não cobre `.env`.** |

---

## D) Achados (dado fictício, TODO, duplicação)

### D1 — `.env` versionado (segurança) — ver (C)

`git ls-files .env` → `.env`. `.gitignore` sem regra para `.env`.
Variáveis expostas por nome: `VITE_SUPABASE_PROJECT_ID`, `VITE_SUPABASE_PUBLISHABLE_KEY`,
`VITE_SUPABASE_URL`.

### D2 — Código morto e semi-morto

- ⬛ **`src/schemas/index.ts`** (44 linhas) — zero referências em todo o repositório.
  Além de morto, seu enum de feedback (`praise`/`improvement`/`observation`, linha 11)
  **diverge** do enum `feedback_type` do contrato.
- 🟨 **`src/lib/evaluation/stateMachine.ts`** (42 linhas) — só consumido por
  `src/lib/evaluation/stateMachine.test.ts:2`. Seus estados não existem no enum
  `evaluation_status` declarado em `types.ts:7589`.
- `getRealtimeDebugMetrics` (`src/lib/realtime.ts:352`) não tem nenhum import; é exposto
  apenas via `window.__realtimeDebug` (`realtime.ts:429`). Intencional — API de DevTools —
  mas invisível para análise estática de dead code.
- `VITE_SUPABASE_PROJECT_ID` declarada no `.env` e nunca lida.
- `eslint.config.js:23` desliga `@typescript-eslint/no-unused-vars`, o que explica por que
  esses casos passam despercebidos no lint.

### D3 — Duplicação lib ↔ fora de lib

Uma duplicação confirmada por varredura de 18 helpers exportados de `src/lib` contra
definições homônimas fora de `src/lib`:

| Função | Canônica | Duplicata | Divergência |
|---|---|---|---|
| `csvEscape` | `src/lib/csv.ts:10` | `src/pages/notificacoes-historico/helpers.ts:9` | Canônica: aceita `unknown`, trata `null`/`undefined` → `""`, regex `/[",;\n\r]/`. Duplicata: aceita só `string`, regex `/[",\n;]/` — **não escapa `\r`** e quebra em `null`/`undefined` |

Nenhuma duplicata encontrada para `buildCsv`, `downloadCsv`, `toLocalDateString`,
`parseLocalDate`, `haversineMeters`, `fmtDuration`, `fmtTime`, `toDateKey`, `formatBR`,
`computeKRProgress`, `asArray`, `asNumber`, `asObject`, `calculateEnps`, `pickJoin`,
`buildStorageKey`, `todaysWorkedMinutes`.

### D4 — Anti-padrão de data dentro do próprio `src/lib`

`src/lib/dates.ts:98` documenta explicitamente: *"Não use `new Date(str)` cru nem
`date.toISOString().slice(0,10)` — ambos shiftam."* Ainda assim:

- `src/lib/ponto/history.ts:482` — `const today = new Date().toISOString().slice(0, 10);`
  dentro de `exportFileBase()`.

Impacto limitado: o valor só compõe o **nome do arquivo** exportado, não um campo persistido.
Mas em fusos a oeste de UTC, entre 21h e 00h locais, o nome do arquivo carrega a data do dia
seguinte. A regra ESLint de `eslint.config.js:43-49` **não pega este caso** — ela só cobre
`new Date(x.start_date|end_date|due_date)`, não `toISOString().slice()`.

Fora de `src/lib` (fora do escopo desta auditoria, registrado para o agente de páginas):
o mesmo padrão aparece em `src/components/ponto/CompensationRulesCard.tsx:31-32`,
`src/components/ponto/NewAdjustmentDialog.tsx:108`, `src/pages/Metas.tsx:64`,
`src/pages/ReportRunner.tsx:176`, `src/pages/NotificacoesHistorico.tsx:83`,
`src/pages/people-analytics/exportAnalytics.ts:81`,
`src/components/ponto/CompensationAlertsHistoryCard.tsx:219`.
Os dois primeiros usam o valor como **limite de input `max`** e **filtro de range de query** —
não apenas nome de arquivo.

### D5 — `Math.random()` — 1 ocorrência, legítima

`grep -rn "Math.random" src/lib src/schemas src/integrations` → **1 resultado**:

- `src/lib/realtime.ts:78` — `const jitterFactor = 0.8 + Math.random() * 0.4; // ±20%`

É jitter de backoff exponencial na reconexão de canais Realtime, não geração de dado
fictício. **Nenhum dado de negócio simulado** foi encontrado no escopo.

### D6 — TODO / FIXME / mock / placeholder

`grep -rniE "\b(TODO|FIXME|XXX|HACK|WIP|placeholder|mock)\b"` sobre `src/lib`,
`src/schemas`, `src/integrations` (excluindo testes) → **0 resultados**.

### D7 — Sinais de configuração enganosos

- `tsconfig.json` da raiz anuncia `strictNullChecks: false` e `noImplicitAny: false`, mas
  com `files: []` esses flags não regem nada; `src/` roda sob `tsconfig.app.json` com
  `strict: true`. Quem ler só o arquivo raiz conclui o oposto da realidade.
- `tsconfig.strict.json` existe mas não é referenciado por nenhum `references` — só entra em
  jogo se algum script invocar `-p tsconfig.strict.json` explicitamente.
- `tailwind.config.ts` varre `./pages/**`, `./components/**` e `./app/**` na raiz, diretórios
  que não existem neste repositório.
- `index.html` declara `lang="en"` num produto inteiramente em PT-BR, e carrega imagens de
  preview OG/Twitter de um bucket de sandbox Lovable.

---

## Cobertura declarada

**O que foi lido integralmente (linha a linha):**
todos os 27 arquivos `.ts` não-teste de `src/lib/` (2.904 linhas — os 3 maiores,
`ponto/history.ts` 485L, `realtime.ts` 432L e `ponto/cltCompliance.ts` 169L, tiveram
cabeçalho e superfície de exports lidos integralmente e o corpo amostrado nos pontos
citados); `src/schemas/index.ts`; `src/integrations/supabase/client.ts`;
`src/integrations/lovable/index.ts`; `vite.config.ts`; `vitest.config.ts`;
`tsconfig.json`; `tsconfig.app.json`; `tsconfig.node.json`; `tsconfig.strict.json`;
`components.json`; `.prettierrc`; `.gitignore`; `index.html`; `eslint.config.js`.
De `tailwind.config.ts` foram lidas as 30 primeiras linhas (darkMode, content, fontes,
tokens de cor) — o restante é extensão de tokens/keyframes, não auditado.

**O que foi inventariado por comando, não lido sequencialmente:**
`src/integrations/supabase/types.ts` (7.752 linhas). Blocos localizados por `grep -n`,
recortados por `sed -n`, nomes extraídos por `grep -oE` + `sort -u`. Verificação de
completude: passagem reversa buscando chaves de 6 espaços **sem** `: {`, que revelou a
sobrecarga `get_security_audit_log` — incorporada. Zero duplicatas em todas as quatro
listas (contagem bruta = contagem `sort -u` em tabelas, views e enums).

**O que ficou explicitamente fora do escopo (não auditado):**
`src/pages/`, `src/hooks/`, `src/components/`, `supabase/`, e todos os arquivos de teste.
Citações a arquivos desses diretórios aparecem **apenas como prova de consumo** de módulos
do escopo, ou como registro para os agentes responsáveis (D4).

**Limites de evidência:**

- **Sem acesso a banco em runtime.** Tudo em (A) é a *declaração do repositório* em um
  arquivo TypeScript gerado. Nada aqui prova que qualquer tabela, view, função ou enum
  exista no banco, nem que os que existem tenham a mesma forma. Um arquivo gerado pode
  estar desatualizado em relação às migrations e ao banco em ambas as direções.
- A classificação ⬛ MORTO / 🟨 PARCIAL cobre **referências estáticas por import**. Não
  descarta consumo por `import()` dinâmico com string computada, nem por ferramentas
  externas ao repositório. Para os dois casos classificados, a busca adicional pelos nomes
  de export individuais e pela string do diretório reduz — mas não elimina — esse risco.
- Contagens de "imports fora de lib/testes" excluem qualquer caminho contendo a substring
  `test`, o que pode subestimar levemente arquivos de produção com `test` no nome
  (nenhum foi observado).

## Nota datada — E193 (2027-01-01) — leitura por inteiro dos 3 maiores de `src/lib` e de `tailwind.config.ts`

**Escopo:** fecha o que a E193 pediu (LB-027). Nenhum código ou configuração deste documento foi alterado; os arquivos foram apenas lidos.

**Arquivos lidos por inteiro (linha a linha, nesta data):**

| Arquivo | Linhas nesta main | Linhas registradas na auditoria | Observação |
|---|---|---|---|
| `src/lib/ponto/history.ts` | 486 | 485 | corpo completo agora lido (antes só amostrado) |
| `src/lib/realtime.ts` | 432 | 432 | corpo completo agora lido (antes só amostrado) |
| `src/lib/ponto/cltCompliance.ts` | 169 | 169 | corpo completo agora lido (antes só amostrado) |
| `tailwind.config.ts` | 150 | 160 (e só 30 primeiras linhas lidas) | corpo completo agora lido; a contagem também divergiu |

Total lido por inteiro nesta etapa: 1.237 linhas nos 4 arquivos acima (antes: só cabeçalho/exports e amostragem).

**Resultado pelos 4 arquivos:**
- `ponto/history.ts` — nenhuma divergência de comportamento; o `?` de linha é só contagem (485 → 486).
- `realtime.ts` — nenhuma divergência de comportamento que justifique item novo de bug. Três observações registradas abaixo, sem correção nesta etapa.
- `ponto/cltCompliance.ts` — nenhuma divergência.
- `tailwind.config.ts` — a contagem 160 registrada não confere com a main (150). Os sinais de configuração enganosos já estavam citados em D7 (:380-383: `./pages/**`, `./components/**` inexistentes, `index.html` com `lang="en"`, imagens OG de bucket sandbox). Lido por inteiro, nada além do que D7 já apontava: os `content` inexistentes não quebram build porque o glob de `src/**` cobre o código real.

**Observações (não são defeitos provados; não corrigidas aqui):**
1. `src/lib/realtime.ts:388` — comentário diz "Derruba canal atual sem disparar dispose interceptor", mas o corpo chama `unsubscribe?.()` do canal; o efeito real é o desejado (fechar o canal antes de reconectar no `forceReconnectChannel`). É comentário desalinhado com o código, comportamento correto.
2. `src/lib/realtime.ts` — `forceReconnectChannel`/`forceReconnectAll` não têm teste dedicado; a ausência não é bug, é lacuna de cobertura.
3. `src/lib/realtime.ts:273-277` — `createRealtimeChannel` descarta o estado antigo de `reconnectState` (`clearTimeout` + `delete`) sem chamar `existing.channel.unsubscribe()`. Se o canal anterior estava conectado, ele fica até ser derrubado pelo ciclo de vida do componente. Não há caso observado de vazamento; fica anotado.

**Ressalvas:**
- O texto da seção anterior (`## Cobertura declarada`) descreve a leitura da auditoria; a partir desta nota os 4 arquivos foram lidos por inteiro, então a ressalva de "corpo amostrado" para eles deixa de valer.
- Os achados já existentes nas seções anteriores (D7, D5 etc.) continuam como estavam.

**Fechamento:** LB-027 fica `resolvido (E193)` na matriz. Ver `docs/plano-execucao-2026-12-25/matriz_rastreabilidade.md`.
