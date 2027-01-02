# 04 — Componentes de Negócio

Auditoria de estado dos 74 arquivos de `src/components/` que implementam funcionalidade de negócio
(clima, oneonone, trainings, evaluation, dashboard, pdi, succession, objectives, recognition,
calibration, nine-box, feedback, agenda, pim).

**Método.** Todos os 74 arquivos foram lidos integralmente. Para cada símbolo exportado rodei
`grep -rn "\bNome\b" src` excluindo o próprio arquivo e os `index.ts` de barril, para separar
re-export de consumo real. A camada de dados foi rastreada até o hook e até a chamada
`supabase.from(...)` / `supabase.rpc(...)` / `supabase.functions.invoke(...)`. Migrações
(`supabase/migrations/`) foram lidas apenas como **código**, para confirmar que uma coluna/RPC
é referenciada em SQL — **não há acesso ao banco em runtime**, portanto nenhuma afirmação aqui
diz que uma tabela existe no banco, está populada, ou que qualquer job rodou.

---

## Resumo (contagem por classificação com denominador)

Unidade de contagem = **funcionalidade de negócio** (agrupada por domínio), não arquivo.

| Classificação | Contagem | Denominador |
|---|---|---|
| ✅ IMPLEMENTADO_TOTAL | 61 | 66 |
| 🟨 IMPLEMENTADO_PARCIAL | 4 | 66 |
| 🟦 SUGERIDO_OU_INICIADO | 0 | 66 |
| ⬛ MORTO_OU_ABANDONADO | 0 | 66 |

Distribuição por domínio (funcionalidades): clima 12 · oneonone 7 · trainings 8 · evaluation 6 ·
dashboard 6 · pdi 6 · succession 4 · objectives 4 · recognition 4 · calibration 2 · nine-box 2 ·
feedback 2 · agenda 2 · pim 1.

Dois fatos medidos que contrariam a expectativa da armadilha deste escopo:

1. **Nenhuma ocorrência de `Math.random()`** nos 74 arquivos
   (`grep -rniE "math\.random|mock|fixture" src/components/{clima,oneonone,...}` → 0 acertos
   relevantes; os únicos acertos de "todos" foram a string "Selecionar todos").
2. **Nenhum componente sem consumidor.** Os 74 arquivos estão todos ligados a uma página ou a um
   componente irmão que por sua vez chega a uma página (prova na seção própria).

O dado fabricado que existe **não está nos componentes**: está em um hook
(`src/hooks/useCareerProgress.ts`) consumido por `EvolutionCard`, e há um punhado de listas
literais/escalas fixas listadas na seção "Dado fictício / hardcoded".

---

## Tabela de evidência por domínio

