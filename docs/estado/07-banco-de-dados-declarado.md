# 07 — Banco de Dados (declarado nas migrations)

> Todo este documento descreve o que o repositório DECLARA. Nada aqui foi verificado contra o banco vivo — ver seção "Runtime".

**Escopo auditado:** `supabase/migrations/` (164 arquivos `.sql`, 11.293 linhas) + `supabase/config.toml`.
**Fora de escopo:** `src/`, `supabase/functions/`.

`supabase/config.toml` contém uma única linha declarada:

```
project_id = "smcbyapunlwwukpoixrj"
```

Nenhum bloco `[db]`, `[auth]`, `[api]`, `[storage]` ou `[functions]` é declarado no config.toml — toda configuração desses serviços está fora do repositório (`NAO_VERIFICADO`).

---

## Resumo (contagens)

| Objeto | Contagem declarada | Como foi medido |
|---|---:|---|
| Migrations | 164 arquivos / 11.293 linhas | `ls`, `cat \| wc -l` |
| Tabelas criadas (`CREATE TABLE`, nomes distintos) | **121** | parser Python sobre todos os arquivos |
| Tabelas removidas (`DROP TABLE`) | **0** | `grep -i "DROP TABLE"` → nenhum resultado |
| Funções — statements `CREATE [OR REPLACE] FUNCTION` | **114** | parser Python (blocos delimitados) |
| Funções — nomes distintos | **87** (70 RPC + 17 funções de trigger) | dedup pelo nome, classificação por `RETURNS TRIGGER` |
| Funções `SECURITY DEFINER` | **99 statements** | regex no cabeçalho antes de `AS $` |
| `SECURITY DEFINER` **sem** `SET search_path` | **0** | verificação estrita (ver "Achados") |
| Views | **19** (0 materialized views) | parser Python |
| Triggers (`CREATE TRIGGER`) | **93 estáticos + 8 dinâmicos = 101** | grep + bloco `DO $$` com `EXECUTE format` |
| Policies (`CREATE POLICY`) | **286 estáticas + 24 dinâmicas = 310** | grep + bloco `DO $$` |
| Tabelas com `ENABLE ROW LEVEL SECURITY` | **121 / 121 (100%)** | 113 estáticas + 8 via `DO $$` |
| Tabelas com ≥1 policy declarada | **121 / 121 (100%)** | idem |
| Jobs de cron (`cron.schedule`) | **5** | grep `cron.schedule` |
| Enums (`CREATE TYPE ... AS ENUM`) | **13** | grep |
| `ALTER TYPE ... ADD VALUE` | **0** | grep → nenhum resultado |
| Índices (`CREATE [UNIQUE] INDEX`) | **199 statements** (5 UNIQUE) | grep |
| Extensões (`CREATE EXTENSION`) | **3** | grep |
| `GRANT` statements | **232** | grep |
| `GRANT ... TO anon` | **3** | grep |
| `REVOKE` statements | **~120** | grep |

---

## Tabelas declaradas

121 tabelas, todas em `public`, nenhuma removida por `DROP TABLE`. Agrupadas pela migration de origem (linha do `CREATE TABLE`):

| Migration | Tabelas |
|---|---|
| `20260418012306_b4fac754-….sql` | `profiles` (L5), `user_roles` (L20) |
| `20260418013707_a5182360-….sql` | `evaluation_cycles` (L17), `competencies` (L29), `evaluations` (L37), `evaluation_ratings` (L52), `objectives` (L68), `key_results` (L82), `key_result_updates` (L95), `pdi_plans` (L141), `pdi_actions` (L154), `one_on_ones` (L184), `one_on_one_topics` (L196), `one_on_one_actions` (L205), `feedbacks` (L220), `feedback_reactions` (L230), `climate_surveys` (L245), `survey_questions` (L258), `survey_responses` (L268), `trainings` (L284), `training_enrollments` (L296), `notifications` (L311) |
| `20260418205351_8277ef32-….sql` | `training_reviews` (L2) |
| `20260419182050_368a6510-….sql` | `survey_participants` (L2) |
| `20260420122220_398575e7-….sql` | `notification_rate_limits` (L1) |
| `20260420122327_2bb6f866-….sql` | `security_audit_log` (L2) |
| `20260420171630_31073fd4-….sql` | `notification_rate_limit_hits` (L2) |
| `20260421192901_26725dbc-….sql` | `cleanup_run_log` (L10), `cleanup_explain_log` (L36) |
| `20260422115051_d5b891a0-….sql` | `security_alert_settings` (L3), `security_alert_last_fired` (L54) |
| `20260422141246_f964696e-….sql` | `user_pinned_searches` (L2) |
| `20260422153012_c0697a5d-….sql` | `user_preferences` (L2) |
| `20260422190706_df8d419c-….sql` | `user_view_preferences` (L2) |
| `20260513165043_40bbea43-….sql` | `feature_flags` (L2) |
| `20260517124732_d1b96c20-….sql` | `time_records` (L4), `payroll_records` (L20), `benefits` (L33), `vacation_records` (L46), `disciplinary_records` (L59), `variable_compensation` (L70), `transportation_vouchers` (L82) |
| `20260517125848_cbefea4d-….sql` | `career_paths` (L4), `career_steps` (L13), `user_career_progress` (L25) |
| `20260520120749_fb4bb64f-….sql` | `time_entries` (L2), `time_configurations` (L18), `time_adjustments` (L36) |
| `20260712195235_1f8ad900-….sql` | `holidays` (L2) |
| `20260712195443_67e9d553-….sql` | `absences` (L2) |
| `20260712203353_82345c14-….sql` | `compensation_alert_log` (L2) |
| `20260717105218_89697e38-….sql` | `leave_types` (L26), `leave_entitlements` (L62), `leave_request_comments` (L104), `i18n_languages` (L183), `i18n_translations` (L216), `email_templates` (L266), `email_configurations` (L300) |
| `20260717113330_c21382fa-….sql` | `locations` (L7), `departments` (L31), `job_titles` (L54), `pay_grades` (L74), `employment_statuses` (L95) |
| `20260717114339_004c34fa-….sql` | `skills_catalog` (L9), `languages_catalog` (L28), `employee_dependents` (L48), `employee_emergency_contacts` (L61), `employee_addresses` (L76), `employee_documents` (L94), `employee_work_experience` (L110), `employee_education` (L125), `employee_skills` (L140), `employee_languages` (L153) |
| `20260717114943_8932512b-….sql` | `leave_request_days` (L5), `leave_approvals` (L32) |
| `20260717115205_801c2586-….sql` | `work_shifts` (L3), `employee_work_shifts` (L27) |
| `20260717115336_e779bc2e-….sql` | `vacancies` (L2), `candidates` (L33), `candidate_applications` (L59), `interviews` (L89), `interview_feedback` (L113) |
| `20260717115426_5d40342c-….sql` | `onboarding_checklists` (L2), `onboarding_tasks` (L22), `employee_onboarding` (L44), `employee_onboarding_tasks` (L69) |
| `20260717115522_f0038963-….sql` | `assets` (L3), `asset_assignments` (L27), `organization_documents` (L70), `document_acknowledgments` (L102) |
| `20260717115730_9002b5c2-….sql` | `workflow_definitions` (L3), `workflow_states` (L23), `workflow_transitions` (L41), `workflow_instances` (L60), `workflow_history` (L83), `report_definitions` (L105), `report_executions` (L135) |
| `20260717115813_cb6b8070-….sql` | `api_tokens` (L2), `webhook_subscriptions` (L57), `webhook_deliveries` (L78), `api_audit_log` (L101) |
| `20260726154505_ce2d170c-….sql` | `cycle_competencies` (L50) |
| `20260726160634_a1f973d6-….sql` | `nine_box_configs` (L5), `nine_box_placements` (L45) |
| `20260726161017_06ff8579-….sql` | `calibration_sessions` (L5), `calibration_participants` (L24), `calibration_items` (L37) |
| `20260726161329_f67680c7-….sql` | `succession_plans` (L5), `succession_candidates` (L23), `talent_pools` (L44), `talent_pool_members` (L58) |
| `20260726161855_3cc134d4-….sql` | `company_values` (L5), `recognitions` (L20), `recognition_reactions` (L38) |
| `20260726162858_30aa2f8d-….sql` | `learning_paths` (L3), `learning_path_items` (L24), `learning_path_enrollments` (L44), `learning_points_log` (L66), `learning_badges` (L85) |
| `20260727095949_86ba53f5-….sql` | `engagement_pillars` (L5), `engagement_factors` (L34) |

**Nenhum `DROP TABLE` declarado em nenhuma das 164 migrations.** Não há tabelas-fantasma criadas-e-removidas.

---

## RPCs declaradas

70 nomes distintos de função **não-trigger** (candidatas a RPC via PostgREST). A coluna "Migration" aponta a **última** definição (`CREATE OR REPLACE` posterior sobrescreve as anteriores). "Redefs" = quantas vezes o mesmo nome é (re)definido ao longo do histórico.

