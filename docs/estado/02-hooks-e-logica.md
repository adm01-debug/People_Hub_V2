# 02 — Hooks e Camada de Lógica

> Auditoria por medição direta do código em `src/hooks/`. Toda afirmação abaixo cita `caminho:linha`.
> **Não houve acesso ao banco em runtime.** Nada aqui afirma que uma tabela/RPC existe no Postgres,
> que está populada, ou que um job rodou — apenas que o **código do frontend a invoca**.

## Resumo (contagem por classificação com denominador)

| Classificação | Qtde | Denominador |
|---|---|---|
| ✅ IMPLEMENTADO_TOTAL | 75 | 90 |
| 🟨 IMPLEMENTADO_PARCIAL | 14 | 90 |
| 🟦 SUGERIDO_OU_INICIADO | 0 | 90 |
| ⬛ MORTO_OU_ABANDONADO | 1 | 90 |

Notas metodológicas:
- 8 dos 90 arquivos não são hooks: 4 são módulos de tipos (`evaluations.types.ts`, `objectives.types.ts`,
  `oneonone.types.ts`, `pdi.types.ts`) e 4 são módulos internos do store de favoritos
  (`pinned/constants.ts`, `pinned/history.ts`, `pinned/serverSync.ts`, `pinned/storage.ts`, `pinned/store.ts` — 5, na verdade).
  Eles foram classificados pelo mesmo critério (consumidor comprovado fora do próprio arquivo).
- Vários hooks são **somente leitura por projeto** (painéis de auditoria, diagnósticos, agenda).
  Nesses, a ausência de mutation não foi penalizada; a coluna "O que falta" registra o fato.
- O único critério que rebaixou hooks para 🟨 foi evidência concreta: erro engolido, dado fixo no código,
  export sem consumidor, ou bug de sobrescrita.

---

## Tabela de evidência