| Domínio | Funcionalidade | Componente (arquivo:linha) | Fonte de dados (arquivo:linha) | Montado por (arquivo:linha) | Classificação | O que falta |
|---|---|---|---|---|---|---|
| Clima | CRUD de pesquisa (criar/editar rascunho) | `src/components/clima/SurveyForm.tsx:74`, submit em `:154` | `src/hooks/useClimate.ts` — `createSurvey`/`updateSurvey` → `.from("climate_surveys")` (`useClimate.ts:386`) | `src/pages/Clima.tsx:208` e `:210` | ✅ | — |
| Clima | Editor de perguntas (tipo, dimensão, fator) | `src/components/clima/QuestionEditor.tsx:44`, `handleAdd:98` | `useClimate.ts:429` `.from("survey_questions").insert`; remoção `useClimate.ts:452` | `src/pages/Clima.tsx:219` | ✅ | — |
| Clima | Responder pesquisa (enps/escala/texto/múltipla) | `src/components/clima/SurveyResponseDialog.tsx:21`, `handleSubmit:40` | `useClimate.ts` `submitResponses` (`useClimate.ts:474`) | `src/pages/Clima.tsx:230` | ✅ | — |
| Clima | Lista/filtro/ativar/encerrar pesquisa | `src/components/clima/SurveysTab.tsx:23` + `SurveyCard.tsx:46` | `useClimate.ts:465` `setSurveyStatus` → `.from("climate_surveys").update({status})` | `src/pages/Clima.tsx:164` | ✅ | — |
| Clima | Pesquisa de pulso (tipo, recorrência, amostragem, auto-recorrência, "próxima rodada") | `SurveyForm.tsx:319-369` (bloco pulse), `SurveyCard.tsx:171` (botão) | `useClimate.ts:412` → `rpc("generate_pulse_occurrence")`; colunas em `supabase/migrations/…` (grep `sample_percent`, `auto_recur`, `occurrence_number` = 1 migração cada) | `src/pages/Clima.tsx:164` (via `onGenerateNext`) | 🟨 | Não existe série histórica por fator: `get_pulse_trend` = 0 ocorrências em `supabase/migrations`; `pulse_programs`/`pulse_dispatches` = 0 ocorrências. Não há aba "Pesquisa contínua" nem gráfico de tendência em `src/pages/Clima.tsx` (abas em `Clima.tsx:120`+) |
| Clima | Comentários anônimos: busca, paginação, export CSV | `src/components/clima/CommentsTab.tsx:30`; export em `:45` | `rpc("get_survey_text_responses")` direto em `CommentsTab.tsx:49`; leitura paginada por `useClimateComments` (`useClimate.ts:545`) | `src/pages/Clima.tsx:196` | ✅ | — |
| Clima | Nuvem de palavras-chave | `src/components/clima/KeywordCloud.tsx:21` | `src/hooks/useKeywordCloud.ts:22` → `rpc("get_survey_keyword_cloud")` | `CommentsTab.tsx:192` → `Clima.tsx:196` | ✅ | — |
| Clima | Análise de sentimento por comentário | `src/components/clima/SentimentBadge.tsx:32` | `src/hooks/useSentimentAnalysis.ts:65` → `functions.invoke("analyze-sentiment")` (função existe: `supabase/functions/analyze-sentiment`) | `CommentsTab.tsx:228` → `Clima.tsx:196` | ✅ | — |
| Clima | Mapa de calor departamento × dimensão com k-anonimato | `src/components/clima/HeatmapTab.tsx:24` | `useClimateHeatmap` (`src/hooks/useClimate.ts:614`) → `rpc("get_climate_heatmap")` | `src/pages/Clima.tsx:189` | ✅ | — |
| Clima | Pilares e fatores de engajamento (score por pilar/fator, supressão por k-anonimato) | `src/components/clima/PillarsTab.tsx:29` | `src/hooks/useEngagement.ts:140` → `rpc("get_engagement_scores")`; taxonomia em `useEngagement.ts:85` (`engagement_pillars`/`engagement_factors`) | `src/pages/Clima.tsx:180` | ✅ | — |
| Clima | Cards de métrica (eNPS, satisfação, taxa de resposta, respondentes) | `src/components/clima/ClimaMetricCard.tsx:13` | `useClimate.ts:139` → `rpc("get_climate_metrics")`; agregação em `useClimate.ts:293` | `src/pages/Clima.tsx:113-116` | ✅ | — |
| Clima | Pontuação normalizada por pesquisa (barras) | `src/components/clima/DimensionsTab.tsx:10` | derivado de `metricsBySurvey` (`useClimate.ts:139`, RPC `get_climate_metrics`) | `src/pages/Clima.tsx:184` | ✅ | — |
| 1:1 | Agendar reunião 1:1 | `src/components/oneonone/OneOnOneForm.tsx:38`, submit `:67` | `src/hooks/useOneOnOneMutations.ts` → `.from("one_on_ones")` | `src/pages/OneOnOne.tsx:155` e `:281`; também `AgendaView.tsx:131` | ✅ | — |
| 1:1 | Card da reunião (colapsável, badges, menu de ações) | `src/components/oneonone/OneOnOneCard.tsx:44` | `src/hooks/useOneOnOnesList.ts:141` `.from("one_on_ones")`; métricas `useOneOnOnesList.ts:76` `rpc("get_one_on_one_metrics")` | `src/pages/OneOnOne.tsx:129` | ✅ | — |
| 1:1 | Tópicos da pauta (marcar discutido, excluir) | `src/components/oneonone/TopicsList.tsx:16` | `useOneOnOneMutations.ts` (topics) | `OneOnOneCard.tsx:139` → `OneOnOne.tsx:129` | ✅ | — |
| 1:1 | Action items com prazo | `src/components/oneonone/ActionsList.tsx:18`, `submit:22` | `useOneOnOneMutations.ts` (actions) | `OneOnOneCard.tsx:145` | ✅ | — |
| 1:1 | Anotações com autosave (debounce 800 ms) | `src/components/oneonone/MeetingNotesEditor.tsx:11`, efeito `:22` | `onSave` → `useOneOnOneMutations.ts` update de `notes` | `OneOnOneCard.tsx:151` | ✅ | — |
| 1:1 | Confirmação de presença pelo liderado | `src/components/oneonone/ConfirmAttendanceButton.tsx:15` | `src/hooks/useOneOnOneMutations.ts:79` → `.update({ confirmed_at: … })` (`:83`) | `AgendaDayList.tsx:76` → `AgendaView.tsx:159` → `src/pages/OneOnOne.tsx:202`; handler em `OneOnOne.tsx:207` | ✅ | — |
| 1:1 | Agenda dia/semana com criação por slot | `src/components/oneonone/AgendaView.tsx:41`, `AgendaWeekGrid.tsx:19`, `AgendaDayList.tsx:28`, `AgendaMeetingChip.tsx:44` | mesmas fontes de `useOneOnOnesList`/`useOneOnOneMutations`; preferência de modo em `useViewPreferences` (`AgendaView.tsx:50`) | `src/pages/OneOnOne.tsx:202` | 🟨 | A grade cobre só **seg–sex** (`AgendaWeekGrid.tsx:27` — `length: 5`) e só **08:00–20:00** (`AgendaWeekGrid.tsx:17` — `HOURS` de 13 slots). Reunião fora dessa janela entra em `visibleMeetings` (`AgendaView.tsx:82-87`) mas não tem célula para renderizar → some da visão semanal |
| Treinamentos | CRUD de curso (tipo, carga, capa, prazo, dias de aviso) | `src/components/trainings/TrainingForm.tsx:48`, `submit:83` | `src/hooks/useTrainings.ts:355` `upsertTraining` → `.from("trainings").insert/update` (`:377`, `:385`) | `src/pages/treinamentos/TreinamentosHeader.tsx:44`; edição `TreinamentosDialogs.tsx:61` | ✅ | — |
| Treinamentos | Catálogo/card com progresso, prazo e vencimento | `src/components/trainings/TrainingCard.tsx:31` | `useTrainings.ts:122-126` (`trainings`, `training_enrollments`, `training_reviews`) | `src/pages/treinamentos/TrainingsList.tsx:55` | ✅ | — |
| Treinamentos | Matrícula individual | `TrainingCard.tsx:128` (botão "Matricular") | `useTrainings.ts:263` `enroll` → `.from("training_enrollments").insert` (`:266`) | `TrainingsList.tsx:55` | ✅ | — |
| Treinamentos | Matrícula em massa | `src/components/trainings/BulkEnrollDialog.tsx:25`, `handleEnroll:74` | leitura de elegíveis direto no componente (`BulkEnrollDialog.tsx:37-40`); escrita em `useTrainings.ts:345` `.insert(payload)` | `src/pages/treinamentos/TreinamentosDialogs.tsx:68` | ✅ | — |
| Treinamentos | Progresso, conclusão e preferência de notificação | `src/components/trainings/EnrollmentProgressDialog.tsx:23`, `save:52`, `complete:57` | `useTrainings.ts:283` `updateProgress` → update de `progress`/`status`/`notify_before_days` (`:293-305`) | `src/pages/treinamentos/TreinamentosDialogs.tsx:46` | ✅ | — |
| Treinamentos | Avaliação por estrelas + comentário | `src/components/trainings/StarRating.tsx:12` e `EnrollmentProgressDialog.tsx:120` | `useTrainings.ts:405` `submitReview` → `.from("training_reviews").upsert` (`:411`) | `TreinamentosDialogs.tsx:46` | ✅ | — |
| Treinamentos | Certificado (tela + PDF via jsPDF) | `src/components/trainings/CertificateDialog.tsx:14`, `downloadPdf:25` | `training.enrollment.completed_at` (`CertificateDialog.tsx:16`) vindo de `useTrainings.ts:123` | `src/pages/treinamentos/TreinamentosDialogs.tsx:54` | 🟨 | O "código de verificação" (`CertificateDialog.tsx:23`) é `enrollment.id.slice(0,8)` e **não há nenhuma rota, tabela ou RPC que o verifique** — `grep -rn "verifyCode\|verificacao"` só retorna o próprio arquivo. É rótulo decorativo |
| Treinamentos | Analytics (top cursos, distribuição por tipo, conclusões/6 meses) | `src/components/trainings/TrainingsAnalytics.tsx:34` | `useTrainings.ts:125` → `rpc("get_trainings_metrics")`; `completions_by_month` normalizado em `useTrainings.ts:75` e produzido no SQL (`supabase/migrations/20260726175328_…sql:37`) | `src/pages/treinamentos/TreinamentosAnalyticsTab.tsx:47` | ✅ | — |
| Avaliação | CRUD de ciclo (datas, prazo, status) | `src/components/evaluation/CycleForm.tsx:47`, `submit:73` | `src/hooks/useEvaluationMutations.ts:22`/`:37` → `.from("evaluation_cycles")` | `src/pages/Avaliacao.tsx:56`; edição `src/pages/avaliacao/CyclesTab.tsx:100` | ✅ | — |
| Avaliação | Configuração 360º (tipo 90/180/360, pesos, anonimato, máx. pares) | `src/components/evaluation/CycleConfigFields.tsx:45`; soma de pesos `:28` | persistido junto do ciclo (`CycleForm.tsx:85` — `...config`); os pesos **são lidos em SQL**: `supabase/migrations/20260726154505_…sql:282` e `:287`; `anonymous_peer` em `:146` | `CycleForm.tsx:164` → `CyclesTab.tsx:100` | ✅ | — |
| Avaliação | Escala configurável do ciclo (`scale_min`/`scale_max`) | `CycleConfigFields.tsx:66-89` | coluna criada em `supabase/migrations/20260726154505_…sql:8` com CHECK em `:33` | `CycleForm.tsx:164` | 🟨 | Grava mas **ninguém lê**: `grep -rn "scale_min\|scale_max" src` só retorna `src/integrations/supabase/types.ts` e os próprios campos do form. O formulário de resposta fixa 1–5 em `src/components/evaluation/EvaluationForm.tsx:15-21` e o denominador `/5` em `EvaluationForm.tsx:178`. Nenhuma função SQL usa `scale_min` além do CHECK |
| Avaliação | Geração de avaliações (matriz automática + manual gestor/auto) | `src/components/evaluation/GenerateEvaluationsDialog.tsx:33`, `handleGenerate:86` | automático: `src/hooks/useCycleConfig.ts:141` → `rpc("generate_cycle_assignments")`; manual: `onGenerate` → `bulkCreateEvaluations` (`useEvaluationMutations.ts`) | `src/pages/avaliacao/CyclesTab.tsx:108` | ✅ | — |
| Avaliação | Preenchimento da avaliação (autosave 2 s + envio) | `src/components/evaluation/EvaluationForm.tsx:28`; autosave `:113`; envio `:97` | `src/hooks/useEvaluationDetail.ts:62-92` → delete+insert em `evaluation_ratings` e update de `evaluations` | `src/pages/Avaliacao.tsx:40` | ✅ | — |
| Avaliação | Painel de progresso de preenchimento por tipo de avaliador | `src/components/evaluation/CycleProgressPanel.tsx:17` | `src/hooks/useCycleConfig.ts:34` → `rpc("get_cycle_progress")`; gate de papel em `useCycleConfig.ts:75` | `src/pages/avaliacao/CyclesTab.tsx:120` | ✅ | — |
| Dashboard | Cartões de KPI reutilizáveis | `src/components/dashboard/KpiCard.tsx:15` | props das páginas; ex.: `src/hooks/useDashboard.ts:120-166` (objectives, feedbacks, one_on_ones, training_enrollments, evaluations, climate_surveys, pdi_actions) | `src/pages/dashboard/KpiGrid.tsx:15`, `src/pages/avaliacao/StatsGrid.tsx:12`, `src/pages/Metas.tsx:181`, `src/pages/treinamentos/TreinamentosKpis.tsx:13` | ✅ | — |
| Dashboard | Cartões de feature com "próximos" | `src/components/dashboard/FeatureCard.tsx:32` | `src/hooks/useDashboard.ts:138`/`:145` (1:1s e matrículas) | `src/pages/Dashboard.tsx:73` e `:93` | ✅ | — |
| Dashboard | Atividades recentes | `src/components/dashboard/ActivityList.tsx:22` | `src/hooks/useDashboard.ts:122-159` (feedbacks, KR updates, 1:1, treinamentos, avaliações) | `src/pages/dashboard/ActivitiesAndUpcoming.tsx:37` | ✅ | — |
| Dashboard | Headcount por departamento | `src/components/dashboard/HeadcountWidget.tsx:19` | `src/hooks/useHeadcount.ts:14` → `.from("v_headcount_por_departamento")` (view presente em `src/integrations/supabase/types.ts:6726`) | `src/pages/Dashboard.tsx:114` | ✅ | — |
| Dashboard | Atalhos fixados (DnD, teclado, fallback, sync) | `src/components/dashboard/PinnedShortcuts.tsx:269` | `src/hooks/usePinnedSearches.ts` + `src/hooks/pinned/serverSync.ts:142` → `rpc("replace_user_pinned")` | `src/pages/Dashboard.tsx:63` | ✅ | — |
| Dashboard | "Evolução Profissional" (nível atual/próximo, % e requisitos) | `src/components/dashboard/EvolutionCard.tsx:11` | `src/hooks/useCareerProgress.ts:48` — lê `user_career_progress` (`:66`), `career_steps` (`:81`, `:90`, `:108`) e `career_paths` (`:95`) do banco | `src/pages/Dashboard.tsx:55` | ✅ | **E506:** hooks sem mocks — estado inicial vazio (`useCareerProgress.ts:18-29`), percentual e requisitos calculados dos dados reais (`:41-46`, `:126`), `hasData`/`error` (`:141`) expõem vazio e erro em vez de números fictícios. |
| PDI | Criar plano de desenvolvimento | `src/components/pdi/PDIPlanForm.tsx:19`, `handleSubmit:32` | `src/hooks/usePDIMutations.ts:28` → `.from("pdi_plans").insert` | `src/pages/PDI.tsx:90`; `src/pages/PDIEmployee.tsx:85` | ✅ | — |
| PDI | Criar ação (tipo, prioridade, prazo, link externo) | `src/components/pdi/PDIActionForm.tsx:19`, `handleSubmit:30` | `usePDIMutations.ts:101` → `.from("pdi_actions").insert` | `PDIPlanCard.tsx:183` → `src/pages/PDI.tsx:117` | ✅ | — |
| PDI | Card do plano (progresso, atrasos, status, exclusão) | `src/components/pdi/PDIPlanCard.tsx:59` | `usePDIMutations.ts:55` (update com `version`), `:79-80` (delete cascata), `:123` (toggle de ação) | `src/pages/PDI.tsx:117` e `:131`; `src/pages/PDIEmployee.tsx:139` | ✅ | — |
| PDI | Timeline de ações | `src/components/pdi/PDITimeline.tsx:23` | `usePDIMutations.ts:123` `toggleAction` | `PDIPlanCard.tsx:200` | ✅ | — |
| PDI | Header do PDI por colaborador | `src/components/pdi/PDIEmployeeHeader.tsx:17` | `src/hooks/usePDIByEmployee.ts` (`PDIEmployeeProfile`) | `src/pages/PDIEmployee.tsx:81` | ✅ | — |
| PDI | Resumo agregado de progresso | `src/components/pdi/PDIProgressSummary.tsx:17` | `usePDIByEmployee.ts` (`PDIEmployeeMetrics`) | `src/pages/PDIEmployee.tsx:97` | ✅ | — |
| Sucessão | CRUD de cargo-chave (criticidade, risco do ocupante) | `src/components/succession/SuccessionPlanForm.tsx:33`, `handleSave:52` | `src/hooks/useSuccession.ts:257-258` / `:269` → `.from("succession_plans")` | `src/pages/Sucessao.tsx:269-275` | ✅ | **E506:** título/departamento/notas limitados a 2000 caracteres com aviso inline (`useSuccession.ts:10-16`, `:252-253`). |
| Sucessão | CRUD de sucessor (prontidão, risco/impacto, lacunas) | `src/components/succession/SuccessionCandidateForm.tsx:40`, `handleSave:73` | `useSuccession.ts:285-286` / `:302` → `.from("succession_candidates")` | `src/pages/Sucessao.tsx:319-329` | ✅ | **E506:** forças/lacunas limitadas a 2000 (`useSuccession.ts:280-281`); sucessor repetido detectado por `takenIds` e `23505` (`:288-289`). |
| Sucessão | Lista de sucessores por cargo | `src/components/succession/SuccessionCandidatesList.tsx:20` (+ `labels.ts:3-52`) | `useSuccession.ts:122` `.from("succession_candidates")` | `src/pages/Sucessao.tsx:217-232` | ✅ | **E506:** erro de carga com `EmptyState` + CTA de tentar de novo (`SuccessionCandidatesList.tsx`). |
| Sucessão | Talent pools e integrantes | `src/components/succession/TalentPoolsPanel.tsx:42` | `useSuccession.ts:322-323` / `:334` / `:351` / `:368` → `.from("talent_pools")` / `.from("talent_pool_members")` | `src/pages/Sucessao.tsx:248-265` | ✅ | **E506:** nome/descrição/critério até 2000 (`useSuccession.ts:317-318`), integrante repetido tratado (`23505` `:354-355`) e `EmptyState` de erro. |
| OKR | Criar objetivo (wizard de 2 etapas) | `src/components/objectives/ObjectiveForm.tsx:29`, `submit:52` | `src/hooks/useObjectiveMutations.ts:23` → `.from("objectives").insert` | `src/pages/Metas.tsx:167` | 🟨 | Lista de períodos é literal em `ObjectiveForm.tsx:15` (8 strings fixas "Q1 2026"…"Q4 2025"), enquanto o filtro da mesma página consome períodos reais do banco (`src/pages/Metas.tsx:147` ← `useObjectivesList.ts:143` `rpc("get_okr_periods")`). Criar um objetivo fora dessas 8 strings é impossível pela UI |
| OKR | Card do objetivo (progresso, escopo, exclusão) | `src/components/objectives/ObjectiveCard.tsx:39` | `useObjectiveMutations.ts:62` (delete), progresso calculado em `src/lib/okr.ts` (`ObjectiveCard.tsx:102`) | `src/pages/Metas.tsx:223` | ✅ | — |
| OKR | Criar Key Result | `src/components/objectives/KeyResultForm.tsx:15`, `submit:24` | `useObjectiveMutations.ts:81` → `.from("key_results").insert` | `ObjectiveCard.tsx:172` | ✅ | — |
| OKR | Atualizar progresso do KR + histórico | `src/components/objectives/KRProgressDialog.tsx:12`, `submit:28` | `useObjectiveMutations.ts:115` `.from("key_result_updates").insert` + `:129` update do KR; histórico `:145` | `ObjectiveCard.tsx:139` | ✅ | — |
| Reconhecimento | Enviar reconhecimento (valor, pontos, visibilidade) | `src/components/recognition/RecognitionForm.tsx:34`, `handleSubmit:60` | `src/hooks/useRecognition.ts:280` → `.from("recognitions").insert` | `src/pages/Reconhecimento.tsx:170` | ✅ | — |
| Reconhecimento | Mural com reações por emoji | `src/components/recognition/RecognitionCard.tsx:21` | `useRecognition.ts:326-328` → insert/delete em `recognition_reactions`; leitura `:152`, `:174` | `src/pages/Reconhecimento.tsx:140` | ✅ | — |
| Reconhecimento | Ranking "mais reconhecidos" (gamificação) | `src/components/recognition/RecognitionLeaderboard.tsx:12` | `useRecognition.ts:103` → `rpc("get_recognition_metrics")` | `src/pages/Reconhecimento.tsx:154` | ✅ | Categoria clássica de "pronto e dormente" — aqui **não** é o caso: o ranking vem de RPC e os pontos vêm da coluna gravada em `useRecognition.ts:280` |
| Reconhecimento | Catálogo de valores da empresa | `src/components/recognition/CompanyValuesPanel.tsx:39` | `useRecognition.ts:342-354` → `.from("company_values")` insert/update/delete | `src/pages/Reconhecimento.tsx:160` | ✅ | — |
| Calibração | Sessão de calibração do comitê | `src/components/calibration/CalibrationSessionForm.tsx:26`, `handleSave:48` | `src/hooks/useCalibration.ts:118-134` → `.from("calibration_sessions")` | `src/pages/avaliacao/CalibrationTab.tsx:219` | ✅ | — |
| Calibração | Tabela de avaliados (calibrar nota, justificar, aprovar) | `src/components/calibration/CalibrationItemsTable.tsx:38`, `save:59` | `useCalibration.ts:172` → `.from("calibration_items").upsert`; leitura `:60` | `src/pages/avaliacao/CalibrationTab.tsx:209` | ✅ | — |
| Nine Box | Grade 3×3 com arrastar-e-soltar | `src/components/nine-box/NineBoxGrid.tsx:33`; drop `:59` | `src/hooks/useNineBox.ts:134` → `.from("nine_box_placements").upsert`; config `:66` | `src/pages/avaliacao/NineBoxTab.tsx:87` | ✅ | — |
| Nine Box | Posicionamento manual do comitê (+ voltar ao automático) | `src/components/nine-box/NineBoxPlacementDialog.tsx:37`, `handleSave:63` | `useNineBox.ts:134` (upsert) e `:164` (limpar posicionamento) | `src/pages/avaliacao/NineBoxTab.tsx:127` | ✅ | — |
| Feedback | Enviar feedback (tipo, público/privado, validação Zod) | `src/components/feedback/FeedbackForm.tsx:30`, `onSubmit:40` | `src/hooks/useFeedbacks.ts:190` → `.from("feedbacks").insert` | `src/pages/Feedback.tsx:154` | ✅ | — |
| Feedback | Card com reação | `src/components/feedback/FeedbackCard.tsx:25` | `useFeedbacks.ts:149-151` → delete/insert em `feedback_reactions` | `src/pages/Feedback.tsx:81` | ✅ | — |
| Agenda | Agrupamento por bucket (atrasado/hoje/…) | `src/components/agenda/AgendaGroup.tsx:13` | `src/hooks/useAgenda.ts:101` e `:113` (`training_enrollments`, `one_on_ones`); bucket em `useAgenda.ts:56` | `src/pages/Agenda.tsx:86` | ✅ | — |
| Agenda | Item de agenda (atraso, progresso, link) | `src/components/agenda/AgendaItem.tsx:13` | `useAgenda.ts:129` (montagem dos itens) | `AgendaGroup.tsx:35` → `src/pages/Agenda.tsx:86` | ✅ | — |
| PIM | Seção CRUD genérica do perfil (8 usos) | `src/components/pim/PIMSection.tsx:27` e `PIMFormFooter:107` | mutations do próprio `MeuPerfil.tsx` (`upsert.isPending` em `MeuPerfil.tsx:94`) | `src/pages/MeuPerfil.tsx:387,405,423,441,458,475,492,509` | ✅ | — |