| RPC | Migration (última def) | Redefs | SECURITY DEFINER? | search_path fixo? | EXECUTE p/ `authenticated` (estado final declarado) | Risco |
|---|---|---:|---|---|---|---|
| `_cleanup_index_created_at` | `20260421193540_4aff9f88-….sql:22` | 1 | Sim | Sim (`public, pg_catalog`) | REVOGADO (`20260514211556…:6`) | Baixo |
| `_cleanup_job_id` | `20260421193540_4aff9f88-….sql:2` | 1 | Sim | Sim (`public, cron, pg_catalog`) | REVOGADO (`20260514211556…:8`) | Baixo |
| `analyze_hot_tables` | `20260712221351_b0828f03-….sql:2` | 1 | Sim | Sim (`public`) | REVOGADO (`20260723153615…`) | Baixo |
| `cancel_leave_request` | `20260717114943_8932512b-….sql:218` | 1 | Sim | Sim (`public`) | CONCEDIDO (`20260723153615…`) | Baixo |
| `check_cleanup_staleness` | `20260712212703_808a372f-….sql:2` | 1 | Sim | Sim (`public`) | REVOGADO (`20260723153819…`) | Baixo |
| `cleanup_notification_rate_limits` | `20260712212454_13ac885f-….sql:2` | 4 | Sim | Sim (`'public'`) | REVOGADO (`20260514211540…:6`) | Médio (4 assinaturas ao longo do tempo; 2 `DROP FUNCTION` explícitos) |
| `compare_cleanup_duration_around_index` | `20260421193540_4aff9f88-….sql:44` | 1 | Sim | Sim | REVOGADO | Baixo |
| `create_api_token` | `20260717115813_cb6b8070-….sql:26` | 1 | Sim | Sim (`public`) | CONCEDIDO | **Alto** — emite token de API; ver Achados |
| `decide_leave_approval` | `20260717114943_8932512b-….sql:171` | 1 | Sim | Sim | CONCEDIDO | Médio |
| `enqueue_webhook` | `20260717115813_cb6b8070-….sql:123` | 1 | Sim | Sim | REVOGADO (só `service_role`) | Baixo |
| `explain_cleanup_rate_limits` | `20260421192901_26725dbc-….sql:164` | 1 | Sim | Sim | REVOGADO | Baixo |
| `generate_cycle_assignments` | `20260726154505_ce2d170c-….sql:90` | 1 | Sim | Sim (`'public'`) | CONCEDIDO | Médio |
| `generate_due_pulse_occurrences` | `20260727130747_65422719-….sql:150` | 1 | Sim | Sim (`public`) | CONCEDIDO (+`service_role`) | Médio |
| `generate_pulse_occurrence` | `20260727130747_65422719-….sql:31` | 1 | Sim | Sim (`public`) | CONCEDIDO (+`service_role`) | Médio |
| `get_cleanup_explain_log` | `20260421192901_26725dbc-….sql:333` | 1 | Sim | Sim | REVOGADO | Baixo |
| `get_cleanup_job_runs` | `20260421193540_4aff9f88-….sql:209` | 1 | Sim | Sim | REVOGADO | Baixo |
| `get_cleanup_recent_runs` | `20260421194143_9085e77c-….sql:1` | 1 | Sim | Sim | REVOGADO | Baixo |
| `get_cleanup_run_log` | `20260421192901_26725dbc-….sql:304` | 1 | Sim | Sim | REVOGADO | Baixo |
| `get_climate_enps_history` | `20260418231414_cc4f7e17-….sql:118` | 1 | Sim | Sim (`'public'`) | **REVOGADO** (`20260514211540…`) | **Alto** — agregação de clima; frontend pode chamar e receber 42501 |
| `get_climate_heatmap` | `20260726162416_8250b244-….sql:21` | 1 | Sim | Sim (`'public'`) | CONCEDIDO | Médio |
| `get_climate_metrics` | `20260419182050_368a6510-….sql:29` | 2 | Sim | Sim (`'public'`) | **REVOGADO** (`20260514211540…`) | **Alto** — idem |
| `get_compensation_alerts_by_user` | `20260712214416_8d3046ad-….sql:1` | 1 | Sim | Sim (`public`) | CONCEDIDO | Médio |
| `get_cron_failures_recent` | `20260421185047_b59a254c-….sql:1` | 1 | Sim | Sim | REVOGADO | Baixo |
| `get_cron_job_history` | `20260421190023_c7f82d6a-….sql:1` | 1 | Sim | Sim | REVOGADO | Baixo |
| `get_cron_jobs_status` | `20260421112617_91a5d1a3-….sql:1` | 1 | Sim | Sim | REVOGADO | Baixo |
| `get_cron_run_details` | `20260421105408_3eb4527b-….sql:1` | 1 | Sim | Sim | REVOGADO | Baixo |
| `get_current_shift` | `20260717115205_801c2586-….sql:51` | 1 | Sim | Sim | **REVOGADO** (`20260723162807…:4`) | **Alto** se o frontend a chamar |
| `get_cycle_progress` | `20260726154505_ce2d170c-….sql:174` | 1 | Sim | Sim | CONCEDIDO | Baixo |
| `get_db_connections_stats` | `20260712222411_7997aea1-….sql:2` | 1 | Sim | Sim | REVOGADO | Baixo |
| `get_db_storage_stats` | `20260712222150_74bc608b-….sql:2` | 1 | Sim | Sim | REVOGADO | Baixo |
| `get_engagement_scores` | `20260727100305_11e918ab-….sql:1` | 3 | Sim | Sim (`'public'`) | CONCEDIDO | Médio (3 redefinições em ~1h) |
| `get_feedback_metrics` | `20260726184555_5770832e-….sql:3` | 1 | Sim | Sim | CONCEDIDO | Baixo |
| `get_learning_leaderboard` | `20260726162858_30aa2f8d-….sql:190` | 1 | Sim | Sim | CONCEDIDO | Baixo |
| `get_my_competency_radar` | `20260726181508_94ff750a-….sql:1` | 1 | **Não** | Sim | CONCEDIDO | Baixo (depende de RLS) |
| `get_my_email` | `20260419165642_938f5324-….sql:20` | 1 | Sim | Sim | CONCEDIDO | Baixo |
| `get_my_manager_id` | `20260419130634_1f31e39b-….sql:2` | 1 | Sim | Sim | **REVOGADO** (`20260723153721…:6`) | **Crítico** — usada em policies RLS |
| `get_nine_box_matrix` | `20260726160634_a1f973d6-….sql:96` | 1 | Sim | Sim | CONCEDIDO | Médio |
| `get_okr_metrics` | `20260726183252_d5ece959-….sql:14` | 1 | **Não** | Sim | CONCEDIDO | Baixo |
| `get_okr_periods` | `20260726183252_d5ece959-….sql:1` | 1 | **Não** | Sim | CONCEDIDO | Baixo |
| `get_one_on_one_metrics` | `20260726184139_2efa82ec-….sql:1` | 1 | **Não** | Sim | CONCEDIDO | Baixo |
| `get_people_analytics` | `20260726163434_c69f8967-….sql:1` | 2 | Sim | Sim | CONCEDIDO | Médio — agregação ampla de pessoas |
| `get_rate_limit_hit_types` | `20260421201500_a4afb005-….sql:56` | 1 | Sim | Sim | REVOGADO | Baixo |
| `get_rate_limit_hits` | `20260421205317_a05a62bb-….sql:5` | 4 | Sim | Sim | REVOGADO | Médio (4 assinaturas; 3 `DROP FUNCTION`) |
| `get_rate_limit_hits_summary` | `20260421202156_e577097a-….sql:1` | 1 | Sim | Sim | REVOGADO | Baixo |
| `get_recent_sensitive_action_bursts` | `20260422115051_d5b891a0-….sql:74` | 2 | Sim | Sim | REVOGADO | Baixo |
| `get_recognition_metrics` | `20260726175635_031679de-….sql:1` | 1 | Sim | Sim | CONCEDIDO | Baixo |
| `get_security_audit_by_actor` | `20260712220142_98b00f5d-….sql:1` | 1 | Sim | Sim | CONCEDIDO | **Alto** — lê log de auditoria; controle de admin só interno à função |
| `get_security_audit_log` | `20260422003038_b426dc67-….sql:1` | 2 | Sim | Sim | REVOGADO | Baixo |
| `get_slow_queries` | `20260712221658_15844f0e-….sql:4` | 1 | **Não** | Sim | REVOGADO | Baixo |
| `get_survey_keyword_cloud` | `20260419183319_39f26dfa-….sql:2` | 1 | Sim | Sim | **REVOGADO** | **Alto** se usada pelo frontend |
| `get_survey_text_responses` | `20260419144039_0be7cd13-….sql:1` | 1 | Sim | Sim | **REVOGADO** | **Alto** se usada pelo frontend |
| `get_trainings_metrics` | `20260726175328_badd6035-….sql:1` | 1 | Sim | Sim | CONCEDIDO | Baixo |
| `get_user_email` | `20260419165642_938f5324-….sql:33` | 1 | Sim | Sim | REVOGADO | Baixo |
| `get_weighted_scores` | `20260726154505_ce2d170c-….sql:216` | 1 | Sim | Sim | CONCEDIDO | Baixo |
| `has_role` | `20260418012306_b4fac754-….sql:31` | 1 | Sim | Sim (`public`) | **REVOGADO** (`20260723153721…:3`) | **Crítico** — usada em ~dezenas de policies RLS |
| `is_calibration_participant` | `20260726161017_06ff8579-….sql:67` | 1 | Sim | Sim | CONCEDIDO | Baixo |
| `is_calibration_session_closed` | `20260726161017_06ff8579-….sql:87` | 1 | Sim | Sim | CONCEDIDO | Baixo |
| `is_manager_of` | `20260418013707_a5182360-….sql:5` | 1 | Sim | Sim | **REVOGADO** (`20260723153721…:4`) | **Crítico** — usada em policies RLS |
| `is_profile_related` | `20260419181907_25cb1682-….sql:1` | 3 | Sim | Sim | **REVOGADO** (`20260723153721…:5`) | **Crítico** — usada em policies RLS |
| `leave_balance_remaining` | `20260717114943_8932512b-….sql:63` | 1 | Sim | Sim | CONCEDIDO | Baixo |
| `log_security_event` | `20260420122327_2bb6f866-….sql:38` | 1 | Sim | Sim | **REVOGADO** (`20260723153721…:7`) | **Alto** — chamada por triggers e (declaradamente) pelo frontend |
| `notify_sensitive_action_burst` | `20260422115830_f038fee7-….sql:1` | 3 | Sim | Sim | REVOGADO | Baixo |
| `notify_user` | `20260421173634_6d6c2d63-….sql:1` | 6 | Sim | Sim (`'public'`) | Sem REVOKE/GRANT explícito p/ `authenticated` após `20260514211503` | **Alto** — 6 redefinições; ver Achados |
| `replace_user_pinned` | `20260422141246_f964696e-….sql:45` | 1 | Sim | Sim | CONCEDIDO | Baixo |
| `resend_compensation_alert` | `20260712212310_f96efbd5-….sql:2` | 2 | Sim | Sim | CONCEDIDO | Médio |
| `run_cleanup_rate_limits_logged` | `20260421192901_26725dbc-….sql:282` | 1 | Sim | Sim | REVOGADO | Baixo |
| `start_employee_onboarding` | `20260717115426_5d40342c-….sql:103` | 1 | Sim | Sim | CONCEDIDO | Médio |
| `submit_leave_request` | `20260717114943_8932512b-….sql:98` | 1 | Sim | Sim | CONCEDIDO | Baixo |
| `update_security_alert_settings` | `20260422115051_d5b891a0-….sql:211` | 1 | Sim | Sim | REVOGADO | Baixo |
| `verify_api_token` | `20260717115813_cb6b8070-….sql:42` | 1 | Sim | Sim | **REVOGADO** (`20260723162807…:1`, só `service_role`) | Baixo |