| Hook (arquivo:linha) | O que faz | Consumidor (arquivo:linha) | Tabelas/RPCs tocadas | Classificação | O que falta |
|---|---|---|---|---|---|
| `src/hooks/useAgenda.ts:76` (`useAgenda`) + `:56` (`bucketFor`) | Agrega treinamentos com prazo + 1:1s agendadas em buckets temporais; realtime | `src/pages/Agenda.tsx:24` | `training_enrollments`, `one_on_ones`, `trainings` (canal `agenda-rt-*`) | ✅ | Leitura por design (sem mutation) |
| `src/hooks/useAnnounce.ts:68,86,114,122` | Wrappers do `LiveAnnouncerContext` (a11y); no-op fora do provider | `src/components/audit/AuditLogTab.tsx:9` | — (sem Supabase) | ✅ | `useLiveAnnouncer` (`:122`) só aparece em testes |
| `src/hooks/useAuth.tsx:30,97` | Sessão Supabase, perfil e papéis; `hasRole` | `src/components/auth/ProtectedRoute.tsx:2` (45 arquivos fora de hooks) | `profiles`, `user_roles`, RPC `get_my_email` | 🟨 | `loadProfileAndRoles` (`:37-53`) desestrutura só `data` — erro das 3 consultas é engolido; usuário sem papel fica silenciosamente sem permissão |
| `src/hooks/useCalibration.ts:91` | Sessões de calibração + itens; CRUD completo | `src/pages/avaliacao/CalibrationTab.tsx:53` | `calibration_sessions`, `calibration_items`, `profiles` | ✅ | — |
| `src/hooks/useCareerProgress.ts:48` | Progresso de carreira do usuário | `src/components/dashboard/EvolutionCard.tsx:7` | `user_career_progress`, `career_steps`, `career_paths` | ✅ | **E506:** sem mocks. Estado inicial vazio (`EMPTY_PROGRESS` `:18-29`), leitura real de `user_career_progress` (`:66`) e `career_steps` (`:81`, `:90`, `:108`); `countRequirements` (`:41-46`) conta requisitos concluídos, percentual real (`:126`), `hasData`/`error` (`:141`) permitem tela vazia ou de erro. Nenhum literal "Júnior II"/"45%"/"3". |
| `src/hooks/useCleanupDiagnostics.ts:70,94,118,141` | Log de cleanup, EXPLAIN e execução manual (admin) | `src/components/audit/CleanupDiagnosticsView.tsx:37,59,69`; `src/components/audit/CleanupRecentDurationCard.tsx:30` | RPC `get_cleanup_run_log`, `get_cleanup_explain_log`, `explain_cleanup_rate_limits`, `run_cleanup_rate_limits_logged` | ✅ | — |
| `src/hooks/useCleanupIndexComparison.ts:92` | Compara duração do cleanup antes/depois do índice | `src/components/audit/CleanupIndexComparisonCard.tsx:316` | RPC `compare_cleanup_duration_around_index`, `get_cleanup_job_runs` | ✅ | `runsRes.error` (`:114`) é ignorado sem mensagem |
| `src/hooks/useCleanupRecentRuns.ts:16` | Execuções recentes do job de cleanup, auto-refresh 60s | `src/components/audit/CleanupRecentDurationCard.tsx:29` | RPC `get_cleanup_recent_runs` | ✅ | Leitura por design |
| `src/hooks/useCleanupRunLog.ts:18` | Log de cleanup, auto-refresh 120s | `src/components/audit/CleanupHealthCard.tsx:7` | RPC `get_cleanup_run_log` | ✅ | **Homônimo** de `useCleanupDiagnostics.ts:70` — dois hooks com o mesmo nome, mesma RPC, consumidores diferentes (duplicação) |
| `src/hooks/useClimate.ts:242` (`useClimateList`) | Cache singleton de pesquisas + perguntas + métricas + realtime | `src/pages/Clima.tsx:10` | `climate_surveys`, `survey_questions`, `survey_responses`; RPC `get_climate_enps_history`, `get_climate_metrics` | ✅ | — |
| `src/hooks/useClimate.ts:327` (`useClimateMutations`) | CRUD de pesquisas/perguntas, envio de respostas, geração de pulso | `src/pages/Clima.tsx:10` | `climate_surveys`, `survey_questions`, `survey_responses`; RPC `generate_pulse_occurrence` | ✅ | — |
| `src/hooks/useClimate.ts:531` (`useClimateComments`) | Comentários livres anonimizados, paginado | `src/components/clima/CommentsTab.tsx:17` | RPC `get_survey_text_responses` | ✅ | Leitura por design |
| `src/hooks/useClimate.ts:600` (`useClimateHeatmap`) | Heatmap depto×dimensão com k-anonimato | `src/components/clima/HeatmapTab.tsx:8` | RPC `get_climate_heatmap` | ✅ | Leitura por design |
| `src/hooks/useCompensationAlertsByUser.ts:28` | Alertas de compensação de banco de horas por usuário | `src/components/ponto/CompensationAlertsUserDialog.tsx:10` | RPC `get_compensation_alerts_by_user` | ✅ | Leitura por design |
| `src/hooks/useCronJobHistory.ts:16` | Histórico de execuções de um cron job | `src/components/audit/JobHistoryView.tsx:11` | RPC `get_cron_job_history` | ✅ | Leitura por design |
| `src/hooks/useCronJobs.ts:17` | Status dos cron jobs | `src/components/audit/CronJobsTab.tsx:11` | RPC `get_cron_jobs_status` | ✅ | Leitura por design |
| `src/hooks/useCronRuns.ts:16` | Detalhe das execuções recentes | `src/components/audit/CronRunsTab.tsx:11` | RPC `get_cron_run_details` | ✅ | Leitura por design |
| `src/hooks/useCycleConfig.ts:71` | Competências ponderadas do ciclo, progresso, notas, geração de matriz | `src/components/evaluation/CycleProgressPanel.tsx:5` | `cycle_competencies`; RPC `get_cycle_progress`, `get_weighted_scores`, `generate_cycle_assignments` | ✅ | — |
| `src/hooks/useDashboard.ts:376` | KPIs, gráficos, atividades e próximos itens do dashboard; realtime | `src/pages/Dashboard.tsx:45` | `objectives`, `feedbacks`, `one_on_ones`, `training_enrollments`, `evaluations`, `climate_surveys`, `pdi_actions`, `survey_responses`, `evaluation_ratings` | 🟨 | `fetchDashboardMain` (`:101-325`) nunca lê `.error` das 10 consultas paralelas — cada falha vira `?? []` e o KPI mostra 0 sem indicar erro |
| `src/hooks/useDbConnectionsStats.ts:24` | Estatísticas de conexões do Postgres (admin) | `src/components/audit/DbConnectionsCard.tsx:6` | RPC `get_db_connections_stats` | ✅ | Leitura por design |
| `src/hooks/useDbStorageStats.ts:25` | Tamanho do banco e das maiores tabelas (admin) | `src/components/audit/DbStorageCard.tsx:8` | RPC `get_db_storage_stats` | ✅ | Leitura por design |
| `src/hooks/useDebounce.ts:6` | Debounce genérico de valor | `src/components/evaluation/EvaluationForm.tsx:13` | — | ✅ | Utilitário puro |
| `src/hooks/useDevelopmentReport.ts:78` | Relatório de desenvolvimento (treinamentos + PDI), KPIs e séries | `src/pages/RelatorioDesenvolvimento.tsx:41` | `training_enrollments`, `pdi_actions` | 🟨 | `fetchAll` (`:83-105`) descarta `enrollRes.error`/`actionsRes.error`; falha vira relatório vazio sem aviso |
| `src/hooks/useDndFallbackDetection.ts:135` | Detecta falha de drag-and-drop e liga fallback por setas | `src/components/layout/global-search/PinnedSection.tsx:26` | localStorage (`pinnedDndFallback`) | ✅ | Sem Supabase por design |
| `src/hooks/useEngagement.ts:85` (`useEngagementTaxonomy`) | Pilares e fatores de engajamento | `src/components/clima/QuestionEditor.tsx:10` | `engagement_pillars`, `engagement_factors` | ✅ | Leitura por design |
| `src/hooks/useEngagement.ts:134` (`useEngagementScores`) | Scores por pilar/fator com k-anonimato | `src/components/clima/PillarsTab.tsx:10` | RPC `get_engagement_scores` | ✅ | Leitura por design |
| `src/hooks/useEvaluationDetail.ts:12` | Detalhe da avaliação + salvar/submeter | `src/components/evaluation/EvaluationForm.tsx:11` | `evaluations`, `evaluation_ratings`, `competencies` | 🟨 | `load` (`:21-47`) ignora erro das 3 consultas (`evalRes`/`ratingsRes`/`compsRes`); formulário abre vazio sem explicar |
| `src/hooks/useEvaluationMutations.ts:8` | CRUD de ciclos e criação (unitária/em massa) de avaliações | `src/pages/Avaliacao.tsx:5` | `evaluation_cycles`, `evaluations` | ✅ | — |
| `src/hooks/useEvaluationsList.ts:86` + `:24` (`fetchEvaluationRatings`) | Ciclos, competências e avaliações do usuário; realtime | `src/pages/avaliacao/useAvaliacaoData.ts:3` | `evaluation_cycles`, `competencies`, `evaluations`, `evaluation_ratings` | 🟨 | Erros são lançados e capturados pelo TanStack mas **nunca exibidos** (sem `meta.errorToast` nem `useEffect` de erro, ao contrário de `useObjectivesList.ts:177`) |
| `src/hooks/useFeatureFlag.ts:5` | Lê `feature_flags` e resolve rollout percentual por hash do user id | **nenhum** | `feature_flags` | ⬛ | Sem consumidor em todo o repositório (prova na seção "Hooks sem consumidor") |
| `src/hooks/useFeedbacks.ts:100,176,241,292` | Lista, mutations, lista de perfis e métricas de feedback; realtime | `src/pages/Feedback.tsx:9`; `src/components/feedback/FeedbackForm.tsx:12` | `feedbacks`, `feedback_reactions`, `profiles`; RPC `get_feedback_metrics` | ✅ | — |
| `src/hooks/useGeolocation.ts:23` | Geolocalização do navegador com estados semânticos | `src/components/ponto/LocationCard.tsx:4` | — (Web API) | ✅ | Sem Supabase por design |
| `src/hooks/useGlobalSearchIndex.ts:111` | Índice de busca global (perfis, objetivos, feedbacks, treinamentos) com cache TTL 60s | `src/components/layout/GlobalSearch.tsx:14` | `profiles`, `objectives`, `feedbacks`, `trainings` | 🟨 | `fetchIndex` (`:52-98`) nunca lê `.error`; falha só chega em `console.warn` (`:126`) — busca fica vazia sem sinal na UI |
| `src/hooks/useHeadcount.ts:9` | Headcount por departamento (view) | `src/components/dashboard/HeadcountWidget.tsx:4` | `v_headcount_por_departamento` | 🟨 | `.from("v_headcount_por_departamento" as never)` (`:14`) — o cast `as never` indica que a view **não** está no schema tipado gerado; qualquer divergência de nome/coluna só falha em runtime |
| `src/hooks/useHighContrastShortcut.ts:50` | Atalho global Alt+Shift+H para alto contraste, com guardas de IME/campos editáveis | `src/components/layout/AppLayout.tsx:10` | — | ✅ | — |
| `src/hooks/useHighlightFromQuery.ts:8` | Destaca e rola até `#hl-{id}` a partir de query param | `src/pages/Treinamentos.tsx:15` | — | ✅ | — |
| `src/hooks/useI18n.tsx:26,90,96` | Provider de i18n: carrega idiomas e traduções do banco, expõe `t()` | `src/App.tsx:12,86` (apenas `I18nProvider`) | `i18n_languages`, `i18n_translations` | 🟨 | **`useI18n()` e `useTranslation()` não são chamados por nenhum componente** (`grep -rn 'useI18n()\|useTranslation()' src` fora de hooks → 0 resultados). O provider baixa traduções que ninguém consome |
| `src/hooks/useKeywordCloud.ts:10` | Nuvem de palavras dos comentários de uma pesquisa | `src/components/clima/CommentsTab.tsx:122` | RPC `get_survey_keyword_cloud` | ✅ | Leitura por design |
| `src/hooks/useLearningPaths.ts:33` | Trilhas, itens, matrículas, badges e pontos; CRUD de trilha | `src/pages/treinamentos/TrilhasTab.tsx:26` | `learning_paths`, `learning_path_items`, `learning_path_enrollments`, `learning_badges`, `learning_points_log` | ✅ | — |
| `src/hooks/useLearningPaths.ts:237` (`useLearningLeaderboard`) | Ranking de aprendizagem | `src/pages/treinamentos/RankingAprendizagemTab.tsx:6` | RPC `get_learning_leaderboard` | ✅ | Erro só em `console.error` (`:248`) |
| `src/hooks/useLeaveWorkflow.ts:29,44,62,78,109,128` | Workflow de licenças: tipos, aprovações pendentes, saldo, submissão, decisão, cancelamento | `src/pages/AusenciasWorkflow.tsx:12-16,22-25,34` | `leave_types`, `leave_approvals`; RPC `leave_balance_remaining`, `submit_leave_request`, `decide_leave_approval`, `cancel_leave_request` | 🟨 | `useCancelLeaveRequest` (`:128`) **não tem consumidor** — a RPC `cancel_leave_request` está cabeada no front mas nenhuma tela a dispara |
| `src/hooks/useNineBox.ts:107` | Matriz Nine Box do ciclo + posicionamento manual | `src/pages/avaliacao/NineBoxTab.tsx:31` | `nine_box_configs`, `nine_box_placements`; RPC `get_nine_box_matrix` | ✅ | — |
| `src/hooks/useNotifications.ts:56` (`createNotification`) + `:89` (`useNotifications`) | Cria notificação via RPC com cooldown 5s; lista/marca lidas com rollback otimista; realtime | `src/components/notifications/NotificationsBell.tsx:10`; `src/pages/DemoFeedbackAnnounce.tsx:9` | `notifications`; RPC `notify_user` | ✅ | — |
| `src/hooks/useObjectiveMutations.ts:8` | CRUD de objetivos, KRs e updates de progresso com controle de versão | `src/components/objectives/ObjectiveForm.tsx:11` | `objectives`, `key_results`, `key_result_updates` | ✅ | — |
| `src/hooks/useObjectivesList.ts:150` | Lista de OKRs + períodos + métricas agregadas; realtime; toast de erro | `src/pages/Metas.tsx:13` | `objectives`; RPC `get_okr_metrics`, `get_okr_periods` | ✅ | — |
| `src/hooks/useOneOnOneMutations.ts:12` | CRUD completo de 1:1, tópicos e ações; notificações | `src/pages/OneOnOne.tsx:12` | `one_on_ones`, `one_on_one_topics`, `one_on_one_actions` | ✅ | — |
| `src/hooks/useOneOnOnesList.ts:166` | Lista de 1:1 (janela 12 meses), liderados diretos e KPIs; realtime; toast de erro | `src/pages/OneOnOne.tsx:11` | `one_on_ones`, `profiles`; RPC `get_one_on_one_metrics` | ✅ | — |
| `src/hooks/useOrganization.ts:55,69,83,97,111,143,167` | Estrutura organizacional (locais, departamentos, cargos, faixas, status) + upsert/delete genéricos | `src/pages/Organizacao.tsx:23-29,181-182` | `locations`, `departments`, `job_titles`, `pay_grades`, `employment_statuses` | ✅ | — |
| `src/hooks/usePDIByEmployee.ts:32` | Filtra o PDI central por colaborador e deriva métricas | `src/pages/PDIEmployee.tsx:36` | `profiles` (+ herda `usePDIList`) | 🟨 | A busca de perfil (`:46-50`) descarta `error`; página fica sem cabeçalho sem explicação |
| `src/hooks/usePDIList.ts:46` | Planos + ações em uma query (embed); realtime; toast de erro | `src/pages/PDI.tsx:9` | `pdi_plans`, `pdi_actions` | ✅ | — |
| `src/hooks/usePDIMutations.ts:13` | CRUD de planos/ações com controle de versão e anúncios a11y | `src/components/pdi/PDIPlanCard.tsx:16` | `pdi_plans`, `pdi_actions` | ✅ | — |
| `src/hooks/usePIM.ts:145-256` (12 exports) | CRUD do PIM expandido (dependentes, contatos, endereços, documentos, experiência, formação, skills, idiomas) | `src/pages/MeuPerfil.tsx:13-16,76,344-353` | `employee_dependents`, `employee_emergency_contacts`, `employee_addresses`, `employee_documents`, `employee_work_experience`, `employee_education`, `employee_skills`, `employee_languages`, `skills_catalog`, `languages_catalog` | ✅ | Tabela vem de variável (`.from(table)` em `:135,228,231,247`) — não aparece em grep literal |
| `src/hooks/usePeopleAnalytics.ts:97` | Indicadores consolidados de People Analytics, normalizados defensivamente | `src/pages/PeopleAnalytics.tsx:67` | RPC `get_people_analytics` | ✅ | Leitura por design |
| `src/hooks/usePinnedLimit.ts:51` | Limite configurável de itens fixados, cache local + upsert | `src/components/layout/GlobalSearch.tsx:17`; `src/components/pinned/PinnedLimitCard.tsx:11-12` | `user_preferences` | ✅ | — |
| `src/hooks/usePinnedSearches.ts:63,143,152,168` | API pública do store de favoritos (pin/unpin/reorder/clear, status de sync, histórico de remoção) | `src/components/layout/GlobalSearch.tsx:16`; `src/components/layout/global-search/PinnedSection.tsx:22`; `src/components/pinned/RemovalHistoryPanel.tsx:5` | (via `pinned/*`) `user_pinned_searches`; RPC `replace_user_pinned` | ✅ | `setPinnedStateDirect` (`:143`) só é consumido por `usePinnedUndoStack.ts:3` e testes — é por design (uso restrito ao undo) |
| `src/hooks/usePinnedUndoStack.ts:141,183,194` | Pilha de undo (TTL 30s, capacidade 5) classificando reorder/remove/clear | `src/components/layout/GlobalSearch.tsx:28`; `src/components/layout/global-search/hooks/useUndoMutationToast.ts:3` | — (memória) | ✅ | `__resetPinnedUndoStackForTests` (`:201`) é helper de teste |
| `src/hooks/useRateLimitHitTypes.ts:11` | Tipos distintos de rate-limit hits para o filtro | `src/components/audit/RateLimitHitsTab.tsx:8` | RPC `get_rate_limit_hit_types` | ✅ | Erro só em `console.warn` (`:28`) |
| `src/hooks/useRateLimitHits.ts:51` | Lista paginada/filtrada de rate-limit hits | `src/components/audit/RateLimitHitsTab.tsx:7` | RPC `get_rate_limit_hits` | ✅ | Leitura por design |
| `src/hooks/useRateLimitHitsSummary.ts:26` | Top destinatário + buckets horários de rate-limit | `src/components/audit/RateLimitHitsSummaryCard.tsx:10` | RPC `get_rate_limit_hits_summary` | 🟨 | **Bug**: `setHourlyBuckets` é chamado duas vezes (`:52` e `:53`); a segunda sobrescreve o valor normalizado por `asArray` com o payload cru `payload?.hourly_buckets ?? []`, anulando a defesa contra payload não-array |
| `src/hooks/useRealtimeInstabilityToast.ts:25` | Toast de instabilidade de realtime com throttle 10min e botão de reconexão | `src/components/layout/AppLayout.tsx:11` | — (emitter de `@/lib/realtime`) | ✅ | — |
| `src/hooks/useRealtimeStatus.ts:54` | Agrega status de todos os canais realtime | `src/components/layout/RealtimeStatusDot.tsx:2` | — (emitter) | ✅ | — |
| `src/hooks/useRecentSearches.ts:60` | Buscas recentes em localStorage com sync cross-tab | `src/components/layout/GlobalSearch.tsx:15` | localStorage (`recentSearches`) | ✅ | Sem Supabase por design |
| `src/hooks/useRecognition.ts:224` | Mural de reconhecimento: valores, feed, pessoas, métricas e todas as mutations | `src/pages/Reconhecimento.tsx:49` | `recognitions`, `recognition_reactions`, `company_values`, `profiles`; RPC `get_recognition_metrics` | ✅ | — |
| `src/hooks/useSecurityAlertSettings.ts:18` | Lê e grava thresholds de alerta de segurança | `src/components/audit/SecurityAlertSettingsCard.tsx:9` | `security_alert_settings`, `profiles`; RPC `update_security_alert_settings` | ✅ | — |
| `src/hooks/useSecurityAuditByActor.ts:32` | Auditoria filtrada por ator | `src/components/audit/SecurityAuditActorDialog.tsx:10` | RPC `get_security_audit_by_actor` | ✅ | Leitura por design |
| `src/hooks/useSecurityAuditLog.ts:37` | Log de auditoria paginado com 7 filtros | `src/components/audit/AuditLogTab.tsx:8` | RPC `get_security_audit_log` | ✅ | Leitura por design |
| `src/hooks/useSentimentAnalysis.ts:25` | Classifica sentimento de comentários via Edge Function, com cache por hash e circuit breaker | `src/components/clima/CommentsTab.tsx:19` | Edge Function `analyze-sentiment` | ✅ | — |
| `src/hooks/useSlowQueries.ts:22` | Snapshot de `pg_stat_statements` (admin) | `src/components/audit/SlowQueriesCard.tsx:9` | RPC `get_slow_queries` | ✅ | Leitura por design |
| `src/hooks/useSuccession.ts:186` | Planos de sucessão, candidatos, talent pools e membros; CRUD completo | `src/pages/Sucessao.tsx:60` | `succession_plans`, `succession_candidates`, `talent_pools`, `talent_pool_members`, `profiles` | ✅ | — | **E506:** `exceedsTextLimit`/`SUCCESSION_TEXT_MAX = 2000`/`SUCCESSION_TEXT_LIMIT_MESSAGE` (`:10-16`) com guarda nos 4 callbacks (`:252-253` plano, `:280-281` sucessor, `:317-318` grupo, `:346-347` integrante); `23505` traduzido em "Esta pessoa já é sucessora neste cargo." (`:288-289`) e "Esta pessoa já está neste grupo." (`:354-355`). |
| `src/hooks/useSurveyDateDiagnostics.ts:27` | Detecta drift de fuso em datas de pesquisas (diagnóstico) | `src/components/audit/SurveyDateDiagnosticsView.tsx:18` | `climate_surveys` | ✅ | Leitura por design |
| `src/hooks/useTheme.tsx:35` (`ThemeProvider`) | Provider de tema + alto contraste, com `prefers-color-scheme`/`prefers-contrast` | `src/App.tsx:11,81` | localStorage | ✅ | — |
| `src/hooks/useThemeContext.ts:17,22` | Contexto e hook `useTheme` | `src/components/layout/AppHeader.tsx:18`; `src/components/configuracoes/AccessibilityTab.tsx:5`; `src/components/a11y/HighContrastFab.tsx:4` | — | ✅ | — |
| `src/hooks/useTrainings.ts:185` (`useTrainingsList`) | Cache singleton de cursos + matrículas + métricas agregadas; realtime | `src/pages/treinamentos-visao-geral/useVisaoGeralData.ts:3` | `trainings`, `training_enrollments`, `training_reviews`; RPC `get_trainings_metrics` | ✅ | — |
| `src/hooks/useTrainings.ts:258` (`useTrainingMutations`) | Matrícula, matrícula em massa, progresso, certificado, CRUD de curso, avaliação | `src/pages/Treinamentos.tsx:39` | `training_enrollments`, `trainings`, `training_reviews` | ✅ | `certificate_url` é gerado como pseudo-URL local `cert://${enrollmentId}/...` (`:301`) — valor mágico, não é um arquivo real |
| `src/hooks/useUnsavedChangesWarning.ts:7` | Aviso `beforeunload` com formulário sujo | `src/components/evaluation/EvaluationForm.tsx:12` | — | ✅ | — |
| `src/hooks/useViewPreferences.ts:52` | Preferências por view: localStorage + nuvem, realtime cross-device, fila offline | `src/components/audit/audit-log/useAuditLogFilters.ts:3` (8 consumidores) | `user_view_preferences` (canal `view-prefs:*`, `postgres_changes`) | ✅ | — |
| `src/hooks/use-mobile.tsx:5` | Breakpoint mobile (768px) | `src/components/ui/sidebar.tsx:6` | — | ✅ | — |
| `src/hooks/use-toast.ts:166,186` | Store de toasts shadcn (`useToast`/`toast`) | `src/components/ui/use-toast.ts:1` (17 arquivos fora de hooks) | — | ✅ | `reducer` (`:71`) exportado sem consumidor externo |
| `src/hooks/ponto/useAbsences.ts:94,133,155,213` | Ausências do usuário + solicitar/revisar/cancelar; notifica solicitante | `src/components/ponto/AnalyticsCard.tsx:20`; `src/components/ponto/AbsencesCard.tsx:13-14`; `src/components/ponto/ManagerAbsencesQueue.tsx:11` | `absences`; RPC `notify_user` | ✅ | `absenceKeys` (`:55`) é consumido por `ponto/useManagerAbsences.ts:4` |
| `src/hooks/ponto/useHolidays.ts:17,59,75` | Feriados no intervalo + criar/excluir | `src/components/ponto/AnalyticsCard.tsx:19`; `src/components/ponto/HolidaysCard.tsx:10` | `holidays` | 🟨 | O `load` (`:25-30`) desestrutura só `{ data }` — erro de leitura vira lista vazia; o cálculo de banco de horas passa a contar feriados como dias úteis sem aviso |
| `src/hooks/ponto/useManagerAbsences.ts:56` | Fila de ausências do gestor com embed do solicitante | `src/components/ponto/ManagerAbsencesQueue.tsx:32` | `absences` (+ embed `profiles`) | ✅ | Sem mutation (decisão fica em `useAbsences.reviewAbsence`) |
| `src/hooks/ponto/usePerimeterConfig.ts:18` | Deriva geofencing da configuração de ponto | `src/components/ponto/LocationCard.tsx:6` | (via `useTimeConfiguration`) `time_configurations` | ✅ | Derivado, sem consulta própria |
| `src/hooks/ponto/usePonto.ts:22,53` | Marcações de ponto: histórico, status derivado e registro; realtime | `src/pages/Ponto.tsx:21` | `time_entries` (canal `ponto-rt-*`) | 🟨 | `fetchEntries` (`:70`) usa `if (!error && data)` — erro é engolido; `handleAction` (`:127`) só faz `console.error`, o usuário não sabe que a batida falhou |
| `src/hooks/ponto/useShiftConfig.ts:68` | Configuração de turno efetiva + upsert | `src/components/ponto/SignedMirrorCard.tsx:11` | `time_configurations` | ✅ | — |
| `src/hooks/ponto/useTeamAttendance.ts:22` | Heatmap de assiduidade do time | `src/components/ponto/TeamAttendanceHeatmap.tsx:7` | `profiles`, `time_entries` | ✅ | Leitura por design |
| `src/hooks/ponto/useTimeAdjustments.ts:44,125` | Ajustes de ponto do colaborador e fila do gestor com aprovação | `src/pages/Ponto.tsx:23`; `src/components/ponto/ManagerAdjustmentsQueue.tsx:11` | `time_adjustments`, `time_entries`, `profiles` | ✅ | — |
| `src/hooks/ponto/useTimeConfiguration.ts:60` | Query única cacheada de `time_configurations` (consolidação anti-N+1) | `src/hooks/ponto/usePerimeterConfig.ts:1`; `src/hooks/ponto/useShiftConfig.ts:3` (ambos consumidos por componentes) | `time_configurations` | 🟨 | `fetchTimeConfiguration` (`:51-52`) faz `if (error) return null` de propósito — falha de RLS/rede é indistinguível de "sem configuração", e o caller aplica defaults silenciosamente |
| `src/hooks/pinned/constants.ts` | Chave de storage, limites e tipos do store de favoritos | `src/hooks/pinned/store.ts:5`; `src/hooks/usePinnedSearches.ts:11`; `pinned/history.ts:1`; `pinned/storage.ts:4` | — | ✅ | Módulo de suporte |
| `src/hooks/pinned/history.ts:25-94` | Buffer in-memory de remoções (TTL 5min) para undo | `src/hooks/usePinnedSearches.ts:25-33` | — | ✅ | Módulo de suporte |
| `src/hooks/pinned/serverSync.ts:339,367,387,401` | Sync server-side dos favoritos: push debounced, retry exponencial, `sendBeacon` no `pagehide`, realtime | `src/hooks/pinned/store.ts:4,145`; `src/hooks/usePinnedSearches.ts:14` | `user_pinned_searches`; RPC `replace_user_pinned` (canal `pinned:*`, `postgres_changes`) | ✅ | `flushPushSync` (`:187-225`) monta a URL da RPC à mão com `apikey` na query string — acoplamento frágil ao endpoint REST |
| `src/hooks/pinned/storage.ts:12-169` | Parse/read/write defensivos + migração de chaves legacy | `src/hooks/pinned/store.ts:6-12`; `src/hooks/usePinnedSearches.ts:12` | localStorage | ✅ | `Math.random()` em `:169` é fallback legítimo de `crypto.randomUUID` |
| `src/hooks/pinned/store.ts:43-234` | Singleton reativo (estado + sync state + polling 2s + listeners globais) | `src/hooks/usePinnedSearches.ts:13-23` | — | ✅ | Módulo de suporte |
| `src/hooks/evaluations.types.ts` | Tipos, rótulos PT-BR e defaults do módulo de avaliação | `src/components/evaluation/CycleConfigFields.tsx:6`; `CycleForm.tsx:18`; `CycleProgressPanel.tsx:6` | — | ✅ | `DEFAULT_CYCLE_CONFIG` (`:84`) são valores fixos por design (espelham defaults do banco) |
| `src/hooks/objectives.types.ts` | Tipos de OKR | `src/hooks/useObjectivesList.ts:7`; consumido por `src/pages/Metas.tsx` via re-export | — | ✅ | — |
| `src/hooks/oneonone.types.ts` | Tipos de 1:1 | `src/hooks/useOneOnOnesList.ts:8`; 8 arquivos fora de hooks | — | ✅ | — |
| `src/hooks/pdi.types.ts` | Tipos de PDI | `src/hooks/usePDIList.ts:8`; 3 arquivos fora de hooks | — | ✅ | — |