---

## Clima/Engajamento — confronto com o roadmap `.lovable/plan.md`

O plano tem 69 linhas e descreve as Etapas A–H. Tratado como hipótese; abaixo o que o **código**
mostra. As buscas de tabelas/RPCs foram feitas em `supabase/migrations/` (código versionado),
nunca no banco.

| Etapa do plano | O que o plano promete | O que existe no código (arquivo:linha) | Classificação |
|---|---|---|---|
| **A — Pilares e Fatores** (`.lovable/plan.md:25-26`) | `engagement_pillars` + `engagement_factors`, `survey_questions.factor_id`, RPC `get_engagement_scores` com k-anonimato ≥ 3 | Construído. Migrações: `grep -rl "engagement_pillars" supabase/migrations` = 3 arquivos; RPC referenciada em 3 migrações. Camada de dados: `src/hooks/useEngagement.ts:85` (taxonomia) e `:140` (`rpc("get_engagement_scores")`). UI: `src/components/clima/PillarsTab.tsx:29`, montada em `src/pages/Clima.tsx:180`. Vínculo pergunta→fator: `src/components/clima/QuestionEditor.tsx:60` (select de fatores) e `:113` (`factor_id` no payload) → gravado em `src/hooks/useClimate.ts:429` | ✅ IMPLEMENTADO_TOTAL |
| **B — Pesquisa contínua (pulso)** (`plan.md:28-29`) | `pulse_programs` + `pulse_dispatches`, job cron de disparo com `notify_user`, `get_pulse_trend(_factor_id,_months)`, aba "Pesquisa contínua" com gráfico de linha por fator | Parcial e por outro caminho: o pulso virou **atributo da própria pesquisa**, não programa separado. Existem `survey_kind`/`recurrence`/`sample_percent`/`auto_recur`/`occurrence_number` (1 migração cada) e a RPC `generate_pulse_occurrence` (1 migração), consumida em `src/hooks/useClimate.ts:412` e disparada pelo botão "Próxima rodada" (`src/components/clima/SurveyCard.tsx:171`). Configuração na UI: `src/components/clima/SurveyForm.tsx:319-369`. **Ausentes:** `pulse_programs` = 0 ocorrências, `pulse_dispatches` = 0, `get_pulse_trend` = 0 em `supabase/migrations`; não há aba "Pesquisa contínua" nem gráfico de tendência por fator em `src/pages/Clima.tsx` | 🟨 IMPLEMENTADO_PARCIAL |
| **C — Construtor avançado** (`plan.md:31-32`) | Novos `question_type` (`nps`, `single_choice`, `matrix`, `ranking`, `slider`, `date`, `boolean`), `src/components/clima/builder/` com drag-and-drop, `show_if` em JSONB, biblioteca de perguntas | Não construído. `ls src/components/clima/builder` → diretório inexistente. Os tipos continuam os quatro originais em `src/components/clima/QuestionEditor.tsx:30-42` e o renderizador em `src/components/clima/SurveyResponseDialog.tsx:75-145` só trata `enps`/`scale`/`text`/`multiple_choice`. Nenhuma ocorrência de `show_if` no `src` | 🟦 SÓ PLANO |
| **D — Comparação de grupos** (`plan.md:34-35`) | RPC `get_survey_group_comparison(_survey_id,_dimension)` por departamento/cargo/localidade/tempo de casa/gestor + tabela de desvio + export CSV | Não construído. `get_survey_group_comparison` = 0 ocorrências em `supabase/migrations` e em `src`. O que existe é o **heatmap pré-existente** departamento × dimensão (`src/components/clima/HeatmapTab.tsx:24` → `rpc("get_climate_heatmap")`), que o próprio plano já listava como existente (`plan.md:9`). Export CSV existe, mas de comentários (`src/components/clima/CommentsTab.tsx:45`), não de comparação de grupos | 🟦 SÓ PLANO |
| **E — Planos de ação** (`plan.md:37-38`) | `action_plans` + `action_plan_tasks` ligados a `survey_id`/`factor_id`, botão "criar plano de ação" nos fatores críticos | Não construído. `action_plans` = 0 ocorrências em `supabase/migrations`; `grep -rn "action_plan" src` = 0. Nenhum botão desse tipo em `PillarsTab.tsx` | 🟦 SÓ PLANO |
| **F — Canal de opiniões** (`plan.md:40-41`) | `opinion_channel_messages`, envio anônimo contínuo, thread do RH, RLS estrita | Não construído. `opinion_channel` = 0 ocorrências em `supabase/migrations` e em `src` | 🟦 SÓ PLANO |
| **G — IA de insights** (`plan.md:43-48`) | Edge function `engagement-insights`, tabela `ai_insights`, alertas preditivos, score de liderança | Não construído. `ls supabase/functions` lista 12 funções e **não** inclui `engagement-insights`; `ai_insights` = 0 ocorrências em `supabase/migrations`. A única IA no escopo é `analyze-sentiment`, que o próprio plano já classificava como preexistente (`plan.md:10`), consumida em `src/hooks/useSentimentAnalysis.ts:65` | 🟦 SÓ PLANO |
| **H — Linguagem visual** (`plan.md:50-51`) | Cartões de score grandes com **delta vs. período anterior**, barras de pilar com faixa de benchmark, heatmap de fatores | Não construído. `src/components/clima/ClimaMetricCard.tsx:13-40` não tem delta nem comparação de período; `PillarsTab.tsx:145-151` desenha a barra do pilar sem faixa de benchmark. O plano ainda declara pendente a decisão de paleta (`plan.md:67-69`) | 🟦 SÓ PLANO |