### Funções de trigger declaradas (17 — não são RPCs)

| Função | Migration (última def) | Redefs | SECURITY DEFINER? | search_path fixo? |
|---|---|---:|---|---|
| `_touch_alert_settings` | `20260422115051_d5b891a0-….sql:35` | 1 | Não | Sim |
| `audit_feedback_delete` | `20260420122327_2bb6f866-….sql:99` | 1 | Sim | Sim |
| `audit_profile_update_by_other` | `20260420122327_2bb6f866-….sql:121` | 1 | Sim | Sim |
| `audit_user_roles` | `20260420122327_2bb6f866-….sql:64` | 1 | Sim | Sim |
| `check_absence_overlap` | `20260717114943_8932512b-….sql:77` | 1 | Sim | Sim |
| `handle_new_user` | `20260418012306_b4fac754-….sql:61` | 1 | Sim | Sim |
| `increment_version` | `20260513165150_c87247d1-….sql:7` | 2 | Não | **Não** (corrigido por `ALTER FUNCTION` em `20260513165203…:1`) |
| `recalc_kr_progress` | `20260418013707_a5182360-….sql:106` | 1 | Não | Sim |
| `recalc_learning_paths_for_user` | `20260726162858_30aa2f8d-….sql:109` | 1 | Sim | Sim |
| `recalc_objective_progress` | `20260418013707_a5182360-….sql:122` | 1 | Não | Sim |
| `recalc_pdi_progress` | `20260418013707_a5182360-….sql:165` | 1 | Não | Sim |
| `recalc_training_rating` | `20260418205351_8277ef32-….sql:65` | 1 | Sim | Sim |
| `seed_first_user_data` | `20260418164747_570f4ded-….sql:1` | 3 | Sim | Sim |
| `set_updated_at` | `20260717105218_89697e38-….sql:10` | 1 | Não | Sim |
| `sync_asset_status` | `20260717115522_f0038963-….sql:56` | 1 | Sim | Sim |
| `update_updated_at_column` | `20260418012306_b4fac754-….sql:45` | 1 | Não | Sim |
| `validate_user_view_preferences` | `20260712205921_6515c2e9-….sql:2` | 3 | Não | Sim |

---

## Views e materialized views

**19 views declaradas, 0 materialized views.** Todas declaram `security_invoker` (na criação ou via `ALTER VIEW`) e todas recebem `GRANT SELECT ... TO authenticated`.

| View | Migration | `security_invoker` |
|---|---|---|
| `public_profiles` | `20260419165542_373ab00d-….sql:2` | na criação (`WITH (security_invoker = on)`) |
| `v_headcount_por_departamento` | `20260717120932_ed882270-….sql:2` | via `ALTER VIEW` em `20260717120953_0e21ec3d-….sql:1` |
| `v_ausencias_mensal` | `20260717120932_ed882270-….sql:9` | via `ALTER VIEW` em `20260717120953_0e21ec3d-….sql:2` |
| `v_ausencias_por_status` | `20260717120932_ed882270-….sql:19` | via `ALTER VIEW` em `20260717120953_0e21ec3d-….sql:3` |
| `v_ausencias_por_colaborador` | `20260717130724_17f2f9af-….sql:2` | na criação |
| `v_treinamentos_por_status` | `20260717130822_c81891ab-….sql:2` | na criação |
| `v_okr_progresso` | `20260717130944_700a6791-….sql:9` | na criação |
| `v_avaliacoes_por_ciclo` | `20260717133552_fab82450-….sql:2` | na criação |
| `v_feedbacks_por_periodo` | `20260717133710_5ff40e57-….sql:2` | na criação |
| `v_clima_por_pesquisa` | `20260717133820_1616b0f0-….sql:2` | na criação |
| `v_pdi_progresso` | `20260717133934_57190ea4-….sql:2` | na criação |
| `v_one_on_ones_por_gestor` | `20260717134101_b541e91c-….sql:2` | na criação |
| `v_recrutamento_pipeline` | `20260717141019_638044ae-….sql:2` | na criação |
| `v_onboarding_progresso` | `20260722190942_e3267a61-….sql:2` | na criação |
| `v_ativos_por_colaborador` | `20260722195938_1f2e92cb-….sql:2` | na criação |
| `v_ponto_horas_trabalhadas` | `20260723112818_82f45fb6-….sql:2` | na criação |
| `v_ajustes_ponto_por_status` | `20260723113930_512c73a9-….sql:2` | na criação |
| `v_ausencias_calendar` | `20260723114128_855ec286-….sql:2` | na criação |
| `v_treinamentos_conclusao_por_area` | `20260723120519_311b93ea-….sql:2` | na criação |

Nenhum `DROP VIEW` declarado.

---

## Triggers

**101 triggers declarados** (93 via `CREATE TRIGGER` estático + 8 gerados dinamicamente no bloco `DO $$` de `20260717114339_004c34fa-….sql:189`, um por tabela `employee_*`). Todos os 93 nomes estáticos são únicos (nenhum duplicado).

Distribuição por função-alvo:

- **`set_updated_at` / `update_updated_at_column` / `_touch_alert_settings`** — a grande maioria (~80 triggers `BEFORE UPDATE` de `updated_at`, prefixos `trg_*_updated_at`, `update_*_updated_at`).
- **Versionamento otimista** — `trg_objectives_version`, `trg_key_results_version`, `trg_evaluations_version` (`20260513142852_836fdf4c-….sql:18-26`) e a variante anterior `tr_objectives_version`/`tr_key_results_version` (`20260513165150_c87247d1-….sql:16-25`).
- **Auditoria** — `trg_audit_user_roles`, `trg_audit_feedback_delete`, `trg_audit_profile_update_by_other` (`20260420122327_2bb6f866-….sql`).
- **Recálculo/derivação** — `trg_recalc_training_rating`, `trg_recalc_learning_paths`, `trg_aa_sync_status`, `trg_absences_overlap`, `trg_uvp_validate`.

---

## RLS — cobertura

**121 de 121 tabelas (100%) declaram `ENABLE ROW LEVEL SECURITY` e pelo menos uma policy.**

- 113 tabelas com `ALTER TABLE … ENABLE ROW LEVEL SECURITY` literal.
- 8 tabelas (`employee_dependents`, `employee_emergency_contacts`, `employee_addresses`, `employee_documents`, `employee_work_experience`, `employee_education`, `employee_skills`, `employee_languages`) com RLS + 3 policies cada geradas dinamicamente por `EXECUTE format(...)` dentro de `DO $$` em `20260717114339_004c34fa-1046-4e8e-a3fb-40c6d25d2bf3.sql:167-191`.

Também há policies declaradas fora de `public`:
- `realtime.messages` — `20260419104353_55daeea4-….sql:15,33`, redefinidas em `20260419120246_897d89f6-….sql:7` e `20260419125208_47364930-….sql:6`.
- `storage.objects` — 8 policies (buckets `orgdocs` e `resumes`) em `20260717115558_3c9363f8-….sql:3-22`.

### Tabelas SEM RLS ou sem policy (achado de segurança)

**Nenhuma.** Uma varredura puramente textual por `ALTER TABLE … ENABLE ROW LEVEL SECURITY` sinaliza falsamente as 8 tabelas `employee_*` como descobertas; a leitura integral de `20260717114339_004c34fa-….sql` mostra que RLS e 3 policies (`*_self_all`, `*_admin_all`, `*_manager_read`) são declaradas via SQL dinâmico. **Registrado aqui explicitamente porque qualquer auditoria por grep simples reportará um falso positivo grave neste ponto.**