---

## Inventário de RPCs chamadas pelo frontend

> ⚠️ Esta lista prova apenas que **o código chama** cada RPC. **Não** prova que ela existe no banco.
> Duas rotas de chamada coexistem: `supabase.rpc("...")` direto e o wrapper tipado `typedRpc("...")`
> (`src/lib/typedRpc`) — um grep só por `supabase.rpc(` perde 13 chamadas.

| RPC | Chamada em (arquivo:linha) |
|---|---|
| `cancel_leave_request` | `src/hooks/useLeaveWorkflow.ts:132` |
| `compare_cleanup_duration_around_index` | `src/hooks/useCleanupIndexComparison.ts:105` (via `typedRpc`) |
| `decide_leave_approval` | `src/hooks/useLeaveWorkflow.ts:113` |
| `explain_cleanup_rate_limits` | `src/hooks/useCleanupDiagnostics.ts:121` (via `typedRpc`) |
| `generate_cycle_assignments` | `src/hooks/useCycleConfig.ts:141` (via `typedRpc`) |
| `generate_pulse_occurrence` | `src/hooks/useClimate.ts:412` |
| `get_cleanup_explain_log` | `src/hooks/useCleanupDiagnostics.ts:105` (via `typedRpc`) |
| `get_cleanup_job_runs` | `src/hooks/useCleanupIndexComparison.ts:106` (via `typedRpc`) |
| `get_cleanup_recent_runs` | `src/hooks/useCleanupRecentRuns.ts:28` |
| `get_cleanup_run_log` | `src/hooks/useCleanupRunLog.ts:30`; `src/hooks/useCleanupDiagnostics.ts:81` (via `typedRpc`) |
| `get_climate_enps_history` | `src/hooks/useClimate.ts:111` |
| `get_climate_heatmap` | `src/hooks/useClimate.ts:614` |
| `get_climate_metrics` | `src/hooks/useClimate.ts:139` |
| `get_compensation_alerts_by_user` | `src/hooks/useCompensationAlertsByUser.ts:40` |
| `get_cron_job_history` | `src/hooks/useCronJobHistory.ts:32` |
| `get_cron_jobs_status` | `src/hooks/useCronJobs.ts:31` |
| `get_cron_run_details` | `src/hooks/useCronRuns.ts:31` |
| `get_cycle_progress` | `src/hooks/useCycleConfig.ts:34` (via `typedRpc`) |
| `get_db_connections_stats` | `src/hooks/useDbConnectionsStats.ts:39` (via `typedRpc`) |
| `get_db_storage_stats` | `src/hooks/useDbStorageStats.ts:40` (via `typedRpc`) |
| `get_engagement_scores` | `src/hooks/useEngagement.ts:140` |
| `get_feedback_metrics` | `src/hooks/useFeedbacks.ts:301` |
| `get_learning_leaderboard` | `src/hooks/useLearningPaths.ts:245` |
| `get_my_email` | `src/hooks/useAuth.tsx:44` |
| `get_nine_box_matrix` | `src/hooks/useNineBox.ts:84` (via `typedRpc`) |
| `get_okr_metrics` | `src/hooks/useObjectivesList.ts:57` |
| `get_okr_periods` | `src/hooks/useObjectivesList.ts:143` |
| `get_one_on_one_metrics` | `src/hooks/useOneOnOnesList.ts:76` |
| `get_people_analytics` | `src/hooks/usePeopleAnalytics.ts:111` |
| `get_rate_limit_hit_types` | `src/hooks/useRateLimitHitTypes.ts:25` |
| `get_rate_limit_hits` | `src/hooks/useRateLimitHits.ts:79` |
| `get_rate_limit_hits_summary` | `src/hooks/useRateLimitHitsSummary.ts:43` |
| `get_recognition_metrics` | `src/hooks/useRecognition.ts:103` |
| `get_security_audit_by_actor` | `src/hooks/useSecurityAuditByActor.ts:46` |
| `get_security_audit_log` | `src/hooks/useSecurityAuditLog.ts:77` |
| `get_slow_queries` | `src/hooks/useSlowQueries.ts:37` (via `typedRpc`) |
| `get_survey_keyword_cloud` | `src/hooks/useKeywordCloud.ts:22` |
| `get_survey_text_responses` | `src/hooks/useClimate.ts:545` |
| `get_trainings_metrics` | `src/hooks/useTrainings.ts:125` |
| `get_weighted_scores` | `src/hooks/useCycleConfig.ts:47` (via `typedRpc`) |
| `leave_balance_remaining` | `src/hooks/useLeaveWorkflow.ts:67` |
| `notify_user` | `src/hooks/useNotifications.ts:79`; `src/hooks/ponto/useAbsences.ts:200` |
| `replace_user_pinned` | `src/hooks/pinned/serverSync.ts:142`; também via HTTP direto em `src/hooks/pinned/serverSync.ts:192` (`sendBeacon`/`fetch keepalive`) |
| `run_cleanup_rate_limits_logged` | `src/hooks/useCleanupDiagnostics.ts:142` (via `typedRpc`) |
| `submit_leave_request` | `src/hooks/useLeaveWorkflow.ts:89` |
| `update_security_alert_settings` | `src/hooks/useSecurityAlertSettings.ts:68` |