**Leitura do confronto:** das 8 etapas, **1 está completa (A)**, **1 está parcial e reinterpretada (B)** e
**6 continuam sendo apenas plano**. A ordem de valor declarada no plano é `A → C → B → D → E → G → F → H`
(`plan.md:65`); o que foi executado foi `A → (parte de) B`, pulando C.

---

## Dado fictício / hardcoded (lista com arquivo:linha)

Medido: **zero** ocorrências de `Math.random()` nos 74 arquivos do escopo.

**Fabricado de fato (aparece como métrica real para o usuário):**

1. `src/hooks/useCareerProgress.ts:18-23` — estado inicial literal: `"Júnior II"`, `"Pleno I"`,
   `progress: 65`, `daysInLevel: 184`, `requirementsCompleted: 3`,
   `trackName: "Engenharia de Software"`. Renderizado por `src/components/dashboard/EvolutionCard.tsx:58-78`.
2. `src/hooks/useCareerProgress.ts:83` — `progress: 45, // Fallback dinâmico para demo` — o percentual
   é constante **mesmo quando há registro em `user_career_progress`**.
3. `src/hooks/useCareerProgress.ts:85` — `requirementsCompleted: 3` fixo no mesmo caminho.
4. `src/hooks/useCareerProgress.ts:90` — sem registro no banco, comentário explícito
   "mantém os mocks e marca como carregado": o card sai do estado de loading exibindo os literais
   do item 1 como se fossem dados do usuário.