Ressalva importante: a cobertura acima é **declarativa**. Se o SQL dinâmico do bloco `DO $$` falhar em execução (por exemplo, policy já existente → erro `42710`), a migration aborta ou deixa estado parcial. Isso é `NAO_VERIFICADO`.

### Policies permissivas (`USING true` / acesso anon)

**37 ocorrências de `USING (true)`** e **4 de `WITH CHECK (true)`**. Nenhuma delas é `TO anon`. Classificação:

**a) `FOR SELECT TO authenticated USING (true)` — leitura total para qualquer usuário logado** (catálogos e tabelas de referência; risco baixo-médio, mas expõe listas completas):

| Arquivo:linha | Tabela |
|---|---|
| `20260418013707_a5182360-….sql:362` | `evaluation_cycles` |
| `20260418013707_a5182360-….sql:366` | `competencies` |
| `20260418013707_a5182360-….sql:464` | `feedback_reactions` |
| `20260418013707_a5182360-….sql:495` | `trainings` |
| `20260712195235_1f8ad900-….sql:20` | `holidays` |
| `20260717105218_89697e38-….sql:50` | `leave_types` |
| `20260717113330_c21382fa-….sql:23` | `locations` |
| `20260717113330_c21382fa-….sql:46` | `departments` |
| `20260717113330_c21382fa-….sql:66` | `job_titles` |
| `20260717113330_c21382fa-….sql:106` | `employment_statuses` |
| `20260717114339_004c34fa-….sql:21` | `skills_catalog` |
| `20260717114339_004c34fa-….sql:39` | `languages_catalog` |
| `20260717115205_801c2586-….sql:21` | `work_shifts` |
| `20260717115426_5d40342c-….sql:17` | `onboarding_checklists` |
| `20260717115426_5d40342c-….sql:39` | `onboarding_tasks` |
| `20260717115522_f0038963-….sql:22` | `assets` |
| `20260717115730_9002b5c2-….sql:18` | `workflow_definitions` |
| `20260717115730_9002b5c2-….sql:37` | `workflow_states` |
| `20260717115730_9002b5c2-….sql:56` | `workflow_transitions` |
| `20260717120101_6d67f747-….sql:5,10,16` | 3 tabelas (recriação de policies) |
| `20260726154505_ce2d170c-….sql:69` | `cycle_competencies` |
| `20260726160634_a1f973d6-….sql:32` | `nine_box_configs` |
| `20260726162858_30aa2f8d-….sql:80` | `learning_points_log` |
| `20260726162858_30aa2f8d-….sql:98` | `learning_badges` |
| `20260727095949_86ba53f5-….sql:22` | `engagement_pillars` |
| `20260727095949_86ba53f5-….sql:51` | `engagement_factors` |
| `20260517125848_cbefea4d-….sql:42` | `career_paths` — **sem cláusula `TO`** |
| `20260517125848_cbefea4d-….sql:43` | `career_steps` — **sem cláusula `TO`** |
| `20260520120749_fb4bb64f-….sql:79` | `time_configurations` — **sem cláusula `TO`** |

> As 3 últimas (`career_paths`, `career_steps`, `time_configurations`) declaram `FOR SELECT USING (true)` **sem `TO authenticated`**, o que em PostgreSQL vale para `PUBLIC` — inclui `anon`. Só não é exploitável se não houver `GRANT SELECT ... TO anon` sobre essas tabelas; nenhuma das três aparece na lista de grants a `anon`, logo o `GRANT` de tabela é o único freio. **Risco médio: a defesa depende exclusivamente do grant, não da policy.**

**b) `TO service_role USING (true) WITH CHECK (true)` — esperado, service_role já ignora RLS:**
`20260712203353_82345c14-….sql:29-30` (`compensation_alert_log`), `20260717120101_6d67f747-….sql:32`.

**c) `WITH CHECK (true)` em INSERT para `authenticated`:**
- `20260418013707_a5182360-….sql:512` — inserção livre em `notifications`.
- `20260418152946_3d3d2c43-….sql:8` — `"Authenticated can insert notifications" ... WITH CHECK (true)`. Substituída depois por `"Insert notifications"` em `20260418221001_0c536014-….sql:4` e por `"No direct insert; use notify_user RPC"` em `20260419181951_dd44088d-….sql:1`. Evolução correta, mas a versão permissiva existiu.

**d) Acesso `anon` declarado (3 `GRANT ... TO anon`):**

| Arquivo:linha | Objeto | Policy correspondente |
|---|---|---|
| `20260717105218_89697e38-….sql:196` | `i18n_languages` | `20260717105218…:203` — `FOR SELECT TO anon, authenticated USING (true)` |
| `20260717105218_89697e38-….sql:231` | `i18n_translations` | `20260717105218…:238` — `FOR SELECT TO anon, authenticated USING (true)` |
| `20260717115336_e779bc2e-….sql:24` | `vacancies` | `20260717115336…:27` — `USING (status = 'published' OR has_role(...))` **sem cláusula `TO`** → aplica-se a `anon` |

Os dois primeiros são i18n (aceitável). O terceiro expõe **vagas publicadas a usuários anônimos** — provavelmente intencional (portal de carreiras), mas note que a policy chama `has_role()` no ramo `OR`, e `has_role` teve `EXECUTE` revogado de `PUBLIC` em `20260723153721_0470eb19-….sql:3` (ver Achados).

Há ainda `REVOKE SELECT (email) ON public.profiles FROM authenticated / anon` (`20260419165642_938f5324-….sql:12-13`) — proteção de coluna, boa prática declarada.

---

## Jobs de cron declarados (todos `NAO_VERIFICADO` quanto a execução)

**5 `cron.schedule` declarados.** Nada aqui indica que algum job exista, esteja ativo, tenha rodado ou tenha falhado — isso exigiria consultar `cron.job` / `cron.job_run_details` no banco vivo.

| Job | Agenda | O que chama | Declarado em |
|---|---|---|---|
| `cleanup-notification-rate-limits` | `*/10 * * * *` | `SELECT public.cleanup_notification_rate_limits();` | `20260420171042_c4043c5b-….sql:13` |
| `notify-training-deadlines-daily` | `0 12 * * *` | `net.http_post` → `https://ylwiaaelvwkdaocpojke.supabase.co/functions/v1/notify-training-deadlines` | `20260422111634_14cf3e7e-….sql:21` |
| `notify-one-on-one-reminders-hourly` | `0 * * * *` | `net.http_post` → `https://ylwiaaelvwkdaocpojke.supabase.co/functions/v1/notify-one-on-one-reminders` | `20260422111634_14cf3e7e-….sql:37` |
| `check-cleanup-staleness-hourly` | `0 * * * *` | `SELECT public.check_cleanup_staleness();` (condicional `WHERE NOT EXISTS`) | `20260712212703_808a372f-….sql:81` |
| `cleanup-rate-limits-every-15min` | `*/15 * * * *` | `SELECT public.cleanup_notification_rate_limits(1000, 50, true);` (condicional) | `20260712212750_f23eb44b-….sql:2` |

**`cron.unschedule` declarados** (remoção de jobs):
- `cleanup-notification-rate-limits` — desagendado antes de reagendar (`20260420171042_c4043c5b-….sql:9`).
- `notify-training-due-soon-daily`, `notify-training-due-soon`, `invoke-notify-training-due-soon` — desagendados em `20260422111634_14cf3e7e-….sql:9-16`. **Nenhum desses três nomes é agendado por qualquer migration do repositório** → foram criados fora do versionamento (console/SQL editor). Evidência de drift.

**Conflito declarado:** `cleanup-notification-rate-limits` (a cada 10 min) e `cleanup-rate-limits-every-15min` (a cada 15 min) chamam a **mesma** função `cleanup_notification_rate_limits`, com assinaturas diferentes, e nenhuma migration desagenda a primeira ao criar a segunda. Se ambas estiverem ativas, há execução duplicada. `NAO_VERIFICADO`.

---

## Enums

**13 enums, todos em `public`, criados nas duas primeiras migrations. Zero `ALTER TYPE ... ADD VALUE` em todo o histórico.**

| Enum | Valores | Migration:linha |
|---|---|---|
| `app_role` | `admin`, `gestor`, `colaborador` | `20260418012306_b4fac754-….sql:2` |
| `cycle_status` | `draft`, `active`, `closed` | `20260418013707_a5182360-….sql:13` |
| `evaluation_type` | `self`, `peer`, `manager`, `subordinate` | `20260418013707_a5182360-….sql:14` |
| `evaluation_status` | `pending`, `in_progress`, `submitted` | `20260418013707_a5182360-….sql:15` |
| `objective_status` | `not_started`, `in_progress`, `at_risk`, `completed`, `cancelled` | `20260418013707_a5182360-….sql:65` |
| `objective_scope` | `individual`, `team`, `company` | `20260418013707_a5182360-….sql:66` |
| `pdi_status` | `draft`, `active`, `completed`, `cancelled` | `20260418013707_a5182360-….sql:139` |
| `meeting_status` | `scheduled`, `completed`, `cancelled` | `20260418013707_a5182360-….sql:182` |
| `feedback_type` | `praise`, `constructive`, `suggestion`, `request` | `20260418013707_a5182360-….sql:218` |
| `survey_status` | `draft`, `active`, `closed` | `20260418013707_a5182360-….sql:242` |
| `question_type` | `scale`, `enps`, `text`, `multiple_choice` | `20260418013707_a5182360-….sql:243` |
| `training_type` | `course`, `trail`, `workshop`, `reading` | `20260418013707_a5182360-….sql:281` |
| `enrollment_status` | `not_started`, `in_progress`, `completed` | `20260418013707_a5182360-….sql:282` |