**Total: 46 RPCs distintas** invocadas a partir de `src/hooks/`.

### Edge Functions invocadas

| Function | Chamada em |
|---|---|
| `analyze-sentiment` | `src/hooks/useSentimentAnalysis.ts:66` (`supabase.functions.invoke`, envolta em `withCircuitBreaker`) |

---

## Inventário de tabelas acessadas direto (`supabase.from`)

### Nomes literais (65 tabelas/views distintas)

| Tabela / view | Acessada em (arquivo:linha) |
|---|---|
| `absences` | `ponto/useAbsences.ts:103,143,162,170,215`; `ponto/useManagerAbsences.ts:64` |
| `calibration_items` | `useCalibration.ts:60,172,204` |
| `calibration_sessions` | `useCalibration.ts:48,118,119,134,149` |
| `career_steps` | `useCareerProgress.ts:81,90,108` |
| `climate_surveys` | `useClimate.ts:109,346,387,458`; `useDashboard.ts:159`; `useSurveyDateDiagnostics.ts:36` |
| `company_values` | `useRecognition.ts:140,342,343,354` |
| `competencies` | `useEvaluationDetail.ts:36`; `useEvaluationsList.ts:66` |
| `cycle_competencies` | `useCycleConfig.ts:25,108,117` |
| `departments` | `useOrganization.ts:74` |
| `employee_languages` | `usePIM.ts:177` |
| `employee_skills` | `usePIM.ts:161` |
| `employment_statuses` | `useOrganization.ts:116` |
| `engagement_factors` | `useEngagement.ts:97` |
| `engagement_pillars` | `useEngagement.ts:92` |
| `evaluation_cycles` | `useEvaluationMutations.ts:22,37,55`; `useEvaluationsList.ts:58` |
| `evaluation_ratings` | `useDashboard.ts:332`; `useEvaluationDetail.ts:35,62,71`; `useEvaluationsList.ts:26` |
| `evaluations` | `useDashboard.ts:149,154`; `useEvaluationDetail.ts:26,92`; `useEvaluationMutations.ts:73,101`; `useEvaluationsList.ts:73` |
| `feature_flags` | `useFeatureFlag.ts:12` ⬛ (hook morto) |
| `feedback_reactions` | `useFeedbacks.ts:149,151` |
| `feedbacks` | `useDashboard.ts:122,127,133`; `useFeedbacks.ts:83,190`; `useGlobalSearchIndex.ts:64` |
| `holidays` | `ponto/useHolidays.ts:26,65,76` |
| `i18n_languages` | `useI18n.tsx:41` |
| `i18n_translations` | `useI18n.tsx:55` |
| `job_titles` | `useOrganization.ts:88` |
| `key_result_updates` | `useObjectiveMutations.ts:115,145` |
| `key_results` | `useObjectiveMutations.ts:81,100,129` |
| `languages_catalog` | `usePIM.ts:206` |
| `learning_badges` | `useLearningPaths.ts:52` |
| `learning_path_enrollments` | `useLearningPaths.ts:51,96,114` |
| `learning_path_items` | `useLearningPaths.ts:50,176,186` |
| `learning_paths` | `useLearningPaths.ts:49,154,163,210` |
| `learning_points_log` | `useLearningPaths.ts:54` |
| `leave_approvals` | `useLeaveWorkflow.ts:51` |
| `leave_types` | `useLeaveWorkflow.ts:34` |
| `locations` | `useOrganization.ts:60` |
| `nine_box_configs` | `useNineBox.ts:66` |
| `nine_box_placements` | `useNineBox.ts:134,164` |
| `notifications` | `useNotifications.ts:100,181,191,204` |
| `objectives` | `useDashboard.ts:120`; `useGlobalSearchIndex.ts:59`; `useObjectiveMutations.ts:23,50,62`; `useObjectivesList.ts:127` |
| `one_on_one_actions` | `useOneOnOneMutations.ts:135,148,156` |
| `one_on_one_topics` | `useOneOnOneMutations.ts:106,115,123` |
| `one_on_ones` | `useAgenda.ts:113`; `useDashboard.ts:138`; `useOneOnOneMutations.ts:24,49,57,68,82,164`; `useOneOnOnesList.ts:141` |
| `pay_grades` | `useOrganization.ts:102` |
| `pdi_actions` | `useDashboard.ts:166`; `useDevelopmentReport.ts:94`; `usePDIMutations.ts:79,101,123,141` |
| `pdi_plans` | `usePDIList.ts:26`; `usePDIMutations.ts:28,55,80` |
| `profiles` | `useAuth.tsx:40`; `useCalibration.ts:71`; `useFeedbacks.ts:248`; `useGlobalSearchIndex.ts:54`; `useOneOnOnesList.ts:159`; `usePDIByEmployee.ts:47`; `useRecognition.ts:127,213`; `useSecurityAlertSettings.ts:49`; `useSuccession.ts:81,165`; `ponto/useTeamAttendance.ts:31`; `ponto/useTimeAdjustments.ts:146` |
| `recognition_reactions` | `useRecognition.ts:174,326,328` |
| `recognitions` | `useRecognition.ts:152,280,309` |
| `security_alert_settings` | `useSecurityAlertSettings.ts:29` |
| `skills_catalog` | `usePIM.ts:191` |
| `succession_candidates` | `useSuccession.ts:122,285-286,302` |
| `succession_plans` | `useSuccession.ts:104,257-258,269` |
| `survey_questions` | `useClimate.ts:110,446,453` |
| `survey_responses` | `useClimate.ts:112,485`; `useDashboard.ts:204` |
| `talent_pool_members` | `useSuccession.ts:162,351,368` |
| `talent_pools` | `useSuccession.ts:142,322-323,334` |
| `time_adjustments` | `ponto/useTimeAdjustments.ts:53,90,134,164` |
| `time_configurations` | `ponto/useShiftConfig.ts:109`; `ponto/useTimeConfiguration.ts:46` |
| `time_entries` | `ponto/usePonto.ts:64,115`; `ponto/useTeamAttendance.ts:45`; `ponto/useTimeAdjustments.ts:66,181` |
| `training_enrollments` | `useAgenda.ts:101`; `useDashboard.ts:145`; `useDevelopmentReport.ts:87`; `useTrainings.ts:123,266,287,304,328,345` |
| `training_reviews` | `useTrainings.ts:126,410` |
| `trainings` | `useGlobalSearchIndex.ts:73`; `useTrainings.ts:122,371,377,385,397` |
| `user_career_progress` | `useCareerProgress.ts:66` |
| `user_pinned_searches` | `pinned/serverSync.ts:103,266` |
| `user_preferences` | `usePinnedLimit.ts:73,109` |
| `user_roles` | `useAuth.tsx:45` |
| `user_view_preferences` | `useViewPreferences.ts:89,101,186` |
| `v_headcount_por_departamento` (**view**, com cast `as never`) | `useHeadcount.ts:14` |

