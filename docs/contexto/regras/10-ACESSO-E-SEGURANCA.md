# 10 · ACESSO E SEGURANÇA — quem pode o quê

> Gerado automaticamente por AI Context Sync v1.3.2 · commit `07ba31e8f6` · branch `main` · 2027-01-01 17:26 UTC
> Não edite à mão — regras humanas vão em `manual/`.

## Perfis / roles identificados

`admin`, `colaborador`, `combobox`, `gestor`, `role`, `searchbox`, `textbox`

- Tabelas de perfil/permissão: `user_roles`, `talent_pool_members`
- Colunas de perfil: `user_roles.role` (app_role NOT NULL), `calibration_participants.role` (text NOT NULL DEFAULT 'member' CHECK (role IN ('facilitator','member','observer')))
- Claims do JWT usados em políticas/funções: nenhum
- Funções usadas dentro de políticas RLS (a regra real está no corpo delas — veja `06`): `get_my_manager_id`, `has_role`, `is_calibration_participant`, `is_calibration_session_closed`, `is_manager_of`, `is_medical_certificate_reviewer`, `is_profile_related`

## Matriz tabela × operação → quem pode (derivada das políticas RLS)

| Tabela | RLS | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|---|
| `absences` | enabled | authenticated: user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) OR public.is_manager_of(auth.uid(), user_id) | authenticated: user_id = auth.uid() AND status = 'pendente' | authenticated: (user_id = auth.uid() AND status IN ('pendente')) OR public.has_role(auth.uid(), 'admin'::app_role) OR public.is_manager_of(a | — |
| `action_plan_tasks` | enabled | authenticated: assignee_id = auth.uid() OR EXISTS ( SELECT 1 FROM public.action_plans p WHERE p.id = plan_id AND (p.owner_id = auth.uid() OR<br>authenticated: EXISTS ( SELECT 1 FROM public.action_plans p WHERE p.id = plan_id AND (p.owner_id = auth.uid() OR p.created_by = auth.uid() O | authenticated: EXISTS ( SELECT 1 FROM public.action_plans p WHERE p.id = plan_id AND (p.owner_id = auth.uid() OR p.created_by = auth.uid() O | authenticated: EXISTS ( SELECT 1 FROM public.action_plans p WHERE p.id = plan_id AND (p.owner_id = auth.uid() OR p.created_by = auth.uid() O | authenticated: EXISTS ( SELECT 1 FROM public.action_plans p WHERE p.id = plan_id AND (p.owner_id = auth.uid() OR p.created_by = auth.uid() O |
| `action_plans` | enabled | authenticated: public.has_role(auth.uid(), 'admin')<br>authenticated: owner_id = auth.uid() OR created_by = auth.uid()<br>authenticated: owner_id IS NOT NULL AND public.is_manager_of(auth.uid(), owner_id) | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin')<br>authenticated: owner_id = auth.uid() OR created_by = auth.uid() | authenticated: public.has_role(auth.uid(), 'admin') |
| `ai_insights` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'gestor'::public.app_role) | — | — | — |
| `api_audit_log` | enabled | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | — | — |
| `api_tokens` | enabled | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `asset_assignments` | enabled | authenticated: user_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), user_id)<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `assets` | enabled | authenticated: true<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `benefits` | enabled | public: auth.uid() = user_id | — | — | — |
| `calibration_items` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR public.is_calibration_participant(session_id, auth.uid()) OR (evaluee_id = <br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR public.is_calibration_participant(session_id, auth.uid()) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR public.is_calibration_participant(session_id, auth.uid()) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR public.is_calibration_participant(session_id, auth.uid()) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR public.is_calibration_participant(session_id, auth.uid()) |
| `calibration_participants` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR user_id = auth.uid() OR public.is_calibration_participant(session_id, auth.<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR EXISTS (SELECT 1 FROM public.calibration_sessions s WHERE s.id = session_id | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR EXISTS (SELECT 1 FROM public.calibration_sessions s WHERE s.id = session_id | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR EXISTS (SELECT 1 FROM public.calibration_sessions s WHERE s.id = session_id | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR EXISTS (SELECT 1 FROM public.calibration_sessions s WHERE s.id = session_id |
| `calibration_sessions` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR facilitator_id = auth.uid() OR public.is_calibration_participant(id, auth.u | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR (public.has_role(auth.uid(), 'gestor'::app_role) AND facilitator_id = auth. | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR facilitator_id = auth.uid() | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR facilitator_id = auth.uid() |
| `candidate_applications` | enabled | authenticated: has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.candidates c WHERE c.id = candidate_id AND c.user_id = auth.uid( | authenticated: has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.candidates c WHERE c.id = candidate_id AND c.user_id = auth.uid( | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `candidates` | enabled | authenticated: has_role(auth.uid(),'admin') OR user_id = auth.uid() | authenticated: user_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') OR user_id = auth.uid() | authenticated: has_role(auth.uid(),'admin') |
| `career_paths` | enabled | authenticated: true | — | — | — |
| `career_steps` | enabled | authenticated: true | — | — | — |
| `cleanup_explain_log` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: false | — | — |
| `cleanup_run_log` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: false | — | — |
| `climate_surveys` | enabled | authenticated: has_role(auth.uid(),'admin')<br>authenticated: status IN ('active'::survey_status, 'closed'::survey_status) OR public.has_role(auth.uid(), 'admin'::app_role) | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `company_values` | enabled | authenticated: is_active OR public.has_role(auth.uid(), 'admin'::app_role)<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `compensation_alert_log` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role)<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `competencies` | enabled | authenticated: true<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `cycle_competencies` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `departments` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `disciplinary_records` | enabled | public: auth.uid() = user_id | — | — | — |
| `document_acknowledgments` | enabled | authenticated: user_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: user_id = auth.uid() | — | — |
| `email_configurations` | enabled | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') |
| `email_templates` | enabled | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') |
| `employee_addresses` | enabled | — | — | — | — |
| `employee_dependents` | enabled | — | — | — | — |
| `employee_documents` | enabled | — | — | — | — |
| `employee_education` | enabled | — | — | — | — |
| `employee_emergency_contacts` | enabled | — | — | — | — |
| `employee_languages` | enabled | — | — | — | — |
| `employee_onboarding` | enabled | authenticated: user_id = auth.uid() OR buddy_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), user_id)<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `employee_onboarding_tasks` | enabled | authenticated: assigned_to = auth.uid() OR has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.employee_onboarding eo WHERE eo.id = | authenticated: has_role(auth.uid(),'admin') | authenticated: assigned_to = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `employee_skills` | enabled | — | — | — | — |
| `employee_work_experience` | enabled | — | — | — | — |
| `employee_work_shifts` | enabled | authenticated: user_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), user_id)<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `employment_statuses` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `engagement_factors` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') |
| `engagement_pillars` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') |
| `evaluation_cycles` | enabled | authenticated: true<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `evaluation_ratings` | enabled | authenticated: EXISTS (SELECT 1 FROM public.evaluations e WHERE e.id = evaluation_id AND (e.evaluator_id = auth.uid() OR e.evaluee_id = auth<br>authenticated: EXISTS (SELECT 1 FROM public.evaluations e WHERE e.id = evaluation_id AND e.evaluator_id = auth.uid()) | authenticated: EXISTS (SELECT 1 FROM public.evaluations e WHERE e.id = evaluation_id AND e.evaluator_id = auth.uid()) | authenticated: EXISTS (SELECT 1 FROM public.evaluations e WHERE e.id = evaluation_id AND e.evaluator_id = auth.uid()) | authenticated: EXISTS (SELECT 1 FROM public.evaluations e WHERE e.id = evaluation_id AND e.evaluator_id = auth.uid()) |
| `evaluations` | enabled | authenticated: evaluator_id = auth.uid() OR evaluee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), evaluee_id) | authenticated: has_role(auth.uid(),'admin') | authenticated: evaluator_id = auth.uid() | authenticated: has_role(auth.uid(),'admin') |
| `feature_flags` | enabled | public: auth.role() = 'authenticated'<br>public: EXISTS ( SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin' ) | public: EXISTS ( SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin' ) | public: EXISTS ( SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin' ) | public: EXISTS ( SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin' ) |
| `feedback_reactions` | enabled | authenticated: user_id = auth.uid()<br>authenticated: EXISTS ( SELECT 1 FROM public.feedbacks f WHERE f.id = feedback_reactions.feedback_id AND ( f.is_public = true OR f.from_id = | authenticated: user_id = auth.uid() | authenticated: user_id = auth.uid() | authenticated: user_id = auth.uid() |
| `feedbacks` | enabled | authenticated: is_public = true OR from_id = auth.uid() OR to_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: from_id = auth.uid() | — | authenticated: from_id = auth.uid() OR has_role(auth.uid(),'admin') |
| `holidays` | enabled | authenticated: true | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `i18n_languages` | enabled | anon, authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') |
| `i18n_translations` | enabled | anon, authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') |
| `interview_feedback` | enabled | authenticated: has_role(auth.uid(),'admin') OR interviewer_id = auth.uid() OR EXISTS (SELECT 1 FROM public.interviews i WHERE i.id = intervi<br>authenticated: interviewer_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: interviewer_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: interviewer_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: interviewer_id = auth.uid() OR has_role(auth.uid(),'admin') |
| `interviews` | enabled | authenticated: has_role(auth.uid(),'admin') OR auth.uid() = ANY(interviewers)<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `job_titles` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `key_result_updates` | enabled | authenticated: EXISTS (SELECT 1 FROM public.key_results kr JOIN public.objectives o ON o.id = kr.objective_id WHERE kr.id = key_result_id AN | authenticated: user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.key_results kr JOIN public.objectives o ON o.id = kr.objective_id WHERE | — | — |
| `key_results` | enabled | authenticated: EXISTS (SELECT 1 FROM public.objectives o WHERE o.id = objective_id AND (o.owner_id = auth.uid() OR o.scope IN ('team','compa<br>authenticated: EXISTS (SELECT 1 FROM public.objectives o WHERE o.id = objective_id AND (o.owner_id = auth.uid() OR has_role(auth.uid(),'admi | authenticated: EXISTS (SELECT 1 FROM public.objectives o WHERE o.id = objective_id AND (o.owner_id = auth.uid() OR has_role(auth.uid(),'admi | authenticated: EXISTS (SELECT 1 FROM public.objectives o WHERE o.id = objective_id AND (o.owner_id = auth.uid() OR has_role(auth.uid(),'admi | authenticated: EXISTS (SELECT 1 FROM public.objectives o WHERE o.id = objective_id AND (o.owner_id = auth.uid() OR has_role(auth.uid(),'admi |
| `languages_catalog` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') |
| `learning_badges` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `learning_path_enrollments` | enabled | authenticated: user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) OR public.is_manager_of(auth.uid(), user_id)<br>authenticated: user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) | authenticated: user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) | authenticated: user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) | authenticated: user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) |
| `learning_path_items` | enabled | authenticated: EXISTS (SELECT 1 FROM public.learning_paths p WHERE p.id = path_id AND (p.is_published OR public.has_role(auth.uid(), 'admin'<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `learning_paths` | enabled | authenticated: is_published OR public.has_role(auth.uid(), 'admin'::app_role)<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `learning_points_log` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `leave_approvals` | enabled | authenticated: approver_id = auth.uid() OR has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.absences a WHERE a.id = absence_id A | authenticated: has_role(auth.uid(),'admin') | authenticated: approver_id = auth.uid() OR has_role(auth.uid(),'admin') | — |
| `leave_entitlements` | enabled | authenticated: user_id = auth.uid() OR public.has_role(auth.uid(), 'admin') OR public.is_profile_related(user_id)<br>authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') |
| `leave_request_comments` | enabled | authenticated: author_id = auth.uid() OR public.has_role(auth.uid(), 'admin') OR EXISTS ( SELECT 1 FROM public.absences a WHERE a.id = absen | authenticated: author_id = auth.uid() AND EXISTS ( SELECT 1 FROM public.absences a WHERE a.id = absence_id AND (a.user_id = auth.uid() OR pu | authenticated: author_id = auth.uid() OR public.has_role(auth.uid(), 'admin') | authenticated: author_id = auth.uid() OR public.has_role(auth.uid(), 'admin') |
| `leave_request_days` | enabled | authenticated: EXISTS (SELECT 1 FROM public.absences a WHERE a.id = absence_id AND (a.user_id = auth.uid() OR has_role(auth.uid(),'admin') O<br>authenticated: EXISTS (SELECT 1 FROM public.absences a WHERE a.id = absence_id AND ((a.user_id = auth.uid() AND a.status = 'pendente') OR ha | authenticated: EXISTS (SELECT 1 FROM public.absences a WHERE a.id = absence_id AND ((a.user_id = auth.uid() AND a.status = 'pendente') OR ha | authenticated: EXISTS (SELECT 1 FROM public.absences a WHERE a.id = absence_id AND ((a.user_id = auth.uid() AND a.status = 'pendente') OR ha | authenticated: EXISTS (SELECT 1 FROM public.absences a WHERE a.id = absence_id AND ((a.user_id = auth.uid() AND a.status = 'pendente') OR ha |
| `leave_types` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') |
| `locations` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `medical_certificates` | enabled | authenticated: user_id = auth.uid() OR public.is_medical_certificate_reviewer(auth.uid()) OR EXISTS (SELECT 1 FROM public.profiles p WHERE p | — | — | — |
| `nine_box_configs` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `nine_box_placements` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role)<br>authenticated: public.is_manager_of(auth.uid(), user_id) OR user_id = auth.uid() | authenticated: public.has_role(auth.uid(), 'admin'::app_role)<br>authenticated: public.is_manager_of(auth.uid(), user_id) AND placed_by = auth.uid() | authenticated: public.has_role(auth.uid(), 'admin'::app_role)<br>authenticated: public.is_manager_of(auth.uid(), user_id) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `notification_rate_limit_hits` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: false | — | — |
| `notification_rate_limits` | enabled | service_role: true | authenticated: auth.uid() = user_id<br>service_role: true | service_role: true | service_role: true |
| `notifications` | enabled | authenticated: user_id = auth.uid()<br>authenticated: has_role(auth.uid(), 'admin'::app_role) OR is_manager_of(auth.uid(), user_id) | — | authenticated: user_id = auth.uid() | — |
| `objectives` | enabled | authenticated: owner_id = auth.uid() OR scope IN ('team','company') OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), owner_id)<br>authenticated: owner_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: owner_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: owner_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: owner_id = auth.uid() OR has_role(auth.uid(),'admin') |
| `onboarding_checklists` | enabled | authenticated: true<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `onboarding_tasks` | enabled | authenticated: true<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `one_on_one_actions` | enabled | authenticated: EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id AND (m.manager_id = auth.uid() OR m.report_id = auth.uid()<br>authenticated: EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() | authenticated: EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() | authenticated: EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() | authenticated: EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() |
| `one_on_one_topics` | enabled | authenticated: EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id AND (m.manager_id = auth.uid() OR m.report_id = auth.uid()<br>authenticated: EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() | authenticated: EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() | authenticated: EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() | authenticated: EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() |
| `one_on_ones` | enabled | authenticated: manager_id = auth.uid() OR report_id = auth.uid() OR has_role(auth.uid(),'admin')<br>authenticated: manager_id = auth.uid() OR report_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: manager_id = auth.uid() OR report_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: manager_id = auth.uid() OR report_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: manager_id = auth.uid() OR report_id = auth.uid() OR has_role(auth.uid(),'admin') |
| `opinion_channel_authors` | enabled | authenticated: author_id = auth.uid() | authenticated: author_id = auth.uid() | — | authenticated: author_id = auth.uid() |
| `opinion_channel_messages` | enabled | authenticated: public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.opinion_channel_authors a WHERE a.message_id = id AND a. | authenticated: true | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') |
| `opinion_channel_replies` | enabled | authenticated: public.has_role(auth.uid(), 'admin') OR EXISTS ( SELECT 1 FROM public.opinion_channel_authors a WHERE a.message_id = opinion_ | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: author_id = auth.uid() OR public.has_role(auth.uid(), 'admin') | authenticated: author_id = auth.uid() OR public.has_role(auth.uid(), 'admin') |
| `organization_documents` | enabled | authenticated: is_active AND (audience = 'all' OR (audience = 'managers' AND (has_role(auth.uid(),'gestor') OR has_role(auth.uid(),'admin'))<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `organization_settings` | enabled | authenticated: true | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') |
| `pay_grades` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `payroll_records` | enabled | public: auth.uid() = user_id | — | — | — |
| `pdi_actions` | enabled | authenticated: EXISTS (SELECT 1 FROM public.pdi_plans p WHERE p.id = plan_id AND (p.employee_id = auth.uid() OR has_role(auth.uid(),'admin')<br>authenticated: EXISTS (SELECT 1 FROM public.pdi_plans p WHERE p.id = plan_id AND (p.employee_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: EXISTS (SELECT 1 FROM public.pdi_plans p WHERE p.id = plan_id AND (p.employee_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: EXISTS (SELECT 1 FROM public.pdi_plans p WHERE p.id = plan_id AND (p.employee_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: EXISTS (SELECT 1 FROM public.pdi_plans p WHERE p.id = plan_id AND (p.employee_id = auth.uid() OR has_role(auth.uid(),'admin') |
| `pdi_plans` | enabled | authenticated: employee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), employee_id)<br>authenticated: employee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), employee_id) | authenticated: employee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), employee_id) | authenticated: employee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), employee_id) | authenticated: employee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), employee_id) |
| `profiles` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::public.app_role)<br>authenticated: public.is_profile_related(id) | — | authenticated: public.has_role(auth.uid(), 'admin')<br>authenticated: auth.uid() = id | — |
| `public_profiles` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `recognition_reactions` | enabled | authenticated: EXISTS ( SELECT 1 FROM public.recognitions r WHERE r.id = recognition_reactions.recognition_id AND ( r.visibility = 'public'  | authenticated: user_id = auth.uid() AND EXISTS ( SELECT 1 FROM public.recognitions r WHERE r.id = recognition_reactions.recognition_id AND ( | — | authenticated: user_id = auth.uid() |
| `recognitions` | enabled | authenticated: visibility = 'public' OR sender_id = auth.uid() OR receiver_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) | authenticated: sender_id = auth.uid() | authenticated: sender_id = auth.uid() | authenticated: sender_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) |
| `report_definitions` | enabled | authenticated: is_active AND ( 'admin' = ANY(allowed_roles) AND has_role(auth.uid(),'admin') OR 'gestor' = ANY(allowed_roles) AND has_role(a<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `report_executions` | enabled | authenticated: executed_by = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: executed_by = auth.uid() | — | — |
| `security_alert_last_fired` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: false | — | — |
| `security_alert_settings` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: false | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: false |
| `security_audit_log` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: false | — | — |
| `skills_catalog` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') |
| `succession_candidates` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'gestor'::app_role) OR user_id = auth.uid()<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `succession_plans` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'gestor'::app_role) OR incumbent_id = auth.uid(<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `survey_participants` | enabled | authenticated: has_role(auth.uid(), 'admin'::app_role)<br>authenticated: user_id = auth.uid() | authenticated: has_role(auth.uid(), 'admin'::app_role) | authenticated: has_role(auth.uid(), 'admin'::app_role) | authenticated: has_role(auth.uid(), 'admin'::app_role) |
| `survey_questions` | enabled | authenticated: has_role(auth.uid(),'admin')<br>authenticated: EXISTS ( SELECT 1 FROM public.climate_surveys s WHERE s.id = survey_questions.survey_id AND (s.status IN ('active'::survey_st | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `survey_responses` | enabled | authenticated: has_role(auth.uid(),'admin')<br>authenticated: user_id = auth.uid() | authenticated: EXISTS (SELECT 1 FROM public.climate_surveys s WHERE s.id = survey_id AND s.status = 'active') AND ( (EXISTS (SELECT 1 FROM p | — | — |
| `talent_pool_members` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'gestor'::app_role) OR user_id = auth.uid()<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `talent_pools` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'gestor'::app_role) OR EXISTS ( SELECT 1 FROM p<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `time_adjustments` | enabled | public: auth.uid() = user_id<br>authenticated: EXISTS ( SELECT 1 FROM public.profiles p WHERE p.id = time_adjustments.user_id AND p.manager_id = auth.uid() ) OR public.has_ | public: auth.uid() = user_id<br>authenticated: EXISTS ( SELECT 1 FROM public.profiles p WHERE p.id = time_adjustments.user_id AND p.manager_id = auth.uid() ) OR public.has_ | public: auth.uid() = user_id<br>authenticated: EXISTS ( SELECT 1 FROM public.profiles p WHERE p.id = time_adjustments.user_id AND p.manager_id = auth.uid() ) OR public.has_ | public: auth.uid() = user_id<br>authenticated: EXISTS ( SELECT 1 FROM public.profiles p WHERE p.id = time_adjustments.user_id AND p.manager_id = auth.uid() ) OR public.has_ |
| `time_configurations` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `time_entries` | enabled | public: auth.uid() = user_id<br>authenticated: EXISTS ( SELECT 1 FROM public.profiles p WHERE p.id = time_entries.user_id AND p.manager_id = auth.uid() ) OR public.has_role | public: auth.uid() = user_id | — | — |
| `time_records` | enabled | public: auth.uid() = user_id<br>public: EXISTS (SELECT 1 FROM public.profiles WHERE id = public.time_records.user_id AND manager_id = auth.uid()) | — | — | — |
| `training_enrollments` | enabled | authenticated: user_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), user_id)<br>authenticated: user_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: user_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: user_id = auth.uid() OR has_role(auth.uid(),'admin') | authenticated: user_id = auth.uid() OR has_role(auth.uid(),'admin') |
| `training_reviews` | enabled | authenticated: user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role) OR is_manager_of(auth.uid(), user_id) | authenticated: user_id = auth.uid() AND EXISTS ( SELECT 1 FROM public.training_enrollments e WHERE e.training_id = training_reviews.training | authenticated: user_id = auth.uid() | authenticated: user_id = auth.uid() |
| `trainings` | enabled | authenticated: true<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `transportation_vouchers` | enabled | public: auth.uid() = user_id | — | — | — |
| `user_career_progress` | enabled | public: auth.uid() = user_id | — | — | — |
| `user_pinned_searches` | enabled | authenticated: user_id = auth.uid() | authenticated: user_id = auth.uid() | authenticated: user_id = auth.uid() | authenticated: user_id = auth.uid() |
| `user_preferences` | enabled | authenticated: user_id = auth.uid() | authenticated: user_id = auth.uid() | authenticated: user_id = auth.uid() | — |
| `user_roles` | enabled | authenticated: public.has_role(auth.uid(), 'admin')<br>authenticated: user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) OR public.is_manager_of(auth.uid(), user_id) | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') |
| `user_view_preferences` | enabled | authenticated: user_id = auth.uid() | authenticated: user_id = auth.uid() | authenticated: user_id = auth.uid() | authenticated: user_id = auth.uid() |
| `v_ajustes_ponto_por_status` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_ativos_por_colaborador` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_ausencias_calendar` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_ausencias_mensal` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_ausencias_por_colaborador` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_ausencias_por_status` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_avaliacoes_por_ciclo` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_clima_por_pesquisa` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_feedbacks_por_periodo` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_headcount_por_departamento` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_okr_progresso` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_onboarding_progresso` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_one_on_ones_por_gestor` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_pdi_progresso` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_ponto_horas_trabalhadas` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_recrutamento_pipeline` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_treinamentos_conclusao_por_area` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `v_treinamentos_por_status` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `vacancies` | enabled | public: status = 'published' OR has_role(auth.uid(),'admin') OR has_role(auth.uid(),'gestor')<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `vacation_records` | enabled | public: auth.uid() = user_id | — | — | — |
| `variable_compensation` | enabled | public: auth.uid() = user_id | — | — | — |
| `webhook_deliveries` | enabled | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `webhook_subscriptions` | enabled | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `work_shifts` | enabled | authenticated: true<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `workflow_definitions` | enabled | authenticated: true<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `workflow_history` | enabled | authenticated: EXISTS (SELECT 1 FROM public.workflow_instances i WHERE i.id = instance_id AND (i.initiator_id = auth.uid() OR has_role(auth. | authenticated: has_role(auth.uid(),'admin') | — | — |
| `workflow_instances` | enabled | authenticated: initiator_id = auth.uid() OR has_role(auth.uid(),'admin')<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `workflow_states` | enabled | authenticated: true<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |
| `workflow_transitions` | enabled | authenticated: true<br>authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') | authenticated: has_role(auth.uid(),'admin') |

> `—` com RLS ligado = ninguém além de service_role. `sem RLS` = qualquer chave anon lê/escreve tudo.

## Onde o RLS é IGNORADO (service_role) — 65 arquivo(s)

- `scripts/ai-context/cenarios.fixture.mjs`
- `scripts/ai-context/gerar.unit.mjs`
- `scripts/regras_negocio/generate.py`
- `scripts/supabase_snapshot/snapshot.py`
- `src/components/configuracoes/DataPrivacyTab.tsx`
- `src/test/regressions/hardening-lote3-contracts.test.ts`
- `supabase/functions/engagement-insights/index.ts`
- `supabase/functions/gdpr-delete-user/index.ts`
- `supabase/functions/migrate-helper/index.ts`
- `supabase/functions/notify-compensation-alerts/index.ts`
- `supabase/functions/notify-cron-failures/index.ts`
- `supabase/functions/notify-one-on-one-reminders/index.ts`
- `supabase/functions/notify-sensitive-action-bursts/index.test.ts`
- `supabase/functions/notify-sensitive-action-bursts/index.ts`
- `supabase/functions/notify-training-deadlines/_probe.test.ts`
- `supabase/functions/notify-training-deadlines/index.test.ts`
- `supabase/functions/notify-training-deadlines/index.ts`
- `supabase/functions/ponto-reminders/index.ts`
- `supabase/functions/public-api/index.ts`
- `supabase/functions/send-email/index.ts`
- `supabase/functions/webhook-dispatch/index.ts`
- `supabase/migrations/20260421173634_6d6c2d63-0963-491a-b5dc-5d06f274e08c.sql`
- `supabase/migrations/20260421185047_b59a254c-ac6d-42c3-ac99-b36e250b9ec1.sql`
- `supabase/migrations/20260422112706_ea82e5c3-d1ef-4f22-a755-8ee4757b4754.sql`
- `supabase/migrations/20260422115051_d5b891a0-cbfe-49c3-a615-1d46f084ba34.sql`
- `supabase/migrations/20260712195235_1f8ad900-16d1-4d0d-acb6-9a90c5575e35.sql`
- `supabase/migrations/20260712195443_67e9d553-b929-4427-bd41-5a1fbf2ad873.sql`
- `supabase/migrations/20260712203353_82345c14-e2c6-4e36-aec4-85f687329348.sql`
- `supabase/migrations/20260712221351_b0828f03-98f6-4538-b27b-01267d174cdd.sql`
- `supabase/migrations/20260717105218_89697e38-876e-48d7-94e2-695bf10c4481.sql`
- `supabase/migrations/20260717113330_c21382fa-ac83-4dea-aad4-8e19e9e4bb58.sql`
- `supabase/migrations/20260717114339_004c34fa-1046-4e8e-a3fb-40c6d25d2bf3.sql`
- `supabase/migrations/20260717114943_8932512b-64ff-4d18-b7d0-f6de7163768a.sql`
- `supabase/migrations/20260717115205_801c2586-c9df-4226-93ab-d0579590be78.sql`
- `supabase/migrations/20260717115336_e779bc2e-a7ef-4eb5-8a05-ab8a7c6ffaa1.sql`
- `supabase/migrations/20260717115426_5d40342c-c4a1-4a26-8f28-054d554aa2a3.sql`
- `supabase/migrations/20260717115522_f0038963-4d8f-4a53-b253-1d8397cae319.sql`
- `supabase/migrations/20260717115730_9002b5c2-ba7e-49e7-a64c-3f71f5a18924.sql`
- `supabase/migrations/20260717115813_cb6b8070-56fb-4438-815c-8eb4978a660c.sql`
- `supabase/migrations/20260717120101_6d67f747-811c-4884-8c62-9078621dcc9a.sql`
- `supabase/migrations/20260723153615_5a195ae0-1962-436d-8021-77f71a33a4d6.sql`
- `supabase/migrations/20260723162807_e2b056ba-487a-4528-9919-df8f69fb26aa.sql`
- `supabase/migrations/20260726154505_ce2d170c-8854-4778-953e-706b437b925b.sql`
- `supabase/migrations/20260726160634_a1f973d6-86f4-4f41-ae30-b8825109f5ef.sql`
- `supabase/migrations/20260726161017_06ff8579-b4b2-408d-8a5a-f7f9fa154481.sql`
- `supabase/migrations/20260726161329_f67680c7-93a5-4339-9760-51afc6073b5d.sql`
- `supabase/migrations/20260726161855_3cc134d4-7b5f-4033-a12b-25555bc3b3b7.sql`
- `supabase/migrations/20260726162416_8250b244-684e-44ff-b1f9-b7df88c5a516.sql`
- `supabase/migrations/20260726162858_30aa2f8d-a771-4ffe-9cf7-169447f2321d.sql`
- `supabase/migrations/20260726175328_badd6035-bdcb-4ddd-9eaa-acd1b74d4b96.sql`
- `supabase/migrations/20260726175635_031679de-afca-4b0b-973f-cddefcb6b093.sql`
- `supabase/migrations/20260726181508_94ff750a-51d4-4e9f-9e5d-677240d71533.sql`
- `supabase/migrations/20260726183252_d5ece959-74a1-4e57-bbaf-127d75ab21d4.sql`
- `supabase/migrations/20260726184139_2efa82ec-8f90-42d9-834c-16fe01f503d1.sql`
- `supabase/migrations/20260726184555_5770832e-3595-42a0-a5a0-afcd00ce5b03.sql`
- `supabase/migrations/20260727095949_86ba53f5-f393-41ed-9752-61e5aed633d4.sql`
- `supabase/migrations/20260727130747_65422719-0fbc-406d-9027-3b5819e88279.sql`
- `supabase/migrations/20260728140000_c1f7a05b-3e94-4d2a-b7c8-5a9d2e4f6b71.sql`
- `supabase/migrations/20260728150000_8d3a6f21-5b7e-4c91-a0f4-7e2d9c1b8a35.sql`
- `supabase/migrations/20260728160000_5e9c1d74-3a82-4f6b-9c15-8d2e7a04b3cf.sql`
- `supabase/migrations/20260728170000_9b1e4c72-6d38-4a51-b7f0-3c5a8e1d9f42.sql`
- `supabase/migrations/20261229184500_3f7a91c2-5e14-4b8d-9a06-2c7d4e8f1b53.sql`
- `supabase/migrations/20270106130000_organization_settings.sql`
- `supabase/migrations/20270107120000_opinion_channel_fix_role.sql`
- `supabase/migrations/20270108090000_medical_certificates.sql`

## Funções SQL `SECURITY DEFINER` (rodam com privilégio do dono, ignoram RLS)

- `_cleanup_index_created_at`
- `_cleanup_job_id`
- `_notify_medical_certificate_reviewers`
- `_notify_medical_certificate_status`
- `analyze_hot_tables`
- `audit_feedback_delete`
- `audit_profile_update_by_other`
- `audit_user_roles`
- `cancel_leave_request`
- `cancel_medical_certificate`
- `check_absence_overlap`
- `check_cleanup_staleness`
- `cleanup_notification_rate_limits`
- `compare_cleanup_duration_around_index`
- `convert_opinion_to_action_plan`
- `create_api_token`
- `decide_leave_approval`
- `decide_medical_certificate`
- `enqueue_webhook`
- `explain_cleanup_rate_limits`
- `generate_cycle_assignments`
- `generate_due_pulse_occurrences`
- `generate_pulse_occurrence`
- `get_cleanup_explain_log`
- `get_cleanup_job_runs`
- `get_cleanup_recent_runs`
- `get_cleanup_run_log`
- `get_climate_enps_history`
- `get_climate_heatmap`
- `get_climate_metrics`
- `get_compensation_alerts_by_user`
- `get_cron_failures_recent`
- `get_cron_job_history`
- `get_cron_jobs_status`
- `get_cron_run_details`
- `get_current_shift`
- `get_cycle_progress`
- `get_db_connections_stats`
- `get_db_storage_stats`
- `get_engagement_risk_scores`
- `get_engagement_scores`
- `get_feedback_metrics`
- `get_leadership_scores`
- `get_learning_leaderboard`
- `get_my_email`
- `get_my_manager_id`
- `get_nine_box_matrix`
- `get_people_analytics`
- `get_pulse_trend`
- `get_rate_limit_hit_types`
- `get_rate_limit_hits`
- `get_rate_limit_hits_summary`
- `get_recent_sensitive_action_bursts`
- `get_recognition_metrics`
- `get_security_audit_by_actor`
- `get_security_audit_log`
- `get_slow_queries`
- `get_survey_group_comparison`
- `get_survey_keyword_cloud`
- `get_survey_text_responses`
- `get_trainings_metrics`
- `get_user_email`
- `get_weighted_scores`
- `handle_new_user`
- `has_role`
- `is_calibration_participant`
- `is_calibration_session_closed`
- `is_manager_of`
- `is_medical_certificate_reviewer`
- `is_profile_related`
- `leave_balance_remaining`
- `log_own_security_event`
- `log_security_event`
- `notify_sensitive_action_burst`
- `notify_user`
- `recalc_action_plan_progress`
- `recalc_learning_paths_for_user`
- `recalc_training_rating`
- `replace_user_pinned`
- `resend_compensation_alert`
- `run_cleanup_rate_limits_logged`
- `seed_first_user_data`
- `set_org_settings_updated_by`
- `start_employee_onboarding`
- `submit_leave_request`
- `submit_medical_certificate`
- `submit_opinion_message`
- `sync_asset_status`
- `tg_enqueue_employee_webhook`
- `update_security_alert_settings`
- `verify_api_token`

## Edge functions públicas (sem JWT — qualquer um chama)

- `migrate-helper`

## Rotas protegidas no front

| Rota | Guard | Roles | Arquivo |
|---|---|---|---|
| ... | Protected |  | `scripts/protected-routes-report.mjs` |
| / | Protected |  | `src/App.tsx` |
| /admin/feature-flags | Protected | admin | `src/App.tsx` |
| /admin/integracoes | Protected | admin | `src/App.tsx` |
| /admin/relatorios/:code | Protected | admin | `src/App.tsx` |
| /agenda | Protected |  | `src/App.tsx` |
| /ajuda/realtime | Protected |  | `src/App.tsx` |
| /analytics | Protected |  | `src/App.tsx` |
| /app | ProtectedRoute |  | `scripts/ai-context/gerar.unit.mjs` |
| /atestados | Protected |  | `src/App.tsx` |
| /ausencias | Protected |  | `src/App.tsx` |
| /avaliacao/* | Protected |  | `src/App.tsx` |
| /clima/* | Protected |  | `src/App.tsx` |
| /configuracoes/* | Protected |  | `src/App.tsx` |
| /configuracoes/* | ProtectedRoute |  | `src/test/regressions/routes-smoke.test.tsx` |
| /configuracoes/favoritos | Protected |  | `src/App.tsx` |
| /configuracoes/organizacao | Protected |  | `src/App.tsx` |
| /dashboard | Protected |  | `src/App.tsx` |
| /dashboard | ProtectedRoute |  | `src/test/regressions/routes-smoke.test.tsx` |
| /demo/feedback-announce | Protected |  | `src/App.tsx` |
| /feedback/* | Protected |  | `src/App.tsx` |
| /metas/* | Protected |  | `src/App.tsx` |
| /metas/* | ProtectedRoute |  | `src/test/regressions/routes-smoke.test.tsx` |
| /meu-perfil | Protected |  | `src/App.tsx` |
| /notificacoes | Protected |  | `src/App.tsx` |
| /notificacoes/historico | Protected |  | `src/App.tsx` |
| /one-on-one/* | Protected |  | `src/App.tsx` |
| /pdi | Protected |  | `src/App.tsx` |
| /pdi/employee/:employeeId | Protected |  | `src/App.tsx` |
| /pdi/employee/:id | ProtectedRoute |  | `src/test/regressions/routes-smoke.test.tsx` |
| /plano-carreira | Protected |  | `src/App.tsx` |
| /ponto | Protected |  | `src/App.tsx` |
| /realtime-status | Protected | admin | `src/App.tsx` |
| /reconhecimento | Protected |  | `src/App.tsx` |
| /relatorios/desenvolvimento | Protected |  | `src/App.tsx` |
| /status | Protected | admin | `src/App.tsx` |
| /sucessao | Protected |  | `src/App.tsx` |
| /treinamentos/* | Protected |  | `src/App.tsx` |
| /treinamentos/visao-geral | Protected |  | `src/App.tsx` |
| path | ProtectedRoute |  | `src/test/regressions/protected-route-roles.test.tsx` |

Guards usados: Protected, ProtectedRoute

Middleware matcher (Next.js): nenhum

## Grants / Revokes (agrupados por role e privilégio)

| Ação | Para/De | Privilégios | Objetos |
|---|---|---|---|
| grant | anon | select | `vacancies` |
| grant | anon, authenticated | select | `i18n_languages`, `i18n_translations` |
| grant | authenticated | execute | `get_survey_text_responses`, `get_my_email`, `get_user_email`, `get_cron_run_details`, `get_cron_jobs_status`, `get_rate_limit_hits`, `get_rate_limit_hits`, `get_security_audit_log`, `_cleanup_job_id`, `_cleanup_index_created_at`, `compare_cleanup_duration_around_index`, `get_cleanup_job_runs`, `get_rate_limit_hit_types`, `get_rate_limit_hits_summary`, `get_rate_limit_hits` … +48 |
| grant | authenticated | insert, update, delete | `holidays`, `leave_types`, `i18n_languages`, `i18n_translations`, `locations`, `skills_catalog`, `languages_catalog`, `organization_settings` |
| grant | authenticated | select | `public_profiles`, `holidays`, `compensation_alert_log`, `leave_types`, `locations`, `pay_grades`, `skills_catalog`, `languages_catalog`, `v_headcount_por_departamento`, `v_ausencias_mensal`, `v_ausencias_por_status`, `v_ausencias_por_colaborador`, `v_treinamentos_por_status`, `v_okr_progresso`, `v_avaliacoes_por_ciclo` … +18 |
| grant | authenticated | select, insert | `document_acknowledgments`, `workflow_history`, `report_executions`, `api_audit_log` |
| grant | authenticated | select, insert, delete | `recognition_reactions` |
| grant | authenticated | select, insert, update | `absences`, `webhook_deliveries` |
| grant | authenticated | select, insert, update, delete | `leave_entitlements`, `leave_request_comments`, `email_templates`, `email_configurations`, `departments`, `job_titles`, `employment_statuses`, `leave_request_days`, `leave_approvals`, `work_shifts`, `employee_work_shifts`, `vacancies`, `candidates`, `candidate_applications`, `interviews` … +38 |
| grant | authenticated, service_role | execute | `get_nine_box_matrix`, `is_calibration_participant`, `is_calibration_session_closed`, `get_learning_leaderboard`, `get_trainings_metrics`, `get_recognition_metrics`, `get_my_competency_radar`, `get_okr_periods`, `get_okr_metrics`, `get_one_on_one_metrics`, `generate_pulse_occurrence`, `generate_due_pulse_occurrences`, `get_pulse_trend`, `is_medical_certificate_reviewer` |
| grant | service_role | all | `holidays`, `absences`, `compensation_alert_log`, `leave_types`, `leave_entitlements`, `leave_request_comments`, `i18n_languages`, `i18n_translations`, `email_templates`, `email_configurations`, `locations`, `departments`, `job_titles`, `pay_grades`, `employment_statuses` … +61 |
| grant | service_role | execute | `analyze_hot_tables`, `verify_api_token`, `enqueue_webhook`, `enqueue_webhook`, `verify_api_token`, `get_current_shift`, `get_climate_heatmap`, `get_feedback_metrics`, `get_engagement_scores`, `get_survey_group_comparison` |
| revoke | PUBLIC | all | `get_survey_text_responses`, `get_cron_run_details`, `get_rate_limit_hit_types`, `get_rate_limit_hits_summary`, `get_rate_limit_hits`, `analyze_hot_tables`, `get_slow_queries`, `get_db_storage_stats`, `get_db_connections_stats`, `get_climate_heatmap`, `get_people_analytics`, `get_people_analytics`, `generate_pulse_occurrence`, `generate_due_pulse_occurrences`, `get_survey_group_comparison` … +5 |
| revoke | PUBLIC | execute | `cancel_leave_request`, `check_absence_overlap`, `check_cleanup_staleness`, `create_api_token`, `decide_leave_approval`, `enqueue_webhook`, `get_current_shift`, `leave_balance_remaining`, `resend_compensation_alert`, `start_employee_onboarding`, `submit_leave_request`, `sync_asset_status`, `verify_api_token`, `generate_cycle_assignments`, `get_cycle_progress` … +7 |
| revoke | PUBLIC, anon | all | `get_compensation_alerts_by_user`, `get_security_audit_by_actor`, `get_recognition_metrics`, `get_my_competency_radar`, `get_okr_periods`, `get_okr_metrics`, `get_one_on_one_metrics`, `get_feedback_metrics`, `get_engagement_risk_scores`, `get_leadership_scores` |
| revoke | PUBLIC, anon | execute | `get_trainings_metrics`, `is_medical_certificate_reviewer` |
| revoke | PUBLIC, authenticated | execute | `verify_api_token`, `get_current_shift` |
| revoke | anon | all | `get_cron_run_details`, `submit_opinion_message`, `convert_opinion_to_action_plan`, `convert_opinion_to_action_plan` |
| revoke | anon | select | `career_paths`, `career_steps`, `time_configurations` |
| revoke | authenticated | execute | `get_security_audit_log`, `get_security_audit_log`, `get_rate_limit_hits`, `get_cron_job_history`, `get_cron_failures_recent`, `cleanup_notification_rate_limits`, `update_security_alert_settings`, `get_cleanup_run_log`, `get_cleanup_recent_runs`, `get_cron_run_details`, `get_cron_jobs_status`, `run_cleanup_rate_limits_logged`, `get_rate_limit_hits_summary`, `explain_cleanup_rate_limits`, `get_cleanup_job_runs` … +22 |
| revoke | authenticated, PUBLIC | execute | `has_role`, `is_manager_of`, `is_profile_related`, `get_my_manager_id`, `log_security_event`, `check_absence_overlap`, `sync_asset_status`, `check_cleanup_staleness`, `enqueue_webhook` |
| revoke | authenticated, anon | insert, update, delete | `medical_certificates` |
| revoke | public | all | `_cleanup_job_id`, `_cleanup_index_created_at`, `compare_cleanup_duration_around_index`, `get_cleanup_job_runs`, `replace_user_pinned` |
| revoke | public, anon | all | `get_cron_jobs_status`, `get_rate_limit_hits`, `get_rate_limit_hits`, `get_security_audit_log`, `submit_medical_certificate`, `decide_medical_certificate`, `cancel_medical_certificate` |
| revoke | public, anon | execute | `get_security_audit_log`, `get_security_audit_log`, `get_rate_limit_hits`, `get_cron_job_history`, `get_cron_failures_recent`, `cleanup_notification_rate_limits`, `update_security_alert_settings`, `log_security_event`, `get_user_email`, `compare_cleanup_duration_around_index`, `explain_cleanup_rate_limits`, `get_climate_metrics`, `get_survey_text_responses`, `recalc_training_rating`, `get_rate_limit_hits_summary` … +27 |

## Riscos de acesso detectados

| Tabela | Problema | Arquivos |
|---|---|---|
| `employee_languages` | RLS ligado sem nenhuma política → só service_role acessa | `src/hooks/usePIM.ts` |
| `employee_skills` | RLS ligado sem nenhuma política → só service_role acessa | `src/hooks/usePIM.ts` |
| `user_career_progress` | front faz UPDATE mas nenhuma política RLS permite UPDATE → vai falhar/retornar vazio para usuários | `src/pages/PlanoCarreira.tsx` |
| `v_headcount_por_departamento` | acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useHeadcount.ts` |

## Multi-tenancy

_nenhuma coluna de tenant identificada — sistema single-tenant ou isolamento por usuário (auth.uid())_

## Soft delete (registros 'apagados' continuam na tabela — filtre!)

| Tabela | Coluna |
|---|---|
| `competencies` | `is_active` |
| `leave_types` | `is_active` |
| `i18n_languages` | `is_active` |
| `email_templates` | `is_active` |
| `locations` | `is_active` |
| `departments` | `is_active` |
| `job_titles` | `is_active` |
| `pay_grades` | `is_active` |
| `employment_statuses` | `is_active` |
| `skills_catalog` | `is_active` |
| `languages_catalog` | `is_active` |
| `work_shifts` | `is_active` |
| `onboarding_checklists` | `is_active` |
| `organization_documents` | `is_active` |
| `organization_documents` | `archived_at` |
| `workflow_definitions` | `is_active` |
| `report_definitions` | `is_active` |
| `api_tokens` | `is_active` |
| `webhook_subscriptions` | `is_active` |
| `company_values` | `is_active` |
| `engagement_pillars` | `is_active` |
| `engagement_factors` | `is_active` |

## Auditoria (colunas de rastreio)

| Tabela | Colunas |
|---|---|
| `profiles` | `created_at`, `updated_at` |
| `user_roles` | `created_at` |
| `evaluation_cycles` | `created_at`, `created_by`, `updated_at` |
| `competencies` | `created_at` |
| `evaluations` | `created_at`, `updated_at` |
| `evaluation_ratings` | `created_at` |
| `objectives` | `created_at`, `updated_at` |
| `key_results` | `created_at`, `updated_at` |
| `key_result_updates` | `created_at` |
| `pdi_plans` | `created_at`, `updated_at` |
| `pdi_actions` | `created_at` |
| `one_on_ones` | `created_at`, `updated_at` |
| `one_on_one_topics` | `created_at`, `created_by` |
| `one_on_one_actions` | `created_at` |
| `feedbacks` | `created_at` |
| `feedback_reactions` | `created_at` |
| `climate_surveys` | `created_at`, `created_by`, `updated_at` |
| `survey_questions` | `created_at` |
| `survey_responses` | `created_at` |
| `trainings` | `created_at`, `created_by`, `updated_at` |
| `notifications` | `created_at` |
| `training_reviews` | `created_at`, `updated_at` |
| `survey_participants` | `created_at` |
| `security_audit_log` | `created_at` |
| `notification_rate_limit_hits` | `created_at` |
| `cleanup_run_log` | `created_at` |
| `cleanup_explain_log` | `created_at` |
| `security_alert_settings` | `updated_at`, `updated_by` |
| `user_pinned_searches` | `updated_at` |
| `user_preferences` | `updated_at` |
| `user_view_preferences` | `updated_at` |
| `feature_flags` | `created_at`, `updated_at` |
| `time_records` | `created_at` |
| `payroll_records` | `created_at` |
| `benefits` | `created_at` |
| `vacation_records` | `created_at` |
| `disciplinary_records` | `created_at` |
| `variable_compensation` | `created_at` |
| `transportation_vouchers` | `created_at` |
| `career_paths` | `created_at` |
| `career_steps` | `created_at` |
| `user_career_progress` | `created_at` |
| `time_entries` | `created_at`, `updated_at` |
| `time_configurations` | `created_at`, `updated_at` |
| `time_adjustments` | `created_at`, `updated_at` |
| `holidays` | `created_at`, `created_by`, `updated_at` |
| `absences` | `created_at`, `updated_at` |
| `compensation_alert_log` | `created_at` |
| `leave_types` | `created_at`, `updated_at` |
| `leave_entitlements` | `created_at`, `created_by`, `updated_at` |
| `leave_request_comments` | `created_at`, `updated_at` |
| `i18n_languages` | `created_at`, `updated_at` |
| `i18n_translations` | `created_at`, `updated_at`, `updated_by` |
| `email_templates` | `created_at`, `updated_at`, `updated_by` |
| `email_configurations` | `created_at`, `updated_at`, `updated_by` |
| `locations` | `created_at`, `updated_at` |
| `departments` | `created_at`, `updated_at` |
| `job_titles` | `created_at`, `updated_at` |
| `pay_grades` | `created_at`, `updated_at` |
| `employment_statuses` | `created_at`, `updated_at` |
| `skills_catalog` | `created_at`, `updated_at` |
| `languages_catalog` | `created_at`, `updated_at` |
| `employee_dependents` | `created_at`, `updated_at` |
| `employee_emergency_contacts` | `created_at`, `updated_at` |
| `employee_addresses` | `created_at`, `updated_at` |
| `employee_documents` | `created_at`, `updated_at` |
| `employee_work_experience` | `created_at`, `updated_at` |
| `employee_education` | `created_at`, `updated_at` |
| `employee_skills` | `created_at`, `updated_at` |
| `employee_languages` | `created_at`, `updated_at` |
| `leave_request_days` | `created_at`, `updated_at` |
| `leave_approvals` | `created_at`, `updated_at` |
| `work_shifts` | `created_at`, `updated_at` |
| `employee_work_shifts` | `created_at`, `updated_at` |
| `vacancies` | `created_at`, `created_by`, `updated_at` |
| `candidates` | `created_at`, `updated_at` |
| `candidate_applications` | `created_at`, `updated_at` |
| `interviews` | `created_at`, `created_by`, `updated_at` |
| `interview_feedback` | `created_at`, `updated_at` |
| `onboarding_checklists` | `created_at`, `created_by`, `updated_at` |
| `onboarding_tasks` | `created_at`, `updated_at` |
| `employee_onboarding` | `created_at`, `updated_at` |
| `employee_onboarding_tasks` | `created_at`, `updated_at` |
| `assets` | `created_at`, `updated_at` |
| `asset_assignments` | `created_at`, `updated_at` |
| `organization_documents` | `created_at`, `created_by`, `updated_at` |
| `workflow_definitions` | `created_at`, `created_by`, `updated_at` |
| `workflow_states` | `created_at` |
| `workflow_transitions` | `created_at` |
| `workflow_instances` | `created_at`, `updated_at` |
| `workflow_history` | `created_at` |
| `report_definitions` | `created_at`, `created_by`, `updated_at` |
| `report_executions` | `created_at` |
| `api_tokens` | `created_at`, `created_by`, `updated_at` |
| `webhook_subscriptions` | `created_at`, `created_by`, `updated_at` |
| `webhook_deliveries` | `created_at`, `updated_at` |
| `api_audit_log` | `created_at` |
| `cycle_competencies` | `created_at`, `updated_at` |
| `nine_box_configs` | `created_at`, `created_by`, `updated_at` |
| `nine_box_placements` | `created_at`, `updated_at` |
| `calibration_sessions` | `created_at`, `created_by`, `updated_at` |
| `calibration_participants` | `created_at`, `updated_at` |
| `calibration_items` | `created_at`, `updated_at` |
| `succession_plans` | `created_at`, `created_by`, `updated_at` |
| `succession_candidates` | `created_at`, `updated_at` |
| `talent_pools` | `created_at`, `created_by`, `updated_at` |
| `talent_pool_members` | `created_at`, `updated_at` |
| `company_values` | `created_at`, `created_by`, `updated_at` |
| `recognitions` | `created_at`, `updated_at` |
| `recognition_reactions` | `created_at` |
| `learning_paths` | `created_at`, `created_by`, `updated_at` |
| `learning_path_items` | `created_at` |
| `learning_path_enrollments` | `created_at`, `updated_at` |
| `learning_points_log` | `created_at` |
| `engagement_pillars` | `created_at`, `updated_at` |
| `engagement_factors` | `created_at`, `updated_at` |
| `action_plans` | `created_at`, `created_by`, `updated_at` |
| `action_plan_tasks` | `created_at`, `updated_at` |
| `opinion_channel_messages` | `created_at`, `updated_at` |
| `opinion_channel_replies` | `created_at` |
| `opinion_channel_authors` | `created_at` |
| `ai_insights` | `created_at`, `created_by`, `updated_at` |
| `organization_settings` | `created_at`, `updated_at`, `updated_by` |
| `medical_certificates` | `created_at`, `updated_at` |
| `public_profiles` | `created_at`, `updated_at` |
| `v_onboarding_progresso` | `created_at`, `updated_at` |

## Dados pessoais / sensíveis (LGPD — cuidado em logs, exports, prompts de IA)

| Tabela | Coluna |
|---|---|
| `profiles` | `email` |
| `locations` | `address` |
| `locations` | `phone` |
| `employee_dependents` | `cpf` |
| `employee_emergency_contacts` | `email` |
| `employee_emergency_contacts` | `address` |
| `candidates` | `email` |
| `candidates` | `phone` |
| `document_acknowledgments` | `ip_address` |
| `api_audit_log` | `ip_address` |
| `v_ajustes_ponto_por_status` | `email` |
| `v_ativos_por_colaborador` | `email` |
| `v_pdi_progresso` | `email` |

## Colunas de dinheiro (tipo importa: numeric ✅ / float ❌)

| Tabela | Coluna | Tipo |
|---|---|---|
| `cleanup_explain_log` | `total_cost` | `numeric` |
| `time_records` | `total_hours` | `NUMERIC(5,2)` |
| `time_records` | `balance_hours` | `NUMERIC(5,2)` |
| `variable_compensation` | `amount` | `NUMERIC(12,2)` |
| `transportation_vouchers` | `amount` | `NUMERIC(10,2)` |
| `compensation_alert_log` | `balance_min` | `integer` |
| `v_ajustes_ponto_por_status` | `taxa_aprovacao_pct` | `number` |
| `v_ajustes_ponto_por_status` | `total_ajustes` | `number` |
| `v_ativos_por_colaborador` | `total_ativos` | `number` |
| `v_ativos_por_colaborador` | `valor_total` | `number` |
| `v_ausencias_calendar` | `total_dias` | `number` |
| `v_ausencias_mensal` | `total_dias` | `number` |
| `v_ausencias_mensal` | `total_solicitacoes` | `number` |
| `v_ausencias_por_status` | `total` | `number` |
| `v_avaliacoes_por_ciclo` | `total_avaliacoes` | `number` |
| `v_clima_por_pesquisa` | `taxa_participacao` | `number` |
| `v_clima_por_pesquisa` | `total_respostas` | `number` |
| `v_feedbacks_por_periodo` | `total_feedbacks` | `number` |
| `v_headcount_por_departamento` | `total_colaboradores` | `number` |
| `v_okr_progresso` | `total_key_results` | `number` |
| `v_one_on_ones_por_gestor` | `total_acoes` | `number` |
| `v_one_on_ones_por_gestor` | `total_reunioes` | `number` |
| `v_one_on_ones_por_gestor` | `total_topicos` | `number` |
| `v_pdi_progresso` | `total_acoes` | `number` |
| `v_ponto_horas_trabalhadas` | `total_batidas` | `number` |
| `v_recrutamento_pipeline` | `taxa_conversao_pct` | `number` |
| `v_recrutamento_pipeline` | `total_candidaturas` | `number` |
| `v_treinamentos_conclusao_por_area` | `taxa_conclusao_pct` | `number` |
| `v_treinamentos_conclusao_por_area` | `total_matriculas` | `number` |
| `v_treinamentos_por_status` | `total_matriculas` | `number` |