Observação: **todas as 99 tabelas criadas a partir de `20260517…` usam `TEXT + CHECK (... IN (...))` em vez de enums.** Há duas convenções de domínio coexistindo no schema declarado.

---

## Índices

**199 statements `CREATE INDEX` / `CREATE UNIQUE INDEX`** (5 UNIQUE). Nenhum `USING gin` ou `USING gist` declarado — todos são B-tree.

Índices parciais e compostos relevantes:

| Índice | Definição | Arquivo:linha |
|---|---|---|
| `security_alert_last_fired_actor_null_uidx` | UNIQUE `(alert_type) WHERE actor_id IS NULL` | `20260712212703_808a372f-….sql:73` |
| `security_alert_last_fired_actor_uidx` | UNIQUE `(actor_id, alert_type) WHERE actor_id IS NOT NULL` | `20260712212703_808a372f-….sql:77` |
| `idx_sal_actor_created_at` | `(actor_id, created_at DESC) WHERE actor_id IS NOT NULL` | `20260712220052_7ddaa656-….sql:1` |
| `idx_notifications_user_unread` | `(user_id, created_at DESC) WHERE read = false` | `20260712220614_e7f74a56-….sql:2` |
| `idx_pdi_actions_due_open` | `(due_date) WHERE completed = false` | `20260712221952_7c1fdd7a-….sql:19` |
| `idx_pdi_actions_completed` | `(completed_at DESC) WHERE completed = true` | `20260712221952_7c1fdd7a-….sql:21` |
| `uq_i18n_lang_default` | UNIQUE `((is_default)) WHERE is_default = true` | `20260717105218_89697e38-….sql:194` |
| `idx_email_tpl_code` | `(code) WHERE is_active = true` | `20260717105218_89697e38-….sql:282` |
| `idx_employee_documents_expiry` | `(expiry_date) WHERE expiry_date IS NOT NULL` | `20260717114339_004c34fa-….sql:108` |
| `uniq_asset_active` | UNIQUE `(asset_id) WHERE returned_at IS NULL` | `20260717115522_f0038963-….sql:45` |
| `idx_api_tokens_hash` | `(token_hash) WHERE is_active` | `20260717115813_cb6b8070-….sql:17` |
| `idx_wh_sub_active` | `(is_active) WHERE is_active` | `20260717115813_cb6b8070-….sql:70` |
| `idx_wh_del_pending` | `(status, next_retry_at) WHERE status IN ('pending','failed')` | `20260717115813_cb6b8070-….sql:93` |
| `uniq_nine_box_default` | UNIQUE `(is_default) WHERE is_default` | `20260726160634_a1f973d6-….sql:38` |
| `idx_climate_surveys_auto_recur` | `(auto_recur, status) WHERE auto_recur` | `20260727130747_65422719-….sql:24` |
| `idx_compensation_alert_log_user_created` | `(user_id, created_at DESC)` | `20260712203353_82345c14-….sql:34` |

---

## Extensões

| Extensão | Schema declarado | Arquivo:linha |
|---|---|---|
| `pg_cron` | `extensions` | `20260420171042_c4043c5b-….sql:1` |
| `pg_net` | `extensions` | `20260420171042_c4043c5b-….sql:2` |
| `pg_stat_statements` | *(sem `WITH SCHEMA`)* | `20260712221658_15844f0e-….sql:2` |

Nenhuma migration declara `pgcrypto` explicitamente, apesar do uso pervasivo de `gen_random_uuid()` (nativo no PG13+) e de hashing em `create_api_token` — verificar dependências reais é `NAO_VERIFICADO`.

---

## Objetos criados e depois removidos

Não há tabelas nem views fantasma. Os únicos objetos declaradamente removidos são funções e policies:

**`DROP FUNCTION` (5 statements — remoção de assinaturas antigas antes de recriar):**

| Função removida | Arquivo:linha |
|---|---|
| `get_rate_limit_hits(int)` | `20260421113801_06b596e9-….sql:1` |
| `cleanup_notification_rate_limits()` | `20260421192901_26725dbc-….sql:66` |
| `cleanup_notification_rate_limits(int, int, boolean)` | `20260421192901_26725dbc-….sql:67` |
| `get_rate_limit_hits(integer, integer)` | `20260421205317_a05a62bb-….sql:2` |
| `get_rate_limit_hits(integer, integer, text, timestamptz, text)` | `20260421205317_a05a62bb-….sql:3` |

**`DROP POLICY`** — 32 statements distribuídos em 16 migrations (todos padrão "drop-and-recreate" para endurecer regra existente). Concentrações: `20260419104353_55daeea4-….sql` (4), `20260421192901_26725dbc-….sql` (4), `20260717120101_6d67f747-….sql` (5).

**Objetos que existem no banco mas nunca foram criados por migration** (evidência de drift — só detectáveis pelas remoções): os cron jobs `notify-training-due-soon-daily`, `notify-training-due-soon`, `invoke-notify-training-due-soon`, desagendados em `20260422111634_14cf3e7e-….sql:9-16` sem agendamento correspondente no repo.

---

## Achados e riscos ordenados por gravidade