### Acessos com nome de tabela **variável** (invisíveis a grep literal)

| Origem | Linhas | Tabelas possíveis |
|---|---|---|
| `src/hooks/useOrganization.ts` (`useOrgUpsert`/`useOrgDelete`, param `table: OrgTable`) | `:150,155,171` | `locations`, `departments`, `job_titles`, `pay_grades`, `employment_statuses` (union em `:128-133`) |
| `src/hooks/usePIM.ts` (`useList`/`usePIMUpsert`/`usePIMDelete`, param `table: PIMTable`) | `:135,228,231,247` | `employee_dependents`, `employee_emergency_contacts`, `employee_addresses`, `employee_documents`, `employee_work_experience`, `employee_education`, `employee_skills`, `employee_languages` (union em `:12-20`) |

Além dessas, tabelas aparecem **apenas como embed do PostgREST** (join no `select`), sem `.from()` próprio:
`career_paths` (`useCareerProgress.ts:95`), `pdi_plans` (`useDashboard.ts:167`, `useDevelopmentReport.ts:96`),
`survey_questions` (`useDashboard.ts:205`), `trainings` (`useDashboard.ts:146`, `useAgenda.ts:103`, `useTrainings.ts:288`),
`profiles` (múltiplos embeds `!fkey`), `leave_types`/`absences` (`useLeaveWorkflow.ts:52`),
`talent_pool_members(count)` (`useSuccession.ts:142`), `skills_catalog`/`languages_catalog` (`usePIM.ts:162,178`).