**Listas/escalas literais que limitam ou contradizem a fonte dinâmica:**

5. `src/components/objectives/ObjectiveForm.tsx:15` — `periodOptions` com 8 períodos fixos, enquanto
   `src/pages/Metas.tsx:147` filtra por períodos vindos de `rpc("get_okr_periods")`
   (`src/hooks/useObjectivesList.ts:143`).
6. `src/components/evaluation/EvaluationForm.tsx:15-21` — `ratingLabels` fixos de 1 a 5 e denominador
   `/5` em `:178`, ignorando `scale_min`/`scale_max` configurados em
   `src/components/evaluation/CycleConfigFields.tsx:66-89`.
7. `src/components/clima/SurveysTab.tsx:75` — `totalProfiles={totalProfiles || s.respondent_count}`:
   quando o total de perfis é 0, o denominador vira o próprio número de respondentes e a "Adesão"
   exibida em `src/components/clima/SurveyCard.tsx:59` e `:117` mostra **100%**.
8. `src/components/oneonone/AgendaWeekGrid.tsx:17` (`HOURS` = 08–20) e `:27` (`length: 5`, seg–sex) —
   janela fixa que oculta reuniões fora dela.
9. `src/components/trainings/CertificateDialog.tsx:23` — "Código de verificação" derivado de
   `enrollment.id.slice(0,8)`, impresso no PDF (`:85`) sem nenhum verificador no repositório.