> **Atualizacao 2027-01-07 (PR #89).** Os achados 1, 3, 4, 5, 6 e 7 tem estado
> resolvido abaixo de cada titulo. Duas conclusoes mudaram o diagnostico:
>
> - **Existem DOIS lotes de `REVOKE` em massa**, nao um: 14/05/2026
>   (`20260514211540`) e 23/07/2026 (`20260723153721`). O achado 1 cobria so o
>   segundo; o primeiro e a causa do achado 3.
> - **ACL padrao de funcao no PostgreSQL e `{=X/postgres, postgres=X/postgres}`**,
>   onde `=X/postgres` e `EXECUTE` para `PUBLIC`. Consequencia pratica: um
>   `REVOKE ... FROM authenticated` **sozinho nao remove nada** se o grant de
>   `PUBLIC` continuar de pe. Provado em Postgres 17: depois de
>   `GRANT ... TO authenticated` e `REVOKE ... FROM authenticated`, a ACL volta a
>   `{=X/postgres, postgres=X/postgres}` e `has_function_privilege` continua
>   `true`. Isso explica por que parte das funcoes continua funcionando apesar
>   dos revokes e por que so as que perderam `PUBLIC` quebraram de fato.

### 1. CRÍTICO — `EXECUTE` revogado de `authenticated` em funções usadas dentro de policies RLS

`20260723153721_0470eb19-a51b-4fdb-a5a8-f4b319d0a58c.sql:3-7` declara:

```sql
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_manager_of(uuid, uuid) FROM authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_profile_related(uuid) FROM authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_my_manager_id() FROM authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.log_security_event(text, text, uuid, uuid, jsonb, jsonb) FROM authenticated, PUBLIC;
```

`has_role()` aparece em **dezenas** de expressões `USING`/`WITH CHECK` das 310 policies declaradas (ex.: `20260717115336_e779bc2e-….sql:28-30`, `20260717114339_004c34fa-….sql:181-186`, `20260727095949_86ba53f5-….sql:23-27`). `is_manager_of()` e `is_profile_related()` idem (ex.: `20260419165542_373ab00d-….sql:32`). Nenhuma migration posterior reconcede o `EXECUTE`.

O comentário no topo do arquivo afirma que essas funções "são usadas apenas por RLS policies/triggers … não devem ser chamáveis diretamente". Em PostgreSQL, a expressão de uma policy é avaliada no contexto de privilégios do papel que executa a query — o efeito real desse `REVOKE` sobre policies precisa ser confirmado no banco. **Se o privilégio for exigido, praticamente toda leitura/escrita de `authenticated` no schema falha.** Como este é o risco de maior alcance do documento e não pode ser resolvido por leitura de SQL, fica marcado `NAO_VERIFICADO` — mas é o primeiro item a testar.

Efeito colateral já certo pela declaração: qualquer chamada direta do frontend a `rpc('has_role')`, `rpc('is_manager_of')`, `rpc('is_profile_related')`, `rpc('get_my_manager_id')` ou `rpc('log_security_event')` retorna erro de permissão.

**RESOLVIDO em `20270107120400` (PR #89).** O `NAO_VERIFICADO` acima foi
respondido por prova em Postgres 17: **a policy exige o privilegio do papel que
executa a query**, e a leitura falha com `permission denied for function
has_role`. Ciclo medido com `SELECT count(*) FROM evaluation_cycles` como
`authenticated`:

| Fase | Acao | `proacl` de `has_role` | Resultado |
|---|---|---|---|
| 1 | Aplicar `20270107120400` | `{=X/postgres, postgres=X/postgres, authenticated=X/postgres}` | `1` |
| 2 | Simular `20260723153721` (`REVOKE ... FROM authenticated, PUBLIC`) | `{postgres=X/postgres}` | `ERROR: permission denied for function has_role` |
| 3 | Reaplicar `20270107120400` | `{postgres=X/postgres, authenticated=X/postgres}` | `1` |

Alcance: `has_role` aparece em **179 linhas de policy** e `is_manager_of` em
**17**. Nenhuma chamada `rpc()` real a essas funcoes existe no `src/` — o impacto
e 100% via RLS. Outro agente ja havia detectado o problema em
`20270105090000_lgpd_own_audit_rpc.sql:2` e criado `log_own_security_event()` como
substituta de `log_security_event` — ou seja, **resolveu 1 das 5 funcoes**. A
`20270107120400` reconcede as 5.

### 2. CRÍTICO — Crons apontando para outro projeto Supabase e com credencial rejeitada

`20260422111634_14cf3e7e-d0b6-4591-95e9-be0289f1c2e5.sql` — linhas 26/29 (job de treinamentos) e 42/45 (job de 1:1) — embute no corpo do cron:

- URL `https://ylwiaaelvwkdaocpojke.supabase.co/functions/v1/…`
- Um **JWT anon completo** em texto claro (`eyJhbGciOiJIUzI1NiIs…`, `"ref":"ylwiaaelvwkdaocpojke"`, `"role":"anon"`, `exp` 2092), versionado em Git.

**Correção de enquadramento (01/01/2027).** O título original chamava isto de
"segredo hardcoded" e pedia rotação da chave — **errado**. A chave `anon` é pública por
construção num app Vite: ela já está no `.env` versionado e embutida no bundle
entregue ao navegador. Rotacioná-la não protege nada e quebraria o app. O defeito real
é o seguinte:

1. **Project ref divergente.** `supabase/config.toml` declara `project_id = "smcbyapunlwwukpoixrj"`, mas o cron aponta para `ylwiaaelvwkdaocpojke`. As migrations foram escritas para um projeto diferente do que o repositório declara como alvo. Ou o config.toml está desatualizado, ou esses dois crons chamam Edge Functions de outro ambiente. `smcbyapunlwwukpoixrj` é o correto (confirmado em 01/01/2027:
`supabase/config.toml:1` e `.env:3 VITE_SUPABASE_URL` apontam os dois para ele) — logo estes
dois crons chamam um projeto alheio.
2. **Autorização incompatível.** O `Bearer` enviado é `anon`, mas `notify-training-deadlines` e
`notify-one-on-one-reminders` exigem `SERVICE_ROLE_KEY` ou `x-cron-secret` (`index.ts:139-144`) →
os jobs morrem em **401** e o lembrete nunca sai. Nenhuma migration posterior corrige a URL nem o
Bearer (grep em `supabase/migrations/`: só `20260422111634` cita estes jobs). A correção é nova
migration que leia URL e segredo de `vault`/config do projeto e use `x-cron-secret`; **DDL, própria
PR, regra 8**.

### 3. ALTO — RPCs de agregação com `EXECUTE` revogado de `authenticated` e nunca reconcedido

`20260514211540_38d93f60-1eab-41aa-92a5-0269e0aed4a7.sql:23-26` revoga `authenticated` de:
`get_climate_metrics(uuid)`, `get_survey_text_responses(uuid, text, integer, integer)`, `get_survey_keyword_cloud(uuid, integer)`, `get_climate_enps_history()`.

`20260723162807_e2b056ba-….sql:1-4` revoga `verify_api_token(text)` e `get_current_shift(uuid, date)` (concede só a `service_role`).
`20260723153819_11d9f06a-….sql` revoga `check_absence_overlap`, `check_cleanup_staleness`, `enqueue_webhook`, `sync_asset_status`.
`20260723153615_5a195ae0-….sql` revoga `analyze_hot_tables`, `get_db_storage_stats`, `get_db_connections_stats`, `get_slow_queries`.

Nenhuma migration posterior reconcede. **Toda tela do frontend que chamar essas RPCs com o token do usuário recebe erro de permissão.** Esta é a lista prioritária para o cruzamento com as chamadas do frontend.

**RESOLVIDO em `20270107120000` e `20270107120500` (PR #89).** O cruzamento foi
feito: das funcoes revogadas, **8 tem chamador real no frontend** e as outras nao
tem (logo nao ha bug nas demais).

Reconcedidas em `20270107120000` (#89) — as 4 de clima, todas com autorizacao
interna propria:

| Funcao | Chamador |
|---|---|
| `get_climate_metrics(uuid)` | `useClimateMetrics` |
| `get_survey_text_responses(uuid,text,int,int)` | `useSurveyTextResponses` |
| `get_survey_keyword_cloud(uuid,int)` | `useSurveyKeywordCloud` |
| `get_climate_enps_history()` | `useClimateEnpsHistory` |

Reconcedidas em `20270107120500` (#89) — as 4 RPCs de diagnostico revogadas no
lote de 14/05, todas `SECURITY DEFINER` com `has_role(admin)` interno:

| Funcao | Chamador | Autorizacao interna |
|---|---|---|
| `get_cron_job_history(bigint,int)` | `useCronJobHistory.ts:32` | `has_role(auth.uid(),'admin')` |
| `get_cleanup_recent_runs(int)` | `useCleanupRecentRuns.ts:28` | `RAISE EXCEPTION 'admin only'` |
| `get_cleanup_run_log(int)` | `useCleanupRunLog.ts:30`, `useCleanupDiagnostics.ts:81` | `WHERE has_role(auth.uid(),'admin')` |
| `update_security_alert_settings(text,int,int,int)` | `useSecurityAlertSettings.ts:68` | `RAISE EXCEPTION 'not authorized'` |

Provado em Postgres 17: `has_function_privilege` das 4 vai de `false` para `true`
depois de aplicar; reaplicar e idempotente; chamada de admin devolve valor.

**Verificadas e SEM correcao necessaria** — as 6 RPCs cujo `GRANT` e de abril/2026
(`get_security_audit_log`, `get_rate_limit_hits` — 3 assinaturas —,
`get_rate_limit_hits_summary`, `get_cron_run_details`, `get_cron_jobs_status`,
`get_rate_limit_hit_types`). O `REVOKE ... FROM authenticated` de 14/05 **nao** as
quebrou porque a ACL ainda carrega `=X/postgres` (`PUBLIC`). Provado em Postgres 17:
`apos_revoke_so_authenticated=true`.

**Sem chamador no frontend, logo sem bug** (nao reconcedidas de proposito):
`get_cron_failures_recent`, `cleanup_notification_rate_limits`,
`run_cleanup_rate_limits_logged`, `explain_cleanup_rate_limits`,
`get_cleanup_job_runs`, `compare_cleanup_duration_around_index`,
`get_cleanup_explain_log`, `recalc_training_rating`, `seed_first_user_data`,
`handle_new_user`, `audit_user_roles`, `_cleanup_index_created_at`,
`audit_feedback_delete`, `_cleanup_job_id`, `notify_sensitive_action_burst`,
`get_recent_sensitive_action_bursts`, `get_user_email`,
`audit_profile_update_by_other`. As de trigger (`check_absence_overlap`,
`sync_asset_status`, `check_cleanup_staleness`) rodam com os privilegios do dono
por serem `SECURITY DEFINER`. `enqueue_webhook` e revogada de proposito; a fila e
drenada por worker (PR #81).

### 4. ALTO — `ALTER DEFAULT PRIVILEGES` cria uma armadilha silenciosa para funções novas

`20260514211503_bcb215de-5898-437e-ae24-459732c8d8d7.sql:2`:

```sql
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM public, anon;
```

A partir dessa migration, qualquer função criada **sem `GRANT EXECUTE … TO authenticated` explícito** fica inacessível ao frontend. `notify_user` — redefinida 6 vezes, a última em `20260421173634_6d6c2d63-….sql:1`, portanto **antes** desse default — nunca recebe `GRANT` nem `REVOKE` explícito para `authenticated` em nenhuma migration. Seu estado efetivo depende do privilégio herdado no momento da criação: `NAO_VERIFICADO`.

**RESOLVIDO em `20270107120100` (PR #89).** `notify_user` recebeu `GRANT EXECUTE
... TO authenticated`. A lista canonica do que o frontend precisa esta em
`20260514211556_0f53f326-….sql:5+`: `get_my_email`, `has_role`,
`log_security_event`, `is_profile_related`, `get_my_manager_id`, `is_manager_of`,
`notify_user`, `replace_user_pinned`.

### 5. ALTO — Trigger `SECURITY DEFINER` que escreve em `auth.users` com dados fictícios

`seed_first_user_data()` (última versão em `20260418164747_570f4ded-a057-40a4-800a-371ef9156620.sql:1`, 3 redefinições) é `SECURITY DEFINER` e faz `INSERT INTO auth.users` (linha 26) criando dois usuários demo — `ana.demo@empresa.com` e `carlos.demo@empresa.com`, com `encrypted_password = ''` — mais feedbacks, objetivos, key results, pesquisa de clima "Pulse Q1 2026" e respostas simuladas (linhas 41-95). O gatilho é `count(*) = 1` em `public.profiles`.

Escrever diretamente em `auth.users` contorna o GoTrue; contas com senha vazia em `auth.users` são um vetor a auditar. E qualquer métrica de clima/feedback/OKR num ambiente que passou por esse seed contém **dados fictícios indistinguíveis dos reais** exceto pelo sufixo `(demo)` no nome.

**RESOLVIDO em `20270107120300` (PR #89).** Trigger e funcao removidos
(`DROP TRIGGER` / `DROP FUNCTION`). Provado em Postgres 17 em duas etapas:

1. **Bug confirmado** — com o trigger ativo, o 1o signup produz
   `INSERT 0 1` no log do trigger, `auth.users` passa a ter **3 linhas**
   (`ana.demo@empresa.com` e `carlos.demo@empresa.com` com
   `encrypted_password = ''`), `climate_surveys=1`, `survey_responses=35`,
   `feedbacks=4`, `objectives=2`.
2. **Correcao confirmada** — depois da migration, `triggers=NENHUM` e
   `funcao=NULL`.

Observacao: o `REVOKE` de funcao de trigger nao impede o trigger de rodar; o
gatilho real era a existencia do trigger, nao a permissao.

### 6. ALTO — Concessão de papel `admin` a UUID hardcoded

`20260419142059_881672e6-3dd6-4d35-bb2c-182dddcecb22.sql:1` (arquivo de uma linha):

```sql
INSERT INTO public.user_roles (user_id, role) VALUES ('b26445db-68ec-42ff-a6d0-8a534efbeaa2', 'admin') ON CONFLICT DO NOTHING;
```

Um UUID de usuário específico recebe `admin` de forma permanente e versionada, sem comentário justificando. Aplicar as migrations em qualquer ambiente concede admin a esse ID.

**ANULADO na pratica — sem efeito liquido.** A migration que insere
(`20260419142059:1`) roda **6 minutos depois** de uma que remove
(`20260419141853:1`, `DELETE`). No banco real o UUID nao tem o papel: o efeito
liquido das duas migrations e zero. Nao ha correcao a aplicar; o achado fica
registrado para que ninguem reative a insercao.

### 7. MÉDIO — Policies `USING (true)` sem cláusula `TO` (valem para `PUBLIC`, incluindo `anon`)

`20260517125848_cbefea4d-….sql:42` (`career_paths`), `:43` (`career_steps`), `20260520120749_fb4bb64f-….sql:79` (`time_configurations`). A única barreira contra leitura anônima é a ausência de `GRANT SELECT … TO anon` nessas tabelas — defesa frágil e implícita.

`20260717115336_e779bc2e-….sql:27` (`vacancies`) também omite `TO`, e aí existe `GRANT SELECT … TO anon` (linha 24) — leitura anônima de vagas publicadas é efetiva por design. Note que a policy avalia `has_role(auth.uid(),'admin')` num ramo `OR`, e `has_role` teve `EXECUTE` revogado de `PUBLIC` (achado 1).

**RESOLVIDO em `20270107120200` (PR #89)** para as 3 tabelas internas:
`ALTER POLICY ... TO authenticated` em `career_paths`, `career_steps` e
`time_configurations`. `vacancies` **nao** foi alterada porque a leitura anonima
de vagas publicadas e intencional.

### 8. MÉDIO — Dois crons redundantes sobre a mesma função de limpeza

`cleanup-notification-rate-limits` (`*/10 * * * *`, `20260420171042_c4043c5b-….sql:13`) e `cleanup-rate-limits-every-15min` (`*/15 * * * *`, `20260712212750_f23eb44b-….sql:2`) chamam a mesma `cleanup_notification_rate_limits`, com assinaturas diferentes. A segunda é criada condicionalmente mas **não desagenda a primeira**.

**CONFIRMADO e RESOLVIDO em `20270107120700` (PR #89).** Mapa completo dos
`cron.schedule`/`cron.unschedule` do repositório (6 ocorrências em 5
migrations): `20260420171042:9` desagenda antes de agendar (modelo correto),
`20260422111634:26` também desagenda, `20260712212750:2` **agenda sem
desagendar** — a fonte do problema — e `20260712212703:81` e
`20261229184500:101` tratam de jobs alheios a este achado. A correção executa
`cron.unschedule` do job `*/10`, mantendo o de `*/15`, que é o único que
registra em `cleanup_run_log` (alimenta o histórico e a checagem de staleness).
Provado em Postgres 17 com stub do schema `cron`: antes havia 2 jobs, depois
sobrou só o de `*/15`, e uma segunda execução não altera nada (idempotente).
O `IF _jobid IS NOT NULL` antes do `PERFORM` é o que garante a idempotência —
sem ele, `cron.unschedule(NULL)` em job inexistente levantaria exceção.

### 9. MÉDIO — RLS de 8 tabelas de dados pessoais depende de SQL dinâmico

As tabelas `employee_*` (endereços, documentos com `doc_number`/`file_path`, dependentes com CPF, contatos de emergência) só recebem RLS e policies via `EXECUTE format(...)` dentro de `DO $$` — `20260717114339_004c34fa-….sql:167-191`. Falha parcial desse bloco deixaria tabelas com PII **sem RLS** e com `GRANT SELECT, INSERT, UPDATE, DELETE … TO authenticated` (linha 176) já concedido. Verificação em banco obrigatória.

**INVALIDADO — falso positivo.** O bloco não é `EXECUTE format(...)`, é um
`DO $$ ... FOREACH t IN ARRAY ARRAY[...] ... LOOP` que emite DDL estático
(`GRANT`, `ALTER TABLE … ENABLE ROW LEVEL SECURITY`, `CREATE POLICY`,
`CREATE TRIGGER trg_<t>_updated`). O único ponto que poderia falhar no meio
seria o `EXECUTE FUNCTION public.set_updated_at()` de cada trigger, caso a
função não existisse. Ela existe: `public.set_updated_at()` é definida em
`20260717105218_89697e38-….sql` (09:52), **51 minutos antes** de
`20260717114339` (11:43), e aparece em outras 8 migrations posteriores. Logo o
laço percorre as 8 tabelas inteiras — não há falha parcial e não há ação a
tomar. A verificação em bancos vivo continua válida como confirmação, mas para
de ser bloqueante.

### 9-bis. `handle_new_user` — provisão de usuário não idempotente (fechado)

`public.handle_new_user()` (`20260418012306_b4fac754-….sql:61-76`) é a
definição **única** da função, `RETURNS TRIGGER`, `SECURITY DEFINER`,
`SET search_path = public`, com dois `INSERT` **sem `ON CONFLICT`**
(`profiles`, depois `user_roles` com o papel `colaborador`).

Não existe bug ativo: nenhum caminho reexecuta os dois `INSERT` na mesma
transação. `has_role` é `STABLE` e, chamada ali, não enxerga a linha ainda não
commitada; e os seeds posteriores que tocam `user_roles`
(`20260418134057`, `20260418164747`) já usam `ON CONFLICT`. O risco é de
retry do GoTrue, reimport de usuários ou restore de backup — nesses casos o
trigger roda de novo para um id que já tem profile e o **cadastro falha** com
`duplicate key`, derrubando a criação do usuário.

**Corrigido em `20270107120800` (PR #89)** como defesa em profundidade:
`ON CONFLICT (id) DO NOTHING` em `profiles` e
`ON CONFLICT (user_id, role) DO NOTHING` em `user_roles` (a constraint é
`UNIQUE (user_id, role)` sem nome, por isso as colunas). Provado em Postgres 17:
o corpo antigo lança `duplicate key` na segunda passada, a versão corrigida
passa sem erro e um usuário novo continua provisionado com o papel
`colaborador`. Nenhum comportamento observável muda nos caminhos normais.

### 10. MÉDIO — Alta taxa de redefinição de funções críticas — INVALIDADO (falso positivo)

`notify_user` (6 definições), `cleanup_notification_rate_limits` (4), `get_rate_limit_hits` (4), `is_profile_related` (3), `notify_sensitive_action_burst` (3), `get_engagement_scores` (3), `seed_first_user_data` (3), `validate_user_view_preferences` (3). Como várias mudam de assinatura sem `DROP FUNCTION` correspondente (só `get_rate_limit_hits` e `cleanup_notification_rate_limits` têm drops), poderiam existir **sobrecargas órfãs** no banco cujos `GRANT`/`REVOKE` por assinatura não batem.

**CONFIRMADO como falso positivo.** A maior parte das "assinaturas distintas" é apenas diferença de **texto** entre o SQL escrito à mão e o SQL que o `pg_dump` gera, não de tipo:

| Função | "Assinaturas" aparentes | Realidade |
|---|---|---|
| `notify_user` | `_message text DEFAULT NULL` vs `_message text DEFAULT NULL::text` | mesmo tipo (`text`); `DEFAULT NULL::text` é ruído de dump |
| `notify_sensitive_action_burst` | `int` vs `integer`; `DEFAULT 10` vs `DEFAULT NULL` | `int` ≡ `integer` em PostgreSQL — **mesma** assinatura |
| `cleanup_notification_rate_limits` | `int` vs `integer` | idem |
| `get_engagement_scores` | `_survey_id UUID` vs `uuid` | idem |
| `is_profile_related`, `validate_user_view_preferences` | 3 definições, 1 assinatura | nenhuma mudança de assinatura |

**Prova em PostgreSQL 17** (`b1715.sh`, `postgres:17-alpine`, todas as definições aplicadas na ordem de timestamp, `DROP`s incluídos como estão nas migrations):

```
cleanup_notification_rate_limits | (integer,integer,boolean) | args_defaults=3
get_engagement_scores            | (uuid)                     | args_defaults=0
get_rate_limit_hits              | (integer,integer,text,timestamptz,text,text,text) | args_defaults=7
notify_sensitive_action_burst    | (uuid,integer,integer)     | args_defaults=1
notify_user                      | (uuid,text,text,text,text) | args_defaults=2
```

Uma única sobrecarga por função. Não há órfã, não há ambiguidade: chamadas com 2 argumentos em `get_rate_limit_hits` casam com **0** sobrecargas além da canônica, e `notify_user` com até 3 argumentos casa com **0** (usa só a de 5 parâmetros, via `DEFAULT`). **Não requer migration.** A ressalva do rodapé sobre "pareamento por nome, não por assinatura" continua válida como observação de método, mas não esconde nenhum defeito.

### 11. BAIXO — `increment_version` perdeu e recuperou `search_path`

`20260513142852_836fdf4c-….sql:7` cria com `SET search_path = public`. `20260513165150_c87247d1-….sql:7` a recria **sem** `search_path` (janela de exposição). `20260513165203_ae341bf5-….sql:1` corrige via `ALTER FUNCTION`. A função não é `SECURITY DEFINER`, o que limita o impacto. Estado final: correto.

**CONFIRMADO como fechado, sem ação.** O estado vigente já tem `search_path`; a janela de exposição de 13 segundos entre `20260513165150` e `20260513165203` só existiu durante a própria aplicação das migrations, sem tráfego concorrente. Como a função **não** é `SECURITY DEFINER`, mesmo nessa janela não havia escalonamento de privilégio. Nada a corrigir.

### 12. POSITIVO — Nenhuma `SECURITY DEFINER` sem `search_path`

Verificação estrita sobre os 114 blocos de função (cabeçalho até `AS $`): **99 `SECURITY DEFINER`, todas com `SET search_path`**. Zero ocorrências do vetor clássico de escalação. Também positivos: 100% das tabelas com RLS declarada, 19/19 views com `security_invoker`, e `REVOKE SELECT (email) ON public.profiles` (`20260419165642_938f5324-….sql:12-13`).

### 13. OBSERVAÇÃO — Duas convenções de domínio no mesmo schema

13 enums nativos nas migrations de abril; a partir de `20260517…`, todas as ~99 tabelas novas usam `TEXT + CHECK (... IN (...))`. Zero `ALTER TYPE ADD VALUE` no histórico — indício de que os enums foram abandonados por serem difíceis de evoluir, mas as tabelas antigas continuam dependendo deles.

### 14. OBSERVAÇÃO — Dados de seed hardcoded (não confundir com dados de produção)

Seeds de catálogo, todos idempotentes (`ON CONFLICT DO NOTHING`): `security_alert_settings` (`20260422115051…:50`), `feature_flags` (`20260513165043…:35`), `career_paths`/`career_steps` (`20260517125848…:55,59`), `leave_types` (`20260717105218…:166`), `i18n_languages` (`…:251,255`), `email_configurations` (`…:325`), `languages_catalog` e `skills_catalog` (`20260717114339…:195,206`), `work_shifts` (`20260717115205…:72`), `onboarding_checklists`/`onboarding_tasks` (`20260717115426…:123-143`), `nine_box_configs` (`20260726160634…:90`), `company_values` (`20260726161855…:138`). Nenhum contém PII real. O único seed com aparência de dado operacional é o do achado 5 (`seed_first_user_data`) e o do achado 6 (UUID admin).

---

## Runtime — `NAO_VERIFICADO`

Nada neste documento foi executado contra um banco. Precisam de acesso ao banco vivo para confirmação:

1. **Se o `REVOKE EXECUTE` de `has_role`/`is_manager_of`/`is_profile_related` quebra as policies RLS** (achado 1) — teste: autenticar como `authenticated` comum e fazer `SELECT` em qualquer tabela com policy que chame `has_role`.
2. **Se as 164 migrations foram todas aplicadas**, e em que ordem — consultar `supabase_migrations.schema_migrations`.
3. **Se o bloco `DO $$` de `20260717114339` executou com sucesso** — `SELECT relrowsecurity FROM pg_class` e `pg_policies` para as 8 tabelas `employee_*`.
4. **Quais cron jobs existem, estão ativos, e o histórico de execução** — `cron.job` e `cron.job_run_details`. Especificamente: se `cleanup-notification-rate-limits` e `cleanup-rate-limits-every-15min` coexistem (achado 8); se os jobs que apontam para `ylwiaaelvwkdaocpojke` estão falhando (achado 2).
5. **Qual project ref está realmente em uso** e se a chave anon exposta ainda é válida (achado 2).
6. ~~**Se existem sobrecargas órfãs de funções** redefinidas com assinatura alterada sem `DROP` (achado 10)~~ — **fechado**: provado em PostgreSQL 17 que `int`/`integer` e `DEFAULT NULL`/`DEFAULT NULL::text` não criam sobrecarga; uma única versão por função, sem ambiguidade.
7. **Privilégio efetivo de `notify_user` para `authenticated`** (achado 4) — `has_function_privilege`.
8. **Se `seed_first_user_data` já disparou** neste ambiente, isto é, se há linhas com `(demo)` em `profiles` e usuários com senha vazia em `auth.users` (achado 5).
9. **Se o UUID `b26445db-68ec-42ff-a6d0-8a534efbeaa2` existe e tem admin** (achado 6).
10. **Grants efetivos por tabela para `anon`** (achado 7) — `information_schema.role_table_grants`.
11. **Quais objetos existem no banco e não em nenhuma migration** (drift) — os 3 cron jobs desagendados provam que drift ocorreu ao menos uma vez.
12. **Se `pgcrypto` está habilitada**, dado que `create_api_token` faz hashing.
13. Volume de dados, uso real de índices, se as views retornam linhas — **nada disso é observável a partir do repositório**.

---

## Cobertura declarada (método)

**Abordagem híbrida, conforme instruído.**

**Inventário por comando (grep/awk/parsers Python sobre os 164 arquivos = 100% das 11.293 linhas escaneadas):**
- `CREATE TABLE` / `DROP TABLE` — parser Python com dedup, 121 tabelas.
- `CREATE [OR REPLACE] FUNCTION` — parser Python que delimita cada bloco de função pelo início do bloco seguinte e analisa o cabeçalho até `AS $`, evitando falsos positivos de `SECURITY DEFINER`/`search_path` capturados dentro de corpos de função (esse cuidado eliminou 1 falso positivo em `get_slow_queries`, cujo nome aparece dentro de um literal `NOT ILIKE`).
- `CREATE POLICY` / `ENABLE ROW LEVEL SECURITY` — regex multi-linha com captura de schema, cruzada em Python contra a lista de tabelas.
- `CREATE VIEW`, `CREATE TRIGGER`, `CREATE INDEX`, `CREATE TYPE`, `ALTER TYPE`, `CREATE EXTENSION`, `GRANT`, `REVOKE`, `cron.schedule`, `cron.unschedule` — grep com contagem e dedup.
- **Verificação de ordem de migrations:** script Python que, para cada função/tabela/tipo criado, procura referências ao nome em todas as migrations *anteriores* à de criação. **Resultado: 0 referências fora de ordem.**
- **Estado final de `EXECUTE`:** script que percorre cronologicamente todos os `GRANT`/`REVOKE ... ON FUNCTION` e apura o último ato por função para o papel `authenticated`. Foi essa apuração que revelou os achados 1 e 3 — não seriam visíveis lendo migrations isoladamente.

**Migrations lidas integralmente (14 arquivos, priorizadas por: RPCs de agregação, RLS sensível, cron, e as mais recentes):**

| Arquivo | Motivo |
|---|---|
| `20260418012306_b4fac754-….sql` | schema base: `profiles`, `user_roles`, `has_role`, `handle_new_user` |
| `20260418134057_2d067ced-….sql` | seed com escrita em `auth.users` |
| `20260418164747_570f4ded-….sql` | versão final de `seed_first_user_data` |
| `20260419142059_881672e6-….sql` | grant de admin hardcoded |
| `20260419165542_373ab00d-….sql` | view `public_profiles` + endurecimento de RLS em `profiles` |
| `20260420171042_c4043c5b-….sql` | extensões + primeiro cron |
| `20260422111634_14cf3e7e-….sql` | crons com `net.http_post`, JWT e project ref |
| `20260514211503/211523/211540/211556_*.sql` | os 4 arquivos de endurecimento de privilégios (`ALTER DEFAULT PRIVILEGES` + revokes em massa) |
| `20260712203353_82345c14-….sql` | `compensation_alert_log` e policies `USING(true)` |
| `20260712212703_808a372f-….sql` e `20260712212750_f23eb44b-….sql` | crons condicionais + índices parciais |
| `20260717114339_004c34fa-….sql` | tabelas PII `employee_*` + RLS via SQL dinâmico (leitura integral foi o que evitou um falso positivo grave) |
| `20260717115336_e779bc2e-….sql` | `vacancies` com acesso `anon` |
| `20260723153615/153721/153819/162807_*.sql` | segunda onda de revokes (origem do achado crítico 1) |
| `20260727095949_86ba53f5-….sql` e `20260727130747_65422719-….sql` | as duas migrations mais recentes |

**Leitura parcial dirigida (`sed -n`) em ~15 arquivos adicionais** para confirmar pontos específicos (`increment_version`, seeds de catálogo, `security_invoker` das views, corpo de `get_slow_queries`).

**Limites conhecidos do método:**
- SQL dentro de blocos `DO $$` com `EXECUTE format(...)` não é analisável por regex; os 2 arquivos que usam esse padrão (`20260418163614_e4250d68-….sql` e `20260717114339_004c34fa-….sql`) foram lidos manualmente e seus objetos contabilizados à mão.
- As contagens de policies/triggers refletem **statements declarados**, não objetos distintos finais: `DROP POLICY` + `CREATE POLICY` do mesmo nome conta 1 criação, e o estado final de uma policy recriada 3 vezes é a última versão.
- Assinaturas de função não foram normalizadas (`int` vs `integer`, `timestamptz` vs `timestamp with time zone`), então o pareamento `GRANT`/`REVOKE` ↔ definição é por **nome**, não por assinatura exata. Onde a mesma função tem múltiplas sobrecargas (`get_rate_limit_hits`, `cleanup_notification_rate_limits`), o estado apurado pode ser impreciso — sinalizado no achado 10.