---

## Subscrições realtime

Duas rotas: o wrapper `createRealtimeChannel` (`@/lib/realtime`) e chamadas cruas a `supabase.channel(...)`.

| Canal | Onde é criado | Tabelas escutadas |
|---|---|---|
| `objectives-rt-${user.id}` | `src/hooks/useObjectivesList.ts:194` | `objectives`, `key_results`, `key_result_updates` |
| `evaluations-list-rt-${user.id}` | `src/hooks/useEvaluationsList.ts:116` | `evaluations`, `evaluation_ratings` |
| `trainings-rt-${userId}` | `src/hooks/useTrainings.ts:166` | `trainings`, `training_enrollments`, `training_reviews` |
| `dashboard-rt-${user.id}` | `src/hooks/useDashboard.ts:400` | 8 tabelas (`REALTIME_TABLES`, `:365-374`) |
| `climate-rt-${userId}` | `src/hooks/useClimate.ts:212` | `climate_surveys`, `survey_questions`, `survey_responses` |
| `agenda-rt-${user.id}` | `src/hooks/useAgenda.ts:236` | `training_enrollments`, `one_on_ones`, `trainings` |
| `notif-rt-${userId}-${channelId}` | `src/hooks/useNotifications.ts:133` | `notifications` (INSERT/UPDATE/DELETE, filtro `user_id=eq.`) |
| `pdi-list-rt-${user.id}` | `src/hooks/usePDIList.ts:70` | `pdi_plans`, `pdi_actions` |
| `feedbacks-rt-${user.id}` | `src/hooks/useFeedbacks.ts:117` | `feedbacks`, `feedback_reactions` |
| `ponto-rt-${user.id}-${channelId}` | `src/hooks/ponto/usePonto.ts:82` | `time_entries` (filtro `user_id=eq.`) |
| `oneonone-list-rt-${user.id}` | `src/hooks/useOneOnOnesList.ts:206` | `one_on_ones`, `one_on_one_topics`, `one_on_one_actions` |
| `view-prefs:${userId}:${viewKey}` | `src/hooks/useViewPreferences.ts:130-138` (`postgres_changes` cru) | `user_view_preferences` (filtro `user_id=eq.`) |
| `pinned:${currentUserId}` | `src/hooks/pinned/serverSync.ts:230-245` (`postgres_changes` cru) | `user_pinned_searches` (filtro `user_id=eq.`, echo-guard de 1500ms em `:241`) |

