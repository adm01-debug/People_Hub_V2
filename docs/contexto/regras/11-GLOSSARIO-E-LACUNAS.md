# 11 · GLOSSÁRIO, DADOS DE REFERÊNCIA E LACUNAS

> Gerado automaticamente por AI Context Sync v1.3.2 · commit `07ba31e8f6` · branch `main` · 2027-01-01 17:26 UTC
> Não edite à mão — regras humanas vão em `manual/`.

## Glossário do domínio (entidades do sistema)

| Termo | Significado / valores | Tamanho | Origem |
|---|---|---|---|
| `absences` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `action_plan_tasks` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `action_plans` | _(sem COMMENT ON TABLE — significado não documentado)_ | 15 colunas | migration |
| `ai_insights` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `api_audit_log` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `api_tokens` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `asset_assignments` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `assets` | _(sem COMMENT ON TABLE — significado não documentado)_ | 15 colunas | migration |
| `benefits` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `calibration_items` | _(sem COMMENT ON TABLE — significado não documentado)_ | 15 colunas | migration |
| `calibration_participants` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `calibration_sessions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `candidate_applications` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `candidates` | _(sem COMMENT ON TABLE — significado não documentado)_ | 16 colunas | migration |
| `career_paths` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | migration |
| `career_steps` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `cleanup_explain_log` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `cleanup_run_log` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `climate_surveys` | _(sem COMMENT ON TABLE — significado não documentado)_ | 17 colunas | migration |
| `company_values` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `compensation_alert_log` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `competencies` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `cycle_competencies` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `departments` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `disciplinary_records` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `document_acknowledgments` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `email_configurations` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `email_templates` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `employee_addresses` | _(sem COMMENT ON TABLE — significado não documentado)_ | 14 colunas | migration |
| `employee_dependents` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `employee_documents` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `employee_education` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `employee_emergency_contacts` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `employee_languages` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `employee_onboarding` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `employee_onboarding_tasks` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `employee_skills` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `employee_work_experience` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `employee_work_shifts` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `employment_statuses` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `engagement_factors` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `engagement_pillars` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `evaluation_cycles` | _(sem COMMENT ON TABLE — significado não documentado)_ | 20 colunas | migration |
| `evaluation_ratings` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `evaluations` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `feature_flags` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `feedback_reactions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | migration |
| `feedbacks` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `holidays` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `i18n_languages` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `i18n_translations` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `interview_feedback` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `interviews` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `job_titles` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `key_result_updates` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `key_results` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `languages_catalog` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `learning_badges` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `learning_path_enrollments` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `learning_path_items` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `learning_paths` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `learning_points_log` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `leave_approvals` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `leave_entitlements` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `leave_request_comments` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `leave_request_days` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `leave_types` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `locations` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `medical_certificates` | _(sem COMMENT ON TABLE — significado não documentado)_ | 17 colunas | migration |
| `nine_box_configs` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `nine_box_placements` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `notification_rate_limit_hits` | Audit of rate limit hits. Access is exclusively via SECURITY DEFINER functions. | 8 colunas | migration |
| `notification_rate_limits` | Restricted table. RLS enabled with 0 policies to block client access. Must be accessed only via SECURITY DEFINER functions for security integrity. | 3 colunas | migration |
| `notifications` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `objectives` | _(sem COMMENT ON TABLE — significado não documentado)_ | 14 colunas | migration |
| `onboarding_checklists` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `onboarding_tasks` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `one_on_one_actions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `one_on_one_topics` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `one_on_ones` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `opinion_channel_authors` | _(sem COMMENT ON TABLE — significado não documentado)_ | 3 colunas | migration |
| `opinion_channel_messages` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `opinion_channel_replies` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | migration |
| `organization_documents` | _(sem COMMENT ON TABLE — significado não documentado)_ | 17 colunas | migration |
| `organization_settings` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `pay_grades` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `payroll_records` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `pdi_actions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `pdi_plans` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `profiles` | _(sem COMMENT ON TABLE — significado não documentado)_ | 14 colunas | migration |
| `public_profiles` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | types.ts |
| `recognition_reactions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | migration |
| `recognitions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `report_definitions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `report_executions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `security_alert_last_fired` | _(sem COMMENT ON TABLE — significado não documentado)_ | 3 colunas | migration |
| `security_alert_settings` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `security_audit_log` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `skills_catalog` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `succession_candidates` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `succession_plans` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `survey_participants` | _(sem COMMENT ON TABLE — significado não documentado)_ | 4 colunas | migration |
| `survey_questions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `survey_responses` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `talent_pool_members` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `talent_pools` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `time_adjustments` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `time_configurations` | _(sem COMMENT ON TABLE — significado não documentado)_ | 17 colunas | migration |
| `time_entries` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `time_records` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `training_enrollments` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `training_reviews` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `trainings` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `transportation_vouchers` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `user_career_progress` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `user_pinned_searches` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `user_preferences` | _(sem COMMENT ON TABLE — significado não documentado)_ | 3 colunas | migration |
| `user_roles` | _(sem COMMENT ON TABLE — significado não documentado)_ | 4 colunas | migration |
| `user_view_preferences` | _(sem COMMENT ON TABLE — significado não documentado)_ | 4 colunas | migration |
| `v_ajustes_ponto_por_status` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | types.ts |
| `v_ativos_por_colaborador` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | types.ts |
| `v_ausencias_calendar` | _(sem COMMENT ON TABLE — significado não documentado)_ | 18 colunas | types.ts |
| `v_ausencias_mensal` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | types.ts |
| `v_ausencias_por_colaborador` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | types.ts |
| `v_ausencias_por_status` | _(sem COMMENT ON TABLE — significado não documentado)_ | 2 colunas | types.ts |
| `v_avaliacoes_por_ciclo` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | types.ts |
| `v_clima_por_pesquisa` | _(sem COMMENT ON TABLE — significado não documentado)_ | 16 colunas | types.ts |
| `v_feedbacks_por_periodo` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | types.ts |
| `v_headcount_por_departamento` | _(sem COMMENT ON TABLE — significado não documentado)_ | 2 colunas | types.ts |
| `v_okr_progresso` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | types.ts |
| `v_onboarding_progresso` | _(sem COMMENT ON TABLE — significado não documentado)_ | 23 colunas | types.ts |
| `v_one_on_ones_por_gestor` | _(sem COMMENT ON TABLE — significado não documentado)_ | 14 colunas | types.ts |
| `v_pdi_progresso` | _(sem COMMENT ON TABLE — significado não documentado)_ | 14 colunas | types.ts |
| `v_ponto_horas_trabalhadas` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | types.ts |
| `v_recrutamento_pipeline` | _(sem COMMENT ON TABLE — significado não documentado)_ | 18 colunas | types.ts |
| `v_treinamentos_conclusao_por_area` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | types.ts |
| `v_treinamentos_por_status` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | types.ts |
| `vacancies` | _(sem COMMENT ON TABLE — significado não documentado)_ | 21 colunas | migration |
| `vacation_records` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `variable_compensation` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `webhook_deliveries` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `webhook_subscriptions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `work_shifts` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `workflow_definitions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `workflow_history` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `workflow_instances` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `workflow_states` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `workflow_transitions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `app_role` (enum) | admin, gestor, colaborador |  | banco |
| `cycle_status` (enum) | draft, active, closed |  | banco |
| `evaluation_type` (enum) | self, peer, manager, subordinate |  | banco |
| `evaluation_status` (enum) | pending, in_progress, submitted |  | banco |
| `objective_status` (enum) | not_started, in_progress, at_risk, completed, cancelled |  | banco |
| `objective_scope` (enum) | individual, team, company |  | banco |
| `pdi_status` (enum) | draft, active, completed, cancelled |  | banco |
| `meeting_status` (enum) | scheduled, completed, cancelled |  | banco |
| `feedback_type` (enum) | praise, constructive, suggestion, request |  | banco |
| `survey_status` (enum) | draft, active, closed |  | banco |
| `question_type` (enum) | scale, enps, text, multiple_choice, nps, single_choice, matrix, ranking, slider, date, boolean |  | banco |
| `training_type` (enum) | course, trail, workshop, reading |  | banco |
| `enrollment_status` (enum) | not_started, in_progress, completed |  | banco |
| `action_plan_status` (enum) | draft, active, paused, completed, cancelled |  | banco |
| `action_plan_priority` (enum) | low, medium, high, critical |  | banco |
| `opinion_message_status` (enum) | new, in_review, answered, archived |  | banco |
| `AnnouncePriority` (TS) | polite \| assertive |  | `src/components/a11y/live-announcer-context.ts` |
| `ExplainTable` (TS) | notification_rate_limits \| notification_rate_limit_hits |  | `src/components/audit/cleanup-diagnostics/format.ts` |
| `SortKey` (TS) | recent \| oldest \| most_hits \| least_hits |  | `src/components/audit/rate-limit-hits/constants.ts` |
| `VALID_PAGE_SIZES` (TS) | 25, 50, 100 |  | `src/components/audit/rate-limit-hits/constants.ts` |
| `Sentiment` (TS) | positive \| neutral \| negative \| loading \| error |  | `src/components/clima/SentimentBadge.tsx` |
| `SyncStatus` (TS) | synced \| syncing \| local_only \| error |  | `src/components/pinned/SyncStatusBadge.tsx` |
| `SyncSource` (TS) | local \| storage-event \| visibility \| poll \| server \| realtime |  | `src/components/pinned/SyncStatusBadge.tsx` |
| `CycleKind` (TS) | 90 \| 180 \| 360 |  | `src/hooks/evaluations.types.ts` |
| `ObjectiveScope` (TS) | individual \| team \| company |  | `src/hooks/objectives.types.ts` |
| `ObjectiveStatus` (TS) | not_started \| in_progress \| at_risk \| completed \| cancelled |  | `src/hooks/objectives.types.ts` |
| `MeetingStatus` (TS) | scheduled \| completed \| cancelled |  | `src/hooks/oneonone.types.ts` |
| `PDIActionType` (TS) | training \| meeting \| book \| project \| mentoring \| feedback \| other |  | `src/hooks/pdi.types.ts` |
| `PDIPriority` (TS) | low \| medium \| high |  | `src/hooks/pdi.types.ts` |
| `AgendaKind` (TS) | training \| one_on_one |  | `src/hooks/useAgenda.ts` |
| `AgendaBucket` (TS) | overdue \| today \| tomorrow \| next_7 \| next_30 \| later |  | `src/hooks/useAgenda.ts` |
| `AppRole` (TS) | admin \| gestor \| colaborador |  | `src/hooks/useAuth.tsx` |
| `CalibrationStatus` (TS) | draft \| in_progress \| closed |  | `src/hooks/useCalibration.ts` |
| `CalibrationItemStatus` (TS) | pending \| discussed \| approved |  | `src/hooks/useCalibration.ts` |
| `CleanupComparisonVerdict` (TS) | improvement \| regression \| no_change \| insufficient \| inconclusive \| no_marker \| no_job |  | `src/hooks/useCleanupIndexComparison.ts` |
| `SurveyKind` (TS) | full \| pulse |  | `src/hooks/useClimate.ts` |
| `SurveyRecurrence` (TS) | none \| weekly \| biweekly \| monthly |  | `src/hooks/useClimate.ts` |
| `GroupDimension` (TS) | department \| job_title \| location \| manager |  | `src/hooks/useClimate.ts` |
| `FallbackMode` (TS) | auto \| forced-on \| forced-off |  | `src/hooks/useDndFallbackDetection.ts` |
| `FallbackSource` (TS) | manual \| error \| no-drop \| sensor-timeout |  | `src/hooks/useDndFallbackDetection.ts` |
| `InsightKind` (TS) | monthly_summary \| risk_alert \| leadership_score |  | `src/hooks/useEngagementInsights.ts` |
| `RiskLevel` (TS) | critico \| alto \| medio \| baixo \| sem_amostra |  | `src/hooks/useEngagementInsights.ts` |
| `FeedbackFilter` (TS) | all \| received \| sent |  | `src/hooks/useFeedbacks.ts` |
| `GeoStatus` (TS) | idle \| requesting \| granted \| denied \| unavailable \| error |  | `src/hooks/useGeolocation.ts` |
| `OPINION_CATEGORIES` (TS) | "Ambiente de trabalho", "Liderança", "Processos", "Remuneração", "Carreira", "Saúde e bem-estar", "Outro", |  | `src/hooks/useOpinionChannel.ts` |
| `PIMTable` (TS) | employee_dependents \| employee_emergency_contacts \| employee_addresses \| employee_documents \| employee_work_experience \| employee_education \| employee_skills \| employee_languages |  | `src/hooks/usePIM.ts` |
| `RateLimitHitsPeriod` (TS) | all \| 1h \| today \| 7d \| 30d |  | `src/hooks/useRateLimitHits.ts` |
| `RateLimitHitsSortBy` (TS) | created_at \| hit_count |  | `src/hooks/useRateLimitHits.ts` |
| `RateLimitHitsSortDir` (TS) | asc \| desc |  | `src/hooks/useRateLimitHits.ts` |
| `AggregatedStatus` (TS) | connected \| reconnecting \| disconnected \| idle |  | `src/hooks/useRealtimeStatus.ts` |
| `RecentKind` (TS) | profile \| objective \| feedback \| training \| command |  | `src/hooks/useRecentSearches.ts` |
| `RecognitionVisibility` (TS) | public \| private |  | `src/hooks/useRecognition.ts` |
| `Criticality` (TS) | low \| medium \| high \| critical |  | `src/hooks/useSuccession.ts` |
| `RiskLevel` (TS) | low \| medium \| high |  | `src/hooks/useSuccession.ts` |
| `Readiness` (TS) | ready_now \| ready_1_2 \| ready_3_5 \| developing |  | `src/hooks/useSuccession.ts` |
| `Theme` (TS) | light \| dark \| system |  | `src/hooks/useThemeContext.ts` |
| `ResolvedTheme` (TS) | light \| dark |  | `src/hooks/useThemeContext.ts` |
| `MedicalCertificateStatus` (TS) | pendente \| validado \| recusado \| cancelado |  | `src/hooks/atestados/types.ts` |
| `MEDICAL_CERTIFICATE_TYPES` (TS) | "medico", "odontologico", "acompanhamento", "maternidade", "paternidade", "luto", "casamento", "outros", |  | `src/hooks/atestados/types.ts` |
| `PinnedSyncStatus` (TS) | synced \| syncing \| local_only \| error |  | `src/hooks/pinned/constants.ts` |
| `PinnedSyncSource` (TS) | local \| storage-event \| visibility \| poll |  | `src/hooks/pinned/constants.ts` |
| `ServerSyncSource` (TS) | server \| realtime |  | `src/hooks/pinned/serverSync.ts` |
| `ServerSyncStatus` (TS) | idle \| syncing \| synced \| error |  | `src/hooks/pinned/serverSync.ts` |
| `AbsenceType` (TS) | ferias \| atestado \| licenca \| folga \| home_office \| outro |  | `src/hooks/ponto/useAbsences.ts` |
| `AbsenceStatus` (TS) | pendente \| aprovada \| rejeitada \| cancelada |  | `src/hooks/ponto/useAbsences.ts` |
| `ManagerAbsenceFilter` (TS) | pendente \| aprovada \| rejeitada \| all |  | `src/hooks/ponto/useManagerAbsences.ts` |
| `PontoStatus` (TS) | outside \| working \| break |  | `src/hooks/ponto/usePonto.ts` |
| `PontoActionType` (TS) | check_in \| break_start \| break_end \| check_out |  | `src/hooks/ponto/usePonto.ts` |
| `AdjustmentType` (TS) | check_in \| break_start \| break_end \| check_out |  | `src/hooks/ponto/useTimeAdjustments.ts` |
| `REQUIRED_ENV_VARS` (TS) | "VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY", |  | `src/lib/env.ts` |
| `LogLevel` (TS) | silent \| error \| warn \| info \| debug |  | `src/lib/logger.ts` |
| `RealtimePostgresEvent` (TS) | INSERT \| UPDATE \| DELETE \| * |  | `src/lib/realtime.ts` |
| `RealtimeStatus` (TS) | SUBSCRIBED \| CHANNEL_ERROR \| TIMED_OUT \| CLOSED |  | `src/lib/realtime.ts` |
| `CircuitState` (TS) | CLOSED, // Operação normal OPEN, // Falha persistente, bloqueia chamadas HALF_OPEN // Testando se o serviço voltou |  | `src/lib/resilience.ts` |
| `FeedbackTrendKey` (TS) | praise \| constructive \| suggestion \| request |  | `src/lib/dashboard/aggregate.ts` |
| `MONTH_LABELS` (TS) | "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez", |  | `src/lib/dashboard/aggregate.ts` |
| `BAR_COLORS` (TS) | "hsl(270 60% 55%)", "hsl(142 70% 45%)", "hsl(38 92% 50%)", "hsl(210 90% 55%)", "hsl(280 70% 60%)", "hsl(0 84% 60%)", |  | `src/lib/dashboard/aggregate.ts` |
| `CltViolationCode` (TS) | interjornada_below_11h \| intraday_break_missing \| intraday_break_too_short \| daily_hours_exceeded |  | `src/lib/ponto/cltCompliance.ts` |
| `CltSeverity` (TS) | warning \| critical |  | `src/lib/ponto/cltCompliance.ts` |
| `CompensationSeverity` (TS) | ok \| warning \| critical |  | `src/lib/ponto/compensation.ts` |
| `DateRange` (TS) | all \| 7 \| 30 \| 90 |  | `src/lib/ponto/history.ts` |
| `PerimeterStatus` (TS) | inside \| outside \| unknown |  | `src/lib/ponto/history.ts` |
| `AdjustmentFilter` (TS) | all \| pending \| approved \| rejected \| none |  | `src/lib/ponto/history.ts` |
| `SortKey` (TS) | date \| total \| perimeter |  | `src/lib/ponto/history.ts` |
| `SortDir` (TS) | asc \| desc |  | `src/lib/ponto/history.ts` |
| `PAGE_SIZE_OPTIONS` (TS) | 30, 50, 100 |  | `src/lib/ponto/history.ts` |
| `MONTHLY_CSV_HEADER` (TS) | "Data", "Dia da semana", "Entrada", "Sa\u00edda", "Marca\u00e7\u00f5es", "Minutos trabalhados", "Horas trabalhadas", "Meta (min)", "Saldo (min)", "Feriado", "Aus\u00eancia", "Observa\u00e7\u00e3o", |  | `src/lib/ponto/monthlyConsolidation.ts` |
| `MONTHLY_PDF_HEADER` (TS) | "Data", "Dia", "Marca\u00e7\u00f5es", "Trabalhado", "Meta", "Saldo", "Observa\u00e7\u00e3o", |  | `src/lib/ponto/monthlyConsolidation.ts` |
| `PerimeterStatus` (TS) | inside \| outside \| unknown |  | `src/lib/ponto/perimeter.ts` |
| `NotificacoesDateRange` (TS) | 7d \| 30d \| 90d \| custom \| all |  | `src/pages/notificacoes/filters.ts` |
| `Category` (TS) | all \| feedback \| oneonone \| evaluation \| other |  | `src/pages/notificacoes/types.ts` |
| `DateRange` (TS) | 7d \| 30d \| 90d \| custom \| all |  | `src/pages/notificacoes/types.ts` |
| `SortOrder` (TS) | newest \| oldest |  | `src/pages/notificacoes/types.ts` |
| `ReadFilter` (TS) | all \| read \| unread |  | `src/pages/notificacoes-historico/types.ts` |
| `StatusKind` (TS) | subscribed \| reconnecting \| error \| closed \| pending |  | `src/pages/status/types.ts` |
| `CatalogFilter` (TS) | all \| overdue \| soon \| no_due |  | `src/pages/treinamentos/types.ts` |
| `SummaryTone` (TS) | primary \| destructive \| warning \| muted |  | `src/pages/treinamentos-visao-geral/SummaryCard.tsx` |
| `AlertBucket` (TS) | overdue \| today \| soon |  | `src/pages/treinamentos-visao-geral/types.ts` |