10. `src/components/recognition/RecognitionForm.tsx:45` e `:131-138` — pontuação padrão 10 e faixa
    0–100 fixas no slider (não há tabela de política de pontos consultada).
11. `src/components/trainings/TrainingForm.tsx:57-58` — defaults `"4"` horas e capa `"📚"`
    (default benigno de formulário, registrado por completude).
12. `src/components/clima/QuestionEditor.tsx:30-42` — `TYPE_LABEL`/`typeOptions` com os quatro tipos
    do enum atual (relevante para a Etapa C do plano, ver seção anterior).

**Formulários sem persistência:** nenhum encontrado. Todos os `submit`/`handleSave` do escopo
terminam em um `insert`/`update`/`upsert`/`rpc` (colunas "Fonte de dados" da tabela acima).

**Botão sem handler / toast "em breve" / `disabled` fixo:** nenhum encontrado
(`grep -rniE "em breve|coming soon|TODO|FIXME"` no escopo = 0 acertos).

---

## Componentes sem consumidor — com prova do grep

**Nenhum.** Para cada um dos 74 arquivos rodei
`grep -rn "\bNome\b" src --include=*.tsx --include=*.ts`, descartando (a) o próprio arquivo e
(b) as linhas de `index.ts` (re-export não é consumo). Todos têm ao menos um consumidor real.
Os casos que um regex frouxo mataria — e que a checagem por múltiplos padrões salvou:

- `SurveyCard` — **não** é importado por nenhuma página; o único consumidor é o irmão
  `src/components/clima/SurveysTab.tsx:5` (import) e `:71` (uso), e `SurveysTab` é montado em
  `src/pages/Clima.tsx:164`. Vivo por transitividade.
- `KeywordCloud` e `SentimentBadge` — só aparecem dentro de `CommentsTab.tsx:20`/`:192` e
  `:18`/`:228`; `SentimentBadge` ainda exporta o tipo `Sentiment` consumido em
  `src/hooks/useSentimentAnalysis.ts:4`.
- `AgendaMeetingChip` — usado como componente em `AgendaWeekGrid.tsx:107` **e** como função
  re-exportada `resolveChipState` em `AgendaDayList.tsx:9` e `:53` (`AgendaMeetingChip.tsx:71`).
- `CycleConfigFields` — não sai do domínio: `CycleForm.tsx:17` e `:164`.
- `CycleProgressPanel` — não está no barril `src/components/evaluation/index.ts`; é importado por
  caminho direto em `src/pages/avaliacao/CyclesTab.tsx:8` e montado em `:120`.
- `StarRating` — só `EnrollmentProgressDialog.tsx:11` e `:120`.
- `PIMFormFooter` — exportado do mesmo arquivo de `PIMSection` (`PIMSection.tsx:107`) e usado 8×
  em `src/pages/MeuPerfil.tsx` (`:94`, `:124`, `:164`, `:192`, `:219`, `:256`, `:293`, `:334`).