**13 canais realtime** criados a partir de `src/hooks/`. Todos têm `removeChannel` no cleanup
(`useObjectivesList.ts:200`, `useEvaluationsList.ts:121`, `useTrainings.ts:148,181`, `useDashboard.ts:405`,
`useClimate.ts:193,235`, `useAgenda.ts:242`, `useNotifications.ts:173`, `usePDIList.ts:75`,
`useFeedbacks.ts:131`, `ponto/usePonto.ts:86`, `useOneOnOnesList.ts:212`, `useViewPreferences.ts:158`,
`pinned/serverSync.ts:250`).

Agregação de status: `src/hooks/useRealtimeStatus.ts:54` (consumido por `RealtimeStatusDot.tsx:2`) e
alerta de instabilidade em `src/hooks/useRealtimeInstabilityToast.ts:25`.

---

## Hooks sem consumidor (candidatos a morto) — com prova do grep

### ⬛ `src/hooks/useFeatureFlag.ts:5` — `useFeatureFlag`

Testado com **quatro** padrões diferentes, todos com zero resultado fora do próprio arquivo:

```
$ grep -rn "useFeatureFlag" src/
src/hooks/useFeatureFlag.ts:5:export function useFeatureFlag(key: string): boolean {

$ grep -rn "FeatureFlag" src/ | grep -v hooks/useFeatureFlag
(vazio)

$ grep -rn "useFeatureFlag" -l . | grep -v node_modules | grep -v '.git/'
./src/hooks/useFeatureFlag.ts

$ grep -rlE 'from "@/hooks/useFeatureFlag"' src --include=*.ts --include=*.tsx
(vazio)
```

Nenhum import por caminho, nenhuma chamada, nenhum re-export, nenhum teste. **É o único arquivo
verdadeiramente morto de `src/hooks/`.** Consequência prática: a tabela `feature_flags` é lida por
código que nunca roda; qualquer feature flag configurada não tem efeito no frontend.

### Exports mortos dentro de arquivos vivos

Estes **não** justificam apagar o arquivo, apenas o símbolo:

| Símbolo | Arquivo:linha | Prova |
|---|---|---|
| `useCancelLeaveRequest` | `src/hooks/useLeaveWorkflow.ts:128` | `grep -rn "useCancelLeaveRequest" src \| grep -v useLeaveWorkflow.ts` → só `src/integrations/supabase/types.ts:6927` (definição de tipo da RPC, não uso) |
| `useTranslation` | `src/hooks/useI18n.tsx:96` | `grep -rn "useTranslation" src \| grep -v useI18n.tsx` → vazio |
| `useI18n` (a função) | `src/hooks/useI18n.tsx:90` | `grep -rn 'useI18n()' src \| grep -v '^src/hooks/'` → vazio (só `I18nProvider` é montado, em `src/App.tsx:86`) |
| `useLiveAnnouncer` | `src/hooks/useAnnounce.ts:122` | Fora de hooks só aparece em mocks de teste |
| `reducer` | `src/hooks/use-toast.ts:71` | Nenhum importador externo (uso interno em `:129`) |

### Falsos positivos verificados (código VIVO que um regex frouxo mataria)

Testado com pelo menos 2 padrões cada; **não apagar**:

| Símbolo | Por que parece morto | Por que está vivo |
|---|---|---|
| `fetchEvaluationRatings` | `grep -rn "fetchEvaluationRatings" src \| grep -v useEvaluationsList.ts` → vazio | É **re-exportado no retorno do hook** (`src/hooks/useEvaluationsList.ts:132`), então chega ao consumidor via `useEvaluationsList()` em `src/pages/avaliacao/useAvaliacaoData.ts:28` |
| `deriveStatusFromEntries` | Só aparece em `ponto/__tests__/deriveStatusFromEntries.test.ts` | É usado internamente em `src/hooks/ponto/usePonto.ts:91` (`useMemo`) — o hook está vivo |
| `setPinnedStateDirect` | Fora de hooks só aparece em testes/mocks | Consumido por `src/hooks/usePinnedUndoStack.ts:3,168`, que é consumido por `src/components/layout/GlobalSearch.tsx:28` |
| Todos os `src/hooks/pinned/*` | `fora_hooks = 0` em todos os 5 arquivos | São módulos internos importados por `src/hooks/usePinnedSearches.ts:11-33` e `pinned/store.ts:4-12`; a fachada pública é consumida em 7 arquivos |
| `src/hooks/ponto/useTimeConfiguration.ts` | `fora_hooks = 0` | Importado por `ponto/usePerimeterConfig.ts:1` e `ponto/useShiftConfig.ts:3`, ambos consumidos por `src/components/ponto/LocationCard.tsx:6` e `SignedMirrorCard.tsx:11` |
| `useCleanupRunLog` (arquivo dedicado) | O grep por nome cai em `useCleanupDiagnostics.ts:70` (homônimo) | O arquivo `src/hooks/useCleanupRunLog.ts:18` é importado **por caminho** em `src/components/audit/CleanupHealthCard.tsx:7` |
| `STORAGE_KEY` de `pinned/constants.ts:6` | `grep -rn "STORAGE_KEY"` mostra 7 hits fora de hooks | Aqueles hits são de **outro** `STORAGE_KEY` (`src/components/audit/audit-log/constants.ts:27`); o de pinned é consumido em `pinned/store.ts:5,122` e `usePinnedSearches.ts:7,125` |
| `*Keys` (`objectiveKeys`, `feedbackKeys`, `nineBoxKeys`, `recognitionKeys`, `dashboardKeys`, `pdiKeys`, `absenceKeys`, `calibrationKeys`, `successionKeys`, `cycleConfigKeys`, `evaluationKeys`, `oneOnOneKeys`) | Sem importador fora de hooks | São chaves de cache TanStack usadas **dentro do próprio arquivo** (invalidations); `absenceKeys` também em `ponto/useManagerAbsences.ts:4` |