## Dados de referência (seed — planos, categorias, perfis fixos)

| Tabela | Colunas | Valores | Origem |
|---|---|---|---|
| `i18n_translations` | `language_code, namespace, key, value, description` | `('pt-BR', 'nav', 'dashboard', 'Dashboard', 'Item do menu lateral'), ('pt-BR', 'nav', 'plano_carreira', 'Plano de Carreira', 'Item do menu lateral'), ('pt-BR', 'nav', 'pdi', 'PDI', 'Item do menu lateral'), ('pt-BR', 'nav', 'avaliacao', 'Avaliação de Desempenho', 'Item do menu lateral'), ('pt-BR', 'nav', 'sucessao', 'Sucessão e Talentos', 'Item do menu lateral'), ('pt-BR', 'nav', 'metas', 'Metas e O …` | `supabase/migrations/20270106140000_i18n_translations_seed.sql` |

## Auditoria de consistência (código × schema) — trate como NÃO VERIFICADO

> `status`: inclui estados só de UI/realtime (ex.: `uploading`, `SUBSCRIBED`) que nunca vão ao banco — confira o arquivo antes de concluir que falta valor no enum.

| Tipo | Problema | Onde |
|---|---|---|
| status | valor `succeeded` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/audit/AnalyzeHotTablesCard.tsx`<br>`compara:src/components/audit/CleanupIndexComparisonCard.tsx`<br>`compara:src/components/audit/CleanupRecentDurationCard.tsx`<br>`compara:src/components/audit/CronJobsTab.tsx` |
| status | valor `running` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/audit/CleanupRecentDurationCard.tsx`<br>`compara:src/components/audit/CronJobsTab.tsx`<br>`compara:src/components/audit/CronRunsTab.tsx`<br>`compara:src/components/audit/JobDetailsSheet.tsx` |
| status | valor `starting` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/audit/CleanupRecentDurationCard.tsx`<br>`compara:src/components/audit/CronRunsTab.tsx`<br>`compara:src/components/audit/JobHistoryView.tsx` |
| status | valor `na` para `status` usado no código não existe em nenhum enum do banco/TS | `escreve:src/components/audit/RateLimitHitsSummaryCard.tsx` |
| status | valor `fail` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/audit/RateLimitHitsSummaryCard.tsx` |
| status | valor `verified` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/configuracoes/SecurityTab.tsx` |
| status | valor `saving` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/oneonone/MeetingNotesEditor.tsx` |
| status | valor `saved` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/oneonone/MeetingNotesEditor.tsx` |
| status | valor `Status` para `status` usado no código não existe em nenhum enum do banco/TS | `escreve:src/lib/auditDiff.ts` |
| status | valor `current` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/PlanoCarreira.tsx` |
| status | valor `next` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/PlanoCarreira.tsx` |
| status | valor `done` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/PlanoCarreira.tsx` |
| status | valor `future` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/PlanoCarreira.tsx` |
| status | valor `before` para `phase` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/audit/CleanupIndexComparisonCard.tsx`<br>`escreve:src/hooks/useCleanupIndexComparison.ts` |
| status | valor `after` para `phase` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/audit/CleanupIndexComparisonCard.tsx` |
| coluna | coluna `entry_type` usada no código não existe no schema de `time_entries` |  |
| coluna | coluna `recorded_at` usada no código não existe no schema de `time_entries` |  |
| coluna | coluna `user_id` usada no código não existe no schema de `holidays` |  |
| coluna | coluna `daily_work_hours` usada no código não existe no schema de `time_configurations` |  |
| tabela | tabela `a` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.fixture.mjs` |
| tabela | tabela `avatars` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs`<br>`src/components/configuracoes/ProfileTab.tsx` |
| tabela | tabela `contacts` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `dashboard_table` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `emails` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `fantasma` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.fixture.mjs` |
| tabela | tabela `fixture_table` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `flags` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `ghost_table` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `payments` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `runtime_table` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `so_teste` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.fixture.mjs` |
| tabela | tabela `t` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.fixture.mjs` |
| tabela | tabela `t1` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.fixture.mjs` |
| tabela | tabela `tools_runtime` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `tx` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.fixture.mjs` |
| rls | `employee_languages`: RLS ligado sem nenhuma política → só service_role acessa | `src/hooks/usePIM.ts` |
| rls | `employee_skills`: RLS ligado sem nenhuma política → só service_role acessa | `src/hooks/usePIM.ts` |
| rls | `user_career_progress`: front faz UPDATE mas nenhuma política RLS permite UPDATE → vai falhar/retornar vazio para usuários | `src/pages/PlanoCarreira.tsx` |
| rls | `v_headcount_por_departamento`: acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useHeadcount.ts` |
| edge | edge function `dashboard-edge` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `fixture-edge` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `ghost-edge` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `inexistente` invocada mas não existe em supabase/functions/ | `scripts/ai-context/cenarios.fixture.mjs` |
| edge | edge function `orphan-fn` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `other` invocada mas não existe em supabase/functions/ | `scripts/ai-context/cenarios.fixture.mjs` |
| edge | edge function `runtime-fn` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `runtime-missing` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `tools-edge` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `dashboard_rpc` chamada mas não definida nas migrations/types | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `demo` chamada mas não definida nas migrations/types | `scripts/supabase_snapshot/test_snapshot.py` |
| rpc | RPC `fixture_rpc` chamada mas não definida nas migrations/types | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `fn` chamada mas não definida nas migrations/types | `scripts/supabase_snapshot/snapshot.py` |
| rpc | RPC `ghost_rpc` chamada mas não definida nas migrations/types | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `is_admin` chamada mas não definida nas migrations/types | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `nome` chamada mas não definida nas migrations/types | `scripts/supabase_snapshot/snapshot.py` |
| rpc | RPC `r1` chamada mas não definida nas migrations/types | `scripts/ai-context/cenarios.fixture.mjs` |
| rpc | RPC `runtime_rpc` chamada mas não definida nas migrations/types | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `tools_rpc` chamada mas não definida nas migrations/types | `scripts/ai-context/gerar.unit.mjs` |
| dinâmico | 2 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `scripts/regras_negocio/generate.py` |
| dinâmico | 3 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `src/hooks/useOrganization.ts` |
| dinâmico | 4 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `src/hooks/usePIM.ts` |
| dinâmico | 2 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `src/hooks/atestados/useMedicalCertificates.ts` |
| dinâmico | 1 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `src/lib/reportQuery.ts` |
| dinâmico | 1 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `supabase/functions/gdpr-export-user-data/index.ts` |

## Lacunas — o que este contexto NÃO consegue responder (perguntas para o dono do negócio)

- Nenhuma regra manual em `manual/`: prazos, limites, exceções comerciais, quem aprova o quê — só o negócio sabe.
- `time_records.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `payroll_records.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `benefits.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `user_career_progress.requirements_status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `locations.state` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `employee_addresses.state` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `v_ausencias_calendar.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `v_ausencias_mensal.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `v_ausencias_por_status.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `v_avaliacoes_por_ciclo.ciclo_status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `v_clima_por_pesquisa.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `v_onboarding_progresso.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `v_pdi_progresso.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `v_recrutamento_pipeline.status_vaga` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- 146/148 tabelas sem `COMMENT ON TABLE` — o significado de negócio não está no schema: `profiles`, `user_roles`, `evaluation_cycles`, `competencies`, `evaluations`, `evaluation_ratings`, `objectives`, `key_results`, `key_result_updates`, `pdi_plans`, `pdi_actions`, `one_on_ones` …
- Há tabelas usadas no código sem migration no repo — o schema real pode ter sido alterado pelo painel.

## Regras manuais presentes

_nenhuma — copie `manual/TEMPLATE-regras-de-negocio.md`_