- `succession/labels.ts` — não é componente; consumido por `SuccessionCandidateForm.tsx:15`,
  `SuccessionPlanForm.tsx:15` e `SuccessionCandidatesList.tsx:7`.
- `KpiCard` — cuidado com falso positivo: existe um `KpiCard` **local e homônimo** em
  `src/pages/PeopleAnalytics.tsx:47`, que não é o do dashboard. O componente de
  `src/components/dashboard/KpiCard.tsx` tem consumidores próprios em
  `src/pages/dashboard/KpiGrid.tsx:3`, `src/pages/avaliacao/StatsGrid.tsx:2`,
  `src/pages/Metas.tsx:38` e `src/pages/treinamentos/TreinamentosKpis.tsx:2`.

**Não existe refactor abandonado (duas implementações do mesmo domínio) neste escopo**: a única
duplicação de nome encontrada é o `KpiCard` local de `PeopleAnalytics.tsx:47`, que é um componente
de página independente, e ambos estão em uso.

---

## RPCs referenciadas neste escopo (lista de nomes)

Chamada direta de dentro de um componente do escopo:

- `get_survey_text_responses` — `src/components/clima/CommentsTab.tsx:49`

Chamadas pelos hooks que alimentam os componentes do escopo:

- `get_climate_metrics` — `src/hooks/useClimate.ts:139`
- `get_climate_enps_history` — `src/hooks/useClimate.ts:111`
- `get_climate_heatmap` — `src/hooks/useClimate.ts:614`
- `get_survey_text_responses` — `src/hooks/useClimate.ts:545`
- `generate_pulse_occurrence` — `src/hooks/useClimate.ts:412`
- `get_survey_keyword_cloud` — `src/hooks/useKeywordCloud.ts:22`
- `get_engagement_scores` — `src/hooks/useEngagement.ts:140`
- `get_one_on_one_metrics` — `src/hooks/useOneOnOnesList.ts:76`
- `get_trainings_metrics` — `src/hooks/useTrainings.ts:125`
- `get_cycle_progress` — `src/hooks/useCycleConfig.ts:34`
- `get_weighted_scores` — `src/hooks/useCycleConfig.ts:47`
- `generate_cycle_assignments` — `src/hooks/useCycleConfig.ts:141`
- `get_okr_metrics` — `src/hooks/useObjectivesList.ts:57`
- `get_okr_periods` — `src/hooks/useObjectivesList.ts:143`
- `get_feedback_metrics` — `src/hooks/useFeedbacks.ts:301`
- `get_recognition_metrics` — `src/hooks/useRecognition.ts:103`
- `replace_user_pinned` — `src/hooks/pinned/serverSync.ts:142` (via `PinnedShortcuts`)

Não-RPC, registrados por completude:

- Edge function `analyze-sentiment` — `src/hooks/useSentimentAnalysis.ts:65`
- View `v_headcount_por_departamento` — `src/hooks/useHeadcount.ts:14`

Todos os 17 nomes de RPC acima aparecem também no SQL versionado em `supabase/migrations/`
(verificado por `grep -rl`). Isso prova apenas que a definição está no repositório — **não** afirma
nada sobre o estado do banco em runtime.

---

## Cobertura declarada

**Li 74 de 74 arquivos** do escopo (~9.722 linhas), integralmente:

- `src/components/clima/` — 13 arquivos (1.957 linhas)
- `src/components/oneonone/` — 11 arquivos (1.060 linhas)
- `src/components/trainings/` — 8 arquivos (1.040 linhas)
- `src/components/evaluation/` — 6 arquivos (1.009 linhas)
- `src/components/dashboard/` — 6 arquivos (927 linhas)
- `src/components/pdi/` — 7 arquivos (808 linhas)
- `src/components/succession/` — 5 arquivos (781 linhas)
- `src/components/objectives/` — 5 arquivos (572 linhas)
- `src/components/recognition/` — 4 arquivos (525 linhas)
- `src/components/calibration/` — 2 arquivos (283 linhas)
- `src/components/nine-box/` — 2 arquivos (281 linhas)
- `src/components/feedback/` — 2 arquivos (247 linhas)
- `src/components/agenda/` — 2 arquivos (116 linhas)
- `src/components/pim/` — 1 arquivo (116 linhas)

Arquivos fora do escopo (hooks, páginas, migrações) foram lidos apenas como **prova de consumo e de
persistência**, nunca auditados por si.