---

## Dado fictício / stubs

| Achado | Local | Detalhe |
|---|---|---|
| **Perfil de carreira hardcoded** | `src/hooks/useCareerProgress.ts:18-25` | Estado inicial fixo: `currentLevel: "Júnior II"`, `nextLevel: "Pleno I"`, `progress: 65`, `daysInLevel: 184`, `requirementsCompleted: 3`, `trackName: "Engenharia de Software"`. Se não houver linha em `user_career_progress`, esses valores **permanecem na tela** (`:90-91`: "Se não houver registro, mantém os mocks e marca como carregado") — **Corrigido na E506:** o estado inicial é vazio (`EMPTY_PROGRESS` `:18-29`) e a ausência de registro aparece como estado vazio/erro (`hasData`/`error` `:141`), não como dados fictícios. |
| **Progresso "demo"** | `src/hooks/useCareerProgress.ts:83` | `progress: 45, // Fallback dinâmico para demo` — mesmo com dados reais do banco, o percentual exibido é constante — **Corrigido na E506:** percentual calculado dos requisitos reais (`:126`). |
| **Requisitos concluídos fixo** | `src/hooks/useCareerProgress.ts:85` | `requirementsCompleted: 3` também no caminho "com dados" — **Corrigido na E506:** `countRequirements` (`:41-46`) conta os status reais. |
| **Certificado pseudo-URL** | `src/hooks/useTrainings.ts:301` | `update.certificate_url = \`cert://${enrollmentId}/${encodeURIComponent(title)}\`` — esquema `cert://` inexistente; não é um arquivo real nem um link navegável |
| **Bug de sobrescrita** | `src/hooks/useRateLimitHitsSummary.ts:52-53` | `setHourlyBuckets(asArray(...))` seguido de `setHourlyBuckets(payload?.hourly_buckets ?? [])` — a segunda linha anula a normalização defensiva da primeira |
| **UUID sentinela** | `src/hooks/useLearningPaths.ts:179` | `"00000000-0000-0000-0000-000000000000"` usado como placeholder no `not("training_id","in",...)` quando a lista está vazia — funcional, mas é valor mágico |
| `Math.random()` | `src/hooks/pinned/storage.ts:169` | Fallback legítimo de `crypto.randomUUID()` para gerar `batchId`; **não** é dado fictício de negócio |
| **Cast de schema** | `src/hooks/useHeadcount.ts:14` | `.from("v_headcount_por_departamento" as never)` — a view não está no schema tipado; o cast desliga a checagem |
| **Defaults hardcoded (por design)** | `src/hooks/evaluations.types.ts:84-96`; `src/hooks/ponto/useShiftConfig.ts:26-38` | `DEFAULT_CYCLE_CONFIG` e `DEFAULT_SHIFT_CONFIG` são espelhos declarados dos defaults do banco. Risco: se o banco divergir, o front mente silenciosamente |

### TODO / FIXME / "em breve" / código comentado

Busca executada:

```
$ grep -rni 'TODO\|FIXME\|em breve\|coming soon\|mock\|placeholder\|hardcoded\|stub' \
    src/hooks --include=*.ts --include=*.tsx | grep -v __tests__
```

**Nenhum `TODO`, `FIXME`, "em breve" ou "coming soon" real foi encontrado.** Os 10 hits são falsos
positivos de português (`TODOS os reconhecimentos`, `todo contador`, `todos os next`, `todos os retries`,
`em todo mount`, `todos os ajustes`, `de todos, se admin`). **Na E506** o único hit legítimo restante
(`src/hooks/useCareerProgress.ts:90` — `// Se não houver registro, mantém os mocks e marca como carregado`)
foi removido junto com o hook reescrito sem mocks; a varredura atual não retorna nenhum hit real.

Também não há blocos de funcionalidade comentada em `src/hooks/`.

---

## Riscos transversais observados (não classificatórios, mas medidos)

1. **Erro engolido é o padrão de falha mais comum** — 9 dos 15 hooks 🟨 falham por não ler `.error`:
   `useAuth.tsx:37`, `useDashboard.ts:101`, `useDevelopmentReport.ts:83`, `useEvaluationDetail.ts:21`,
   `useGlobalSearchIndex.ts:52`, `usePDIByEmployee.ts:46`, `ponto/useHolidays.ts:25`,
   `ponto/usePonto.ts:70`, `ponto/useTimeConfiguration.ts:51`. Em todos, a UI mostra estado vazio
   indistinguível de "não há dados".
2. **Duas rotas de RPC** (`supabase.rpc` e `typedRpc`) — qualquer auditoria/refactor que grepe só a
   primeira perde 13 chamadas (28% do inventário).
3. **Hook homônimo duplicado**: `useCleanupRunLog` existe em `useCleanupRunLog.ts:18` e em
   `useCleanupDiagnostics.ts:70`, chamando a mesma RPC com contratos de retorno quase idênticos e
   consumidores distintos.
4. **`useDashboard.ts:400` assina 8 tabelas em um único canal** e invalida a raiz do cache a cada
   evento (`:399`) — cada escrita em qualquer dos 8 domínios dispara refetch das 10 consultas.
5. **`pinned/serverSync.ts:192-219`** monta a URL da RPC manualmente com `apikey` em query string para
   o `sendBeacon`, contornando o cliente Supabase.

---

## Cobertura declarada

**Li 90 de 90 arquivos** de `src/hooks/` (excluindo testes).

Verificação do denominador:

```
$ find src/hooks -type f | wc -l          → 99
$ find src/hooks -type f -path "*__tests__*" | wc -l  → 9
99 − 9 = 90 arquivos não-teste
$ wc -l (dos 90)                          → 13.139 linhas
```

Os 9 arquivos de teste **não** foram auditados (fora de escopo):
`__tests__/useAuth.test.tsx`, `__tests__/useCleanupRunLog.test.ts`,
`__tests__/useCompensationAlertsByUser.test.ts`, `__tests__/useNotifications.cooldown-flows.test.ts`,
`__tests__/useNotifications.cooldown.test.ts`, `__tests__/useNotifications.feedback-dedupe.test.ts`,
`__tests__/useRealtimeInstabilityToast.test.tsx`, `__tests__/useSecurityAuditByActor.test.ts`,
`ponto/__tests__/deriveStatusFromEntries.test.ts`.

Fora de escopo por delegação a outros agentes: `src/pages`, `src/components`, `src/lib`, `supabase/`.
Onde este documento cita esses caminhos, é **exclusivamente** como prova de consumo dos hooks.
