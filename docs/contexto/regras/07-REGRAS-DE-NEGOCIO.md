# 07 · REGRAS DE NEGÓCIO

> Gerado automaticamente por AI Context Sync v1.3.2 · commit `f030d9e303` · branch `main` · 2027-01-01 23:51 UTC
> Não edite à mão — regras humanas vão em `manual/`.

## A. Regras escritas por humanos (`manual/` — prioridade máxima, nunca sobrescrito)

_Nenhum arquivo em `manual/`. Copie `manual/TEMPLATE-regras-de-negocio.md` para `manual/regras.md` e preencha._

## B. Quem pode ver/alterar o quê (RLS — conforme migrations do repo; schema real em `06`)

| Tabela | Política | Comando | Roles | Modo | USING | WITH CHECK |
|---|---|---|---|---|---|---|
| `profiles` | Admins can update any profile | UPDATE | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `user_roles` | Admins can manage roles | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `evaluation_cycles` | View cycles | SELECT | authenticated | permissive | `true` |  |
| `evaluation_cycles` | Admins manage cycles | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `competencies` | View competencies | SELECT | authenticated | permissive | `true` |  |
| `competencies` | Admins manage competencies | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `evaluations` | View own/related evaluations | SELECT | authenticated | permissive | `evaluator_id = auth.uid() OR evaluee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), evaluee_id)` |  |
| `evaluations` | Evaluator updates own | UPDATE | authenticated | permissive | `evaluator_id = auth.uid()` | `evaluator_id = auth.uid()` |
| `evaluations` | Admins insert evaluations | INSERT | authenticated | permissive |  | `has_role(auth.uid(),'admin')` |
| `evaluations` | Admins delete evaluations | DELETE | authenticated | permissive | `has_role(auth.uid(),'admin')` |  |
| `evaluation_ratings` | View ratings of viewable evals | SELECT | authenticated | permissive | `EXISTS (SELECT 1 FROM public.evaluations e WHERE e.id = evaluation_id AND (e.evaluator_id = auth.uid() OR e.evaluee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), e.evaluee_id)))` |  |
| `evaluation_ratings` | Evaluator manages ratings | ALL | authenticated | permissive | `EXISTS (SELECT 1 FROM public.evaluations e WHERE e.id = evaluation_id AND e.evaluator_id = auth.uid())` | `EXISTS (SELECT 1 FROM public.evaluations e WHERE e.id = evaluation_id AND e.evaluator_id = auth.uid())` |
| `objectives` | View objectives | SELECT | authenticated | permissive | `owner_id = auth.uid() OR scope IN ('team','company') OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), owner_id)` |  |
| `objectives` | Owner manages objective | ALL | authenticated | permissive | `owner_id = auth.uid() OR has_role(auth.uid(),'admin')` | `owner_id = auth.uid() OR has_role(auth.uid(),'admin')` |
| `key_results` | View KRs | SELECT | authenticated | permissive | `EXISTS (SELECT 1 FROM public.objectives o WHERE o.id = objective_id AND (o.owner_id = auth.uid() OR o.scope IN ('team','company') OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), o.owner_id)))` |  |
| `key_results` | Owner manages KRs | ALL | authenticated | permissive | `EXISTS (SELECT 1 FROM public.objectives o WHERE o.id = objective_id AND (o.owner_id = auth.uid() OR has_role(auth.uid(),'admin')))` | `EXISTS (SELECT 1 FROM public.objectives o WHERE o.id = objective_id AND (o.owner_id = auth.uid() OR has_role(auth.uid(),'admin')))` |
| `key_result_updates` | View KR updates | SELECT | authenticated | permissive | `EXISTS (SELECT 1 FROM public.key_results kr JOIN public.objectives o ON o.id = kr.objective_id WHERE kr.id = key_result_id AND (o.owner_id = auth.uid() OR o.scope IN ('team','company') OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), o.owner_id)))` |  |
| `key_result_updates` | Insert KR updates | INSERT | authenticated | permissive |  | `user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.key_results kr JOIN public.objectives o ON o.id = kr.objective_id WHERE kr.id = key_result_id AND (o.owner_id = auth.uid() OR has_role(auth.uid(),'admin')))` |
| `pdi_plans` | View PDI | SELECT | authenticated | permissive | `employee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), employee_id)` |  |
| `pdi_plans` | Manage own PDI | ALL | authenticated | permissive | `employee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), employee_id)` | `employee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), employee_id)` |
| `pdi_actions` | View PDI actions | SELECT | authenticated | permissive | `EXISTS (SELECT 1 FROM public.pdi_plans p WHERE p.id = plan_id AND (p.employee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), p.employee_id)))` |  |
| `pdi_actions` | Manage PDI actions | ALL | authenticated | permissive | `EXISTS (SELECT 1 FROM public.pdi_plans p WHERE p.id = plan_id AND (p.employee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), p.employee_id)))` | `EXISTS (SELECT 1 FROM public.pdi_plans p WHERE p.id = plan_id AND (p.employee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), p.employee_id)))` |
| `one_on_ones` | View 1:1 | SELECT | authenticated | permissive | `manager_id = auth.uid() OR report_id = auth.uid() OR has_role(auth.uid(),'admin')` |  |
| `one_on_ones` | Manage 1:1 | ALL | authenticated | permissive | `manager_id = auth.uid() OR report_id = auth.uid() OR has_role(auth.uid(),'admin')` | `manager_id = auth.uid() OR report_id = auth.uid() OR has_role(auth.uid(),'admin')` |
| `one_on_one_topics` | View 1:1 topics | SELECT | authenticated | permissive | `EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() OR has_role(auth.uid(),'admin')))` |  |
| `one_on_one_topics` | Manage 1:1 topics | ALL | authenticated | permissive | `EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() OR has_role(auth.uid(),'admin')))` | `EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() OR has_role(auth.uid(),'admin')))` |
| `one_on_one_actions` | View 1:1 actions | SELECT | authenticated | permissive | `EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() OR has_role(auth.uid(),'admin')))` |  |
| `one_on_one_actions` | Manage 1:1 actions | ALL | authenticated | permissive | `EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() OR has_role(auth.uid(),'admin')))` | `EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() OR has_role(auth.uid(),'admin')))` |
| `feedbacks` | View feedbacks | SELECT | authenticated | permissive | `is_public = true OR from_id = auth.uid() OR to_id = auth.uid() OR has_role(auth.uid(),'admin')` |  |
| `feedbacks` | Send feedback | INSERT | authenticated | permissive |  | `from_id = auth.uid()` |
| `feedbacks` | Delete own feedback | DELETE | authenticated | permissive | `from_id = auth.uid() OR has_role(auth.uid(),'admin')` |  |
| `feedback_reactions` | Manage own reactions | ALL | authenticated | permissive | `user_id = auth.uid()` | `user_id = auth.uid()` |
| `climate_surveys` | Admins manage surveys | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `survey_questions` | Admins manage questions | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `survey_responses` | Insert own response | INSERT | authenticated | permissive |  | `EXISTS (SELECT 1 FROM public.climate_surveys s WHERE s.id = survey_id AND s.status = 'active') AND ( (EXISTS (SELECT 1 FROM public.climate_surveys s WHERE s.id = survey_id AND s.is_anonymous = true) AND user_id IS NULL) OR (EXISTS (SELECT 1 FROM public.climate_surveys s WHERE s.id = survey_id AND s. …` |
| `survey_responses` | Admins view responses | SELECT | authenticated | permissive | `has_role(auth.uid(),'admin')` |  |
| `survey_responses` | Users view own non-anon responses | SELECT | authenticated | permissive | `user_id = auth.uid()` |  |
| `trainings` | View trainings | SELECT | authenticated | permissive | `true` |  |
| `trainings` | Admins manage trainings | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `training_enrollments` | View own enrollments | SELECT | authenticated | permissive | `user_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), user_id)` |  |
| `training_enrollments` | Manage own enrollments | ALL | authenticated | permissive | `user_id = auth.uid() OR has_role(auth.uid(),'admin')` | `user_id = auth.uid() OR has_role(auth.uid(),'admin')` |
| `notifications` | View own notifications | SELECT | authenticated | permissive | `user_id = auth.uid()` |  |
| `notifications` | Update own notifications | UPDATE | authenticated | permissive | `user_id = auth.uid()` | `user_id = auth.uid()` |
| `training_reviews` | View training reviews | SELECT | authenticated | permissive | `user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role) OR is_manager_of(auth.uid(), user_id)` |  |
| `training_reviews` | Insert own review when completed | INSERT | authenticated | permissive |  | `user_id = auth.uid() AND EXISTS ( SELECT 1 FROM public.training_enrollments e WHERE e.training_id = training_reviews.training_id AND e.user_id = auth.uid() AND e.status = 'completed' )` |
| `training_reviews` | Update own review | UPDATE | authenticated | permissive | `user_id = auth.uid()` | `user_id = auth.uid()` |
| `training_reviews` | Delete own review | DELETE | authenticated | permissive | `user_id = auth.uid()` |  |
| `user_roles` | View roles | SELECT | authenticated | permissive | `user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) OR public.is_manager_of(auth.uid(), user_id)` |  |
| `climate_surveys` | View surveys | SELECT | authenticated | permissive | `status IN ('active'::survey_status, 'closed'::survey_status) OR public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `survey_questions` | View questions | SELECT | authenticated | permissive | `EXISTS ( SELECT 1 FROM public.climate_surveys s WHERE s.id = survey_questions.survey_id AND (s.status IN ('active'::survey_status, 'closed'::survey_status) OR public.has_role(auth.uid(), 'admin'::app_role)) )` |  |
| `realtime.messages` | Authenticated can broadcast own channels | INSERT | authenticated | permissive |  | `(extension = 'broadcast' AND ( topic = 'notif-rt-' \|\| auth.uid()::text OR topic = 'user-rt-' \|\| auth.uid()::text )) OR public.has_role(auth.uid(), 'admin'::public.app_role)` |
| `profiles` | Admins can view all profiles | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::public.app_role)` |  |
| `feedback_reactions` | View reactions on visible feedbacks | SELECT | authenticated | permissive | `EXISTS ( SELECT 1 FROM public.feedbacks f WHERE f.id = feedback_reactions.feedback_id AND ( f.is_public = true OR f.from_id = auth.uid() OR f.to_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role) ) )` |  |
| `realtime.messages` | Authenticated can receive own channels | SELECT | authenticated | permissive | `( extension IN ('postgres_changes', 'broadcast') AND ( topic = ('notif-rt-' \|\| auth.uid()::text) OR topic = ('user-rt-' \|\| auth.uid()::text) OR topic ~ ('^[a-z][a-z0-9-]{0,40}-rt-' \|\| auth.uid()::text \|\| '$') ) ) OR has_role(auth.uid(), 'admin'::app_role)` |  |
| `profiles` | Users can update own profile (no manager change) | UPDATE | authenticated | permissive | `auth.uid() = id` | `auth.uid() = id AND manager_id IS NOT DISTINCT FROM public.get_my_manager_id()` |
| `profiles` | Users can view related profiles | SELECT | authenticated | permissive | `public.is_profile_related(id)` |  |
| `survey_participants` | Admins manage participants | ALL | authenticated | permissive | `has_role(auth.uid(), 'admin'::app_role)` | `has_role(auth.uid(), 'admin'::app_role)` |
| `survey_participants` | User sees own participation | SELECT | authenticated | permissive | `user_id = auth.uid()` |  |
| `security_audit_log` | Admins view audit log | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `security_audit_log` | No direct insert into audit log | INSERT | authenticated | permissive |  | `false` |
| `notification_rate_limit_hits` | Admins view rate limit hits | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `notification_rate_limit_hits` | No direct insert into rate limit hits | INSERT | authenticated | permissive |  | `false` |
| `cleanup_run_log` | Admins view cleanup run log | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `cleanup_run_log` | No direct insert into cleanup run log | INSERT | authenticated | permissive |  | `false` |
| `cleanup_explain_log` | Admins view cleanup explain log | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `cleanup_explain_log` | No direct insert into cleanup explain log | INSERT | authenticated | permissive |  | `false` |
| `security_alert_settings` | Admins view alert settings | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `security_alert_settings` | Admins update alert settings | UPDATE | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `security_alert_settings` | No direct insert into alert settings | INSERT | authenticated | permissive |  | `false` |
| `security_alert_settings` | No direct delete on alert settings | DELETE | authenticated | permissive | `false` |  |
| `security_alert_last_fired` | Admins view alert cooldowns | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `security_alert_last_fired` | No direct write on alert cooldowns | INSERT | authenticated | permissive |  | `false` |
| `user_pinned_searches` | Users view own pinned | SELECT | authenticated | permissive | `user_id = auth.uid()` |  |
| `user_pinned_searches` | Users insert own pinned | INSERT | authenticated | permissive |  | `user_id = auth.uid()` |
| `user_pinned_searches` | Users update own pinned | UPDATE | authenticated | permissive | `user_id = auth.uid()` | `user_id = auth.uid()` |
| `user_pinned_searches` | Users delete own pinned | DELETE | authenticated | permissive | `user_id = auth.uid()` |  |
| `user_preferences` | Users view own preferences | SELECT | authenticated | permissive | `user_id = auth.uid()` |  |
| `user_preferences` | Users insert own preferences | INSERT | authenticated | permissive |  | `user_id = auth.uid()` |
| `user_preferences` | Users update own preferences | UPDATE | authenticated | permissive | `user_id = auth.uid()` | `user_id = auth.uid()` |
| `user_view_preferences` | Users view own view prefs | SELECT | authenticated | permissive | `user_id = auth.uid()` |  |
| `user_view_preferences` | Users insert own view prefs | INSERT | authenticated | permissive |  | `user_id = auth.uid()` |
| `user_view_preferences` | Users update own view prefs | UPDATE | authenticated | permissive | `user_id = auth.uid()` | `user_id = auth.uid()` |
| `user_view_preferences` | Users delete own view prefs | DELETE | authenticated | permissive | `user_id = auth.uid()` |  |
| `notifications` | Admins and managers view notifications | SELECT | authenticated | permissive | `has_role(auth.uid(), 'admin'::app_role) OR is_manager_of(auth.uid(), user_id)` |  |
| `feature_flags` | Feature flags are viewable by authenticated users | SELECT | public | permissive | `auth.role() = 'authenticated'` |  |
| `feature_flags` | Feature flags are manageable by admins | ALL | public | permissive | `EXISTS ( SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin' )` |  |
| `time_records` | Users can view their own time records | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `payroll_records` | Users can view their own payroll records | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `benefits` | Users can view their own benefits | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `vacation_records` | Users can view their own vacations | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `disciplinary_records` | Users can view their own discipline records | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `variable_compensation` | Users can view their own compensation | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `transportation_vouchers` | Users can view their own vouchers | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `time_records` | Managers can view their team time records | SELECT | public | permissive | `EXISTS (SELECT 1 FROM public.profiles WHERE id = public.time_records.user_id AND manager_id = auth.uid())` |  |
| `user_career_progress` | Users can view their own career progress | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `time_entries` | Users can view their own entries | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `time_entries` | Users can create their own entries | INSERT | public | permissive |  | `auth.uid() = user_id` |
| `time_adjustments` | Users can view and create their own adjustments | ALL | public | permissive | `auth.uid() = user_id` |  |
| `time_entries` | Managers can view their team entries | SELECT | authenticated | permissive | `EXISTS ( SELECT 1 FROM public.profiles p WHERE p.id = time_entries.user_id AND p.manager_id = auth.uid() ) OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gestor')` |  |
| `time_adjustments` | Managers can view and review adjustments | ALL | authenticated | permissive | `EXISTS ( SELECT 1 FROM public.profiles p WHERE p.id = time_adjustments.user_id AND p.manager_id = auth.uid() ) OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gestor')` | `EXISTS ( SELECT 1 FROM public.profiles p WHERE p.id = time_adjustments.user_id AND p.manager_id = auth.uid() ) OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gestor')` |
| `holidays` | Authenticated users can view holidays | SELECT | authenticated | permissive | `true` |  |
| `holidays` | Admins can insert holidays | INSERT | authenticated | permissive |  | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `holidays` | Admins can update holidays | UPDATE | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `holidays` | Admins can delete holidays | DELETE | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `absences` | Users can view own absences or managers see their team | SELECT | authenticated | permissive | `user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) OR public.is_manager_of(auth.uid(), user_id)` |  |
| `absences` | Users can request their own absences | INSERT | authenticated | permissive |  | `user_id = auth.uid() AND status = 'pendente'` |
| `absences` | Owner can cancel or managers/admins can review | UPDATE | authenticated | permissive | `(user_id = auth.uid() AND status IN ('pendente')) OR public.has_role(auth.uid(), 'admin'::app_role) OR public.is_manager_of(auth.uid(), user_id)` | `(user_id = auth.uid() AND status IN ('pendente','cancelada')) OR public.has_role(auth.uid(), 'admin'::app_role) OR public.is_manager_of(auth.uid(), user_id)` |
| `compensation_alert_log` | Admins can view compensation alerts | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `compensation_alert_log` | Service role manages compensation alerts | ALL | service_role | permissive | `true` | `true` |
| `leave_types` | leave_types read for authenticated | SELECT | authenticated | permissive | `true` |  |
| `leave_types` | leave_types write for admin | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `leave_entitlements` | leave_entitlements read own or related | SELECT | authenticated | permissive | `user_id = auth.uid() OR public.has_role(auth.uid(), 'admin') OR public.is_profile_related(user_id)` |  |
| `leave_entitlements` | leave_entitlements write admin | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `leave_request_comments` | leave_comments read | SELECT | authenticated | permissive | `author_id = auth.uid() OR public.has_role(auth.uid(), 'admin') OR EXISTS ( SELECT 1 FROM public.absences a WHERE a.id = absence_id AND (a.user_id = auth.uid() OR public.is_profile_related(a.user_id)) )` |  |
| `leave_request_comments` | leave_comments insert | INSERT | authenticated | permissive |  | `author_id = auth.uid() AND EXISTS ( SELECT 1 FROM public.absences a WHERE a.id = absence_id AND (a.user_id = auth.uid() OR public.is_profile_related(a.user_id) OR public.has_role(auth.uid(), 'admin')) )` |
| `leave_request_comments` | leave_comments update own | UPDATE | authenticated | permissive | `author_id = auth.uid() OR public.has_role(auth.uid(), 'admin')` | `author_id = auth.uid() OR public.has_role(auth.uid(), 'admin')` |
| `leave_request_comments` | leave_comments delete own or admin | DELETE | authenticated | permissive | `author_id = auth.uid() OR public.has_role(auth.uid(), 'admin')` |  |
| `i18n_languages` | i18n_lang read public | SELECT | anon, authenticated | permissive | `true` |  |
| `i18n_languages` | i18n_lang write admin | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `i18n_translations` | i18n_tr read public | SELECT | anon, authenticated | permissive | `true` |  |
| `i18n_translations` | i18n_tr write admin | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `email_templates` | email_tpl admin only | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `email_configurations` | email_cfg admin only | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `locations` | locations_select_auth | SELECT | authenticated | permissive | `true` |  |
| `locations` | locations_admin_write | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `departments` | departments_select_auth | SELECT | authenticated | permissive | `true` |  |
| `departments` | departments_admin_write | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `job_titles` | job_titles_select_auth | SELECT | authenticated | permissive | `true` |  |
| `job_titles` | job_titles_admin_write | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `pay_grades` | pay_grades_admin_all | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `employment_statuses` | employment_statuses_select_auth | SELECT | authenticated | permissive | `true` |  |
| `employment_statuses` | employment_statuses_admin_write | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `skills_catalog` | skills_catalog_read_all | SELECT | authenticated | permissive | `true` |  |
| `skills_catalog` | skills_catalog_admin_write | ALL | authenticated | permissive | `public.has_role(auth.uid(),'admin')` | `public.has_role(auth.uid(),'admin')` |
| `languages_catalog` | languages_catalog_read_all | SELECT | authenticated | permissive | `true` |  |
| `languages_catalog` | languages_catalog_admin_write | ALL | authenticated | permissive | `public.has_role(auth.uid(),'admin')` | `public.has_role(auth.uid(),'admin')` |
| `leave_request_days` | lrd read via absence | SELECT | authenticated | permissive | `EXISTS (SELECT 1 FROM public.absences a WHERE a.id = absence_id AND (a.user_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), a.user_id)))` |  |
| `leave_request_days` | lrd write via absence owner or admin | ALL | authenticated | permissive | `EXISTS (SELECT 1 FROM public.absences a WHERE a.id = absence_id AND ((a.user_id = auth.uid() AND a.status = 'pendente') OR has_role(auth.uid(),'admin')))` | `EXISTS (SELECT 1 FROM public.absences a WHERE a.id = absence_id AND ((a.user_id = auth.uid() AND a.status = 'pendente') OR has_role(auth.uid(),'admin')))` |
| `leave_approvals` | la read stakeholders | SELECT | authenticated | permissive | `approver_id = auth.uid() OR has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.absences a WHERE a.id = absence_id AND (a.user_id = auth.uid() OR is_manager_of(auth.uid(), a.user_id)))` |  |
| `leave_approvals` | la update approver or admin | UPDATE | authenticated | permissive | `approver_id = auth.uid() OR has_role(auth.uid(),'admin')` | `approver_id = auth.uid() OR has_role(auth.uid(),'admin')` |
| `leave_approvals` | la insert admin or system | INSERT | authenticated | permissive |  | `has_role(auth.uid(),'admin')` |
| `work_shifts` | shifts read all | SELECT | authenticated | permissive | `true` |  |
| `work_shifts` | shifts write admin | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `employee_work_shifts` | ews read self manager admin | SELECT | authenticated | permissive | `user_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), user_id)` |  |
| `employee_work_shifts` | ews write admin | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `vacancies` | vacancies read published or staff | SELECT | public | permissive | `status = 'published' OR has_role(auth.uid(),'admin') OR has_role(auth.uid(),'gestor')` |  |
| `vacancies` | vacancies write admin | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `candidates` | candidates read admin or self | SELECT | authenticated | permissive | `has_role(auth.uid(),'admin') OR user_id = auth.uid()` |  |
| `candidates` | candidates insert self or admin | INSERT | authenticated | permissive |  | `user_id = auth.uid() OR has_role(auth.uid(),'admin')` |
| `candidates` | candidates update admin or self | UPDATE | authenticated | permissive | `has_role(auth.uid(),'admin') OR user_id = auth.uid()` | `has_role(auth.uid(),'admin') OR user_id = auth.uid()` |
| `candidates` | candidates delete admin | DELETE | authenticated | permissive | `has_role(auth.uid(),'admin')` |  |
| `candidate_applications` | apps read admin or self | SELECT | authenticated | permissive | `has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.candidates c WHERE c.id = candidate_id AND c.user_id = auth.uid())` |  |
| `candidate_applications` | apps insert self or admin | INSERT | authenticated | permissive |  | `has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.candidates c WHERE c.id = candidate_id AND c.user_id = auth.uid())` |
| `candidate_applications` | apps update admin | UPDATE | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `candidate_applications` | apps delete admin | DELETE | authenticated | permissive | `has_role(auth.uid(),'admin')` |  |
| `interviews` | interviews read stakeholders | SELECT | authenticated | permissive | `has_role(auth.uid(),'admin') OR auth.uid() = ANY(interviewers)` |  |
| `interviews` | interviews write admin | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `interview_feedback` | if read stakeholders | SELECT | authenticated | permissive | `has_role(auth.uid(),'admin') OR interviewer_id = auth.uid() OR EXISTS (SELECT 1 FROM public.interviews i WHERE i.id = interview_id AND auth.uid() = ANY(i.interviewers))` |  |
| `interview_feedback` | if write own or admin | ALL | authenticated | permissive | `interviewer_id = auth.uid() OR has_role(auth.uid(),'admin')` | `interviewer_id = auth.uid() OR has_role(auth.uid(),'admin')` |
| `onboarding_checklists` | ob_ck read auth | SELECT | authenticated | permissive | `true` |  |
| `onboarding_checklists` | ob_ck write admin | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `onboarding_tasks` | ob_tasks read auth | SELECT | authenticated | permissive | `true` |  |
| `onboarding_tasks` | ob_tasks write admin | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `employee_onboarding` | eo read self admin buddy | SELECT | authenticated | permissive | `user_id = auth.uid() OR buddy_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), user_id)` |  |
| `employee_onboarding` | eo write admin | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `employee_onboarding_tasks` | eot read stakeholders | SELECT | authenticated | permissive | `assigned_to = auth.uid() OR has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.employee_onboarding eo WHERE eo.id = employee_onboarding_id AND (eo.user_id = auth.uid() OR eo.buddy_id = auth.uid() OR is_manager_of(auth.uid(), eo.user_id)))` |  |
| `employee_onboarding_tasks` | eot update assignee or admin | UPDATE | authenticated | permissive | `assigned_to = auth.uid() OR has_role(auth.uid(),'admin')` | `assigned_to = auth.uid() OR has_role(auth.uid(),'admin')` |
| `employee_onboarding_tasks` | eot insert admin | INSERT | authenticated | permissive |  | `has_role(auth.uid(),'admin')` |
| `employee_onboarding_tasks` | eot delete admin | DELETE | authenticated | permissive | `has_role(auth.uid(),'admin')` |  |
| `assets` | assets read auth | SELECT | authenticated | permissive | `true` |  |
| `assets` | assets write admin | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `asset_assignments` | aa read self/admin/manager | SELECT | authenticated | permissive | `user_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), user_id)` |  |
| `asset_assignments` | aa write admin | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `organization_documents` | orgdoc read audience | SELECT | authenticated | permissive | `is_active AND (audience = 'all' OR (audience = 'managers' AND (has_role(auth.uid(),'gestor') OR has_role(auth.uid(),'admin'))) OR (audience = 'admins' AND has_role(auth.uid(),'admin')))` |  |
| `organization_documents` | orgdoc write admin | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `document_acknowledgments` | docack read self admin | SELECT | authenticated | permissive | `user_id = auth.uid() OR has_role(auth.uid(),'admin')` |  |
| `document_acknowledgments` | docack insert self | INSERT | authenticated | permissive |  | `user_id = auth.uid()` |
| `storage.objects` | orgdocs read authenticated | SELECT | authenticated | permissive | `bucket_id = 'organization-docs'` |  |
| `storage.objects` | orgdocs write admin | INSERT | authenticated | permissive |  | `bucket_id = 'organization-docs' AND has_role(auth.uid(),'admin')` |
| `storage.objects` | orgdocs update admin | UPDATE | authenticated | permissive | `bucket_id = 'organization-docs' AND has_role(auth.uid(),'admin')` | `bucket_id = 'organization-docs' AND has_role(auth.uid(),'admin')` |
| `storage.objects` | orgdocs delete admin | DELETE | authenticated | permissive | `bucket_id = 'organization-docs' AND has_role(auth.uid(),'admin')` |  |
| `storage.objects` | resumes read own or admin | SELECT | authenticated | permissive | `bucket_id = 'candidate-resumes' AND (has_role(auth.uid(),'admin') OR (storage.foldername(name))[1] = auth.uid()::text)` |  |
| `storage.objects` | resumes write own | INSERT | authenticated | permissive |  | `bucket_id = 'candidate-resumes' AND (storage.foldername(name))[1] = auth.uid()::text` |
| `storage.objects` | resumes update own | UPDATE | authenticated | permissive | `bucket_id = 'candidate-resumes' AND (storage.foldername(name))[1] = auth.uid()::text` | `bucket_id = 'candidate-resumes' AND (storage.foldername(name))[1] = auth.uid()::text` |
| `storage.objects` | resumes delete own or admin | DELETE | authenticated | permissive | `bucket_id = 'candidate-resumes' AND (has_role(auth.uid(),'admin') OR (storage.foldername(name))[1] = auth.uid()::text)` |  |
| `workflow_definitions` | wf_def read auth | SELECT | authenticated | permissive | `true` |  |
| `workflow_definitions` | wf_def write admin | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `workflow_states` | wf_st read auth | SELECT | authenticated | permissive | `true` |  |
| `workflow_states` | wf_st write admin | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `workflow_transitions` | wf_tr read auth | SELECT | authenticated | permissive | `true` |  |
| `workflow_transitions` | wf_tr write admin | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `workflow_instances` | wf_inst read initiator/admin | SELECT | authenticated | permissive | `initiator_id = auth.uid() OR has_role(auth.uid(),'admin')` |  |
| `workflow_instances` | wf_inst write admin | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `workflow_history` | wf_hist read via instance | SELECT | authenticated | permissive | `EXISTS (SELECT 1 FROM public.workflow_instances i WHERE i.id = instance_id AND (i.initiator_id = auth.uid() OR has_role(auth.uid(),'admin')))` |  |
| `workflow_history` | wf_hist insert admin | INSERT | authenticated | permissive |  | `has_role(auth.uid(),'admin')` |
| `report_definitions` | rep_def read allowed role | SELECT | authenticated | permissive | `is_active AND ( 'admin' = ANY(allowed_roles) AND has_role(auth.uid(),'admin') OR 'gestor' = ANY(allowed_roles) AND has_role(auth.uid(),'gestor') OR 'colaborador' = ANY(allowed_roles) AND has_role(auth.uid(),'colaborador') OR has_role(auth.uid(),'admin') )` |  |
| `report_definitions` | rep_def write admin | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `report_executions` | rep_exec read self/admin | SELECT | authenticated | permissive | `executed_by = auth.uid() OR has_role(auth.uid(),'admin')` |  |
| `report_executions` | rep_exec insert self | INSERT | authenticated | permissive |  | `executed_by = auth.uid()` |
| `api_tokens` | api_tokens admin only | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `webhook_subscriptions` | wh_sub admin only | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `webhook_deliveries` | wh_del admin only | ALL | authenticated | permissive | `has_role(auth.uid(),'admin')` | `has_role(auth.uid(),'admin')` |
| `api_audit_log` | api_audit admin read | SELECT | authenticated | permissive | `has_role(auth.uid(),'admin')` |  |
| `api_audit_log` | api_audit insert svc | INSERT | authenticated | permissive |  | `has_role(auth.uid(),'admin')` |
| `career_paths` | Authenticated can view career paths | SELECT | authenticated | permissive | `true` |  |
| `career_steps` | Authenticated can view career steps | SELECT | authenticated | permissive | `true` |  |
| `time_configurations` | Authenticated can view time configurations | SELECT | authenticated | permissive | `true` |  |
| `time_configurations` | Admins can manage time configurations | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `notification_rate_limits` | Users can insert own rate limits | INSERT | authenticated | permissive |  | `auth.uid() = user_id` |
| `notification_rate_limits` | Service role can manage rate limits | ALL | service_role | permissive | `true` | `true` |
| `cycle_competencies` | View cycle competencies | SELECT | authenticated | permissive | `true` |  |
| `cycle_competencies` | Admins manage cycle competencies | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `nine_box_configs` | nine_box_configs_select_auth | SELECT | authenticated | permissive | `true` |  |
| `nine_box_configs` | nine_box_configs_admin_write | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `nine_box_placements` | nine_box_placements_admin_all | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `nine_box_placements` | nine_box_placements_manager_select | SELECT | authenticated | permissive | `public.is_manager_of(auth.uid(), user_id) OR user_id = auth.uid()` |  |
| `nine_box_placements` | nine_box_placements_manager_insert | INSERT | authenticated | permissive |  | `public.is_manager_of(auth.uid(), user_id) AND placed_by = auth.uid()` |
| `nine_box_placements` | nine_box_placements_manager_update | UPDATE | authenticated | permissive | `public.is_manager_of(auth.uid(), user_id)` | `public.is_manager_of(auth.uid(), user_id)` |
| `calibration_sessions` | calib_sessions_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role) OR facilitator_id = auth.uid() OR public.is_calibration_participant(id, auth.uid())` |  |
| `calibration_sessions` | calib_sessions_insert | INSERT | authenticated | permissive |  | `public.has_role(auth.uid(), 'admin'::app_role) OR (public.has_role(auth.uid(), 'gestor'::app_role) AND facilitator_id = auth.uid())` |
| `calibration_sessions` | calib_sessions_update | UPDATE | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role) OR facilitator_id = auth.uid()` | `public.has_role(auth.uid(), 'admin'::app_role) OR facilitator_id = auth.uid()` |
| `calibration_sessions` | calib_sessions_delete | DELETE | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role) OR facilitator_id = auth.uid()` |  |
| `calibration_participants` | calib_participants_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role) OR user_id = auth.uid() OR public.is_calibration_participant(session_id, auth.uid())` |  |
| `calibration_participants` | calib_participants_write | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role) OR EXISTS (SELECT 1 FROM public.calibration_sessions s WHERE s.id = session_id AND s.facilitator_id = auth.uid())` | `public.has_role(auth.uid(), 'admin'::app_role) OR EXISTS (SELECT 1 FROM public.calibration_sessions s WHERE s.id = session_id AND s.facilitator_id = auth.uid())` |
| `calibration_items` | calib_items_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role) OR public.is_calibration_participant(session_id, auth.uid()) OR (evaluee_id = auth.uid() AND public.is_calibration_session_closed(session_id))` |  |
| `calibration_items` | calib_items_write | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role) OR public.is_calibration_participant(session_id, auth.uid())` | `public.has_role(auth.uid(), 'admin'::app_role) OR public.is_calibration_participant(session_id, auth.uid())` |
| `succession_plans` | succ_plans_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'gestor'::app_role) OR incumbent_id = auth.uid() OR EXISTS ( SELECT 1 FROM public.succession_candidates c WHERE c.plan_id = succession_plans.id AND c.user_id = auth.uid() )` |  |
| `succession_plans` | succ_plans_write | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `succession_candidates` | succ_candidates_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'gestor'::app_role) OR user_id = auth.uid()` |  |
| `succession_candidates` | succ_candidates_write | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `talent_pools` | talent_pools_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'gestor'::app_role) OR EXISTS ( SELECT 1 FROM public.talent_pool_members m WHERE m.pool_id = talent_pools.id AND m.user_id = auth.uid() )` |  |
| `talent_pools` | talent_pools_write | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `talent_pool_members` | talent_members_select | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'gestor'::app_role) OR user_id = auth.uid()` |  |
| `talent_pool_members` | talent_members_write | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `company_values` | company_values_select | SELECT | authenticated | permissive | `is_active OR public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `company_values` | company_values_write | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `recognitions` | recognitions_select | SELECT | authenticated | permissive | `visibility = 'public' OR sender_id = auth.uid() OR receiver_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `recognitions` | recognitions_insert | INSERT | authenticated | permissive |  | `sender_id = auth.uid()` |
| `recognitions` | recognitions_update_own | UPDATE | authenticated | permissive | `sender_id = auth.uid()` | `sender_id = auth.uid()` |
| `recognitions` | recognitions_delete_own | DELETE | authenticated | permissive | `sender_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `recognition_reactions` | recognition_reactions_select | SELECT | authenticated | permissive | `EXISTS ( SELECT 1 FROM public.recognitions r WHERE r.id = recognition_reactions.recognition_id AND ( r.visibility = 'public' OR r.sender_id = auth.uid() OR r.receiver_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) ) )` |  |
| `recognition_reactions` | recognition_reactions_insert | INSERT | authenticated | permissive |  | `user_id = auth.uid() AND EXISTS ( SELECT 1 FROM public.recognitions r WHERE r.id = recognition_reactions.recognition_id AND ( r.visibility = 'public' OR r.sender_id = auth.uid() OR r.receiver_id = auth.uid() ) )` |
| `recognition_reactions` | recognition_reactions_delete_own | DELETE | authenticated | permissive | `user_id = auth.uid()` |  |
| `learning_paths` | View published paths | SELECT | authenticated | permissive | `is_published OR public.has_role(auth.uid(), 'admin'::app_role)` |  |
| `learning_paths` | Admins manage paths | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `learning_path_items` | View path items | SELECT | authenticated | permissive | `EXISTS (SELECT 1 FROM public.learning_paths p WHERE p.id = path_id AND (p.is_published OR public.has_role(auth.uid(), 'admin'::app_role)))` |  |
| `learning_path_items` | Admins manage path items | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `learning_path_enrollments` | View own path enrollments | SELECT | authenticated | permissive | `user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) OR public.is_manager_of(auth.uid(), user_id)` |  |
| `learning_path_enrollments` | Manage own path enrollments | ALL | authenticated | permissive | `user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role)` | `user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role)` |
| `learning_points_log` | View points | SELECT | authenticated | permissive | `true` |  |
| `learning_points_log` | Admins manage points | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `learning_badges` | View badges | SELECT | authenticated | permissive | `true` |  |
| `learning_badges` | Admins manage badges | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::app_role)` | `public.has_role(auth.uid(), 'admin'::app_role)` |
| `engagement_pillars` | engagement_pillars_select_authenticated | SELECT | authenticated | permissive | `true` |  |
| `engagement_pillars` | engagement_pillars_admin_write | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `engagement_factors` | engagement_factors_select_authenticated | SELECT | authenticated | permissive | `true` |  |
| `engagement_factors` | engagement_factors_admin_write | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `action_plans` | Admins manage action plans | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `action_plans` | Owners and creators view action plans | SELECT | authenticated | permissive | `owner_id = auth.uid() OR created_by = auth.uid()` |  |
| `action_plans` | Owners and creators update action plans | UPDATE | authenticated | permissive | `owner_id = auth.uid() OR created_by = auth.uid()` | `owner_id = auth.uid() OR created_by = auth.uid()` |
| `action_plans` | Managers view team action plans | SELECT | authenticated | permissive | `owner_id IS NOT NULL AND public.is_manager_of(auth.uid(), owner_id)` |  |
| `action_plan_tasks` | View action plan tasks | SELECT | authenticated | permissive | `assignee_id = auth.uid() OR EXISTS ( SELECT 1 FROM public.action_plans p WHERE p.id = plan_id AND (p.owner_id = auth.uid() OR p.created_by = auth.uid() OR public.has_role(auth.uid(), 'admin') OR (p.owner_id IS NOT NULL AND public.is_manager_of(auth.uid(), p.owner_id))) )` |  |
| `action_plan_tasks` | Manage action plan tasks | ALL | authenticated | permissive | `EXISTS ( SELECT 1 FROM public.action_plans p WHERE p.id = plan_id AND (p.owner_id = auth.uid() OR p.created_by = auth.uid() OR public.has_role(auth.uid(), 'admin')) )` | `EXISTS ( SELECT 1 FROM public.action_plans p WHERE p.id = plan_id AND (p.owner_id = auth.uid() OR p.created_by = auth.uid() OR public.has_role(auth.uid(), 'admin')) )` |
| `ai_insights` | Rh le insights | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'gestor'::public.app_role)` |  |
| `storage.objects` | Avatares sao publicos para leitura | SELECT | authenticated | permissive | `bucket_id = 'avatars'` |  |
| `storage.objects` | Usuario envia o proprio avatar | INSERT | authenticated | permissive |  | `bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text` |
| `storage.objects` | Usuario atualiza o proprio avatar | UPDATE | authenticated | permissive | `bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text` | `bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text` |
| `storage.objects` | Usuario ou admin exclui avatar | DELETE | authenticated | permissive | `bucket_id = 'avatars' AND ( (storage.foldername(name))[1] = auth.uid()::text OR public.has_role(auth.uid(), 'admin') )` |  |
| `organization_settings` | org_settings read authenticated | SELECT | authenticated | permissive | `true` |  |
| `organization_settings` | org_settings write admin | INSERT | authenticated | permissive |  | `public.has_role(auth.uid(), 'admin')` |
| `organization_settings` | org_settings update admin | UPDATE | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `organization_settings` | org_settings delete admin | DELETE | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `opinion_channel_messages` | Rh le mensagens do canal | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.opinion_channel_authors a WHERE a.message_id = id AND a.author_id = auth.uid())` |  |
| `opinion_channel_messages` | Autor cria mensagem | INSERT | authenticated | permissive |  | `true` |
| `opinion_channel_messages` | Rh modera mensagens | UPDATE | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `opinion_channel_messages` | Rh remove mensagens | DELETE | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `opinion_channel_replies` | Le respostas visiveis | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin') OR EXISTS ( SELECT 1 FROM public.opinion_channel_authors a WHERE a.message_id = opinion_channel_replies.message_id AND a.author_id = auth.uid() )` |  |
| `opinion_channel_replies` | Rh responde | INSERT | authenticated | permissive |  | `public.has_role(auth.uid(), 'admin')` |
| `opinion_channel_replies` | Rh edita resposta | UPDATE | authenticated | permissive | `author_id = auth.uid() OR public.has_role(auth.uid(), 'admin')` | `author_id = auth.uid() OR public.has_role(auth.uid(), 'admin')` |
| `opinion_channel_replies` | Rh remove resposta | DELETE | authenticated | permissive | `author_id = auth.uid() OR public.has_role(auth.uid(), 'admin')` |  |
| `opinion_channel_authors` | Autor ve o proprio vinculo | SELECT | authenticated | permissive | `author_id = auth.uid()` |  |
| `opinion_channel_authors` | Autor registra o proprio vinculo | INSERT | authenticated | permissive |  | `author_id = auth.uid()` |
| `opinion_channel_authors` | Autor remove o proprio vinculo | DELETE | authenticated | permissive | `author_id = auth.uid()` |  |
| `storage.objects` | atestados_insert_own | INSERT | authenticated | permissive |  | `bucket_id = 'atestados' AND (storage.foldername(name))[1] = auth.uid()::text` |
| `storage.objects` | atestados_select_own_or_reviewer | SELECT | authenticated | permissive | `bucket_id = 'atestados' AND ( (storage.foldername(name))[1] = auth.uid()::text OR public.is_medical_certificate_reviewer(auth.uid()) OR EXISTS ( SELECT 1 FROM public.profiles p WHERE p.id = (storage.foldername(name))[1]::uuid AND p.manager_id = auth.uid() ) )` |  |
| `medical_certificates` | medical_certificates_select | SELECT | authenticated | permissive | `user_id = auth.uid() OR public.is_medical_certificate_reviewer(auth.uid()) OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = medical_certificates.user_id AND p.manager_id = auth.uid())` |  |
| `storage.objects` | atestados_update_own | UPDATE | authenticated | permissive | `bucket_id = 'atestados' AND (storage.foldername(name))[1] = auth.uid()::text AND NOT EXISTS ( SELECT 1 FROM public.medical_certificates mc WHERE mc.anexo_path = objects.name AND mc.status <> 'cancelado' )` | `bucket_id = 'atestados' AND (storage.foldername(name))[1] = auth.uid()::text` |
| `storage.objects` | atestados_delete_own_or_admin | DELETE | authenticated | permissive | `bucket_id = 'atestados' AND ( public.is_medical_certificate_reviewer(auth.uid()) OR ( (storage.foldername(name))[1] = auth.uid()::text AND NOT EXISTS ( SELECT 1 FROM public.medical_certificates mc WHERE mc.anexo_path = objects.name AND mc.status <> 'cancelado' ) ) )` |  |

## C. Restrições de dados (obrigatório / único / default / CHECK / FK / calculada)

| Tabela | Coluna | Regra |
|---|---|---|
| `profiles` | `id` | PK; FK → users.id ON DELETE CASCADE |
| `profiles` | `full_name` | obrigatório |
| `profiles` | `email` | obrigatório |
| `profiles` | `manager_id` | FK → profiles.id ON DELETE SET NULL |
| `profiles` | `created_at` | default now() |
| `profiles` | `updated_at` | default now() |
| `profiles` | `location_id` | FK → locations.id ON DELETE SET NULL |
| `user_roles` | `id` | PK; default gen_random_uuid() |
| `user_roles` | `user_id` | obrigatório; FK → users.id ON DELETE CASCADE |
| `user_roles` | `role` | obrigatório |
| `user_roles` | `created_at` | default now() |
| `user_roles` | `(tabela)` | UNIQUE (user_id, role) |
| `evaluation_cycles` | `id` | PK; default gen_random_uuid() |
| `evaluation_cycles` | `name` | obrigatório |
| `evaluation_cycles` | `start_date` | obrigatório |
| `evaluation_cycles` | `end_date` | obrigatório |
| `evaluation_cycles` | `status` | default 'draft' |
| `evaluation_cycles` | `created_by` | FK → profiles.id |
| `evaluation_cycles` | `created_at` | default now() |
| `evaluation_cycles` | `updated_at` | default now() |
| `evaluation_cycles` | `cycle_kind` | default '360' |
| `evaluation_cycles` | `anonymous_peer` | obrigatório |
| `evaluation_cycles` | `anonymous_subordinate` | obrigatório |
| `evaluation_cycles` | `max_peers` | obrigatório |
| `evaluation_cycles` | `scale_max` | obrigatório |
| `evaluation_cycles` | `scale_min` | obrigatório |
| `evaluation_cycles` | `weight_manager` | obrigatório |
| `evaluation_cycles` | `weight_peer` | obrigatório |
| `evaluation_cycles` | `weight_self` | obrigatório |
| `evaluation_cycles` | `weight_subordinate` | obrigatório |
| `competencies` | `id` | PK; default gen_random_uuid() |
| `competencies` | `name` | obrigatório |
| `competencies` | `created_at` | default now() |
| `competencies` | `is_active` | default true |
| `competencies` | `position` | obrigatório |
| `evaluations` | `id` | PK; default gen_random_uuid() |
| `evaluations` | `cycle_id` | obrigatório; FK → evaluation_cycles.id ON DELETE CASCADE |
| `evaluations` | `evaluator_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `evaluations` | `evaluee_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `evaluations` | `type` | obrigatório |
| `evaluations` | `status` | default 'pending' |
| `evaluations` | `created_at` | default now() |
| `evaluations` | `updated_at` | default now() |
| `evaluations` | `version` | default 1 |
| `evaluations` | `is_anonymous` | default false |
| `evaluations` | `(tabela)` | UNIQUE(cycle_id, evaluator_id, evaluee_id, type) |
| `evaluation_ratings` | `id` | PK; default gen_random_uuid() |
| `evaluation_ratings` | `evaluation_id` | obrigatório; FK → evaluations.id ON DELETE CASCADE |
| `evaluation_ratings` | `competency_id` | obrigatório; FK → competencies.id ON DELETE CASCADE |
| `evaluation_ratings` | `rating` | obrigatório; CHECK rating BETWEEN 1 AND 5 |
| `evaluation_ratings` | `created_at` | default now() |
| `evaluation_ratings` | `(tabela)` | UNIQUE(evaluation_id, competency_id) |
| `objectives` | `id` | PK; default gen_random_uuid() |
| `objectives` | `title` | obrigatório |
| `objectives` | `owner_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `objectives` | `scope` | default 'individual' |
| `objectives` | `period` | obrigatório |
| `objectives` | `status` | default 'not_started' |
| `objectives` | `progress` | default 0 |
| `objectives` | `created_at` | default now() |
| `objectives` | `updated_at` | default now() |
| `objectives` | `version` | default 1 |
| `key_results` | `id` | PK; default gen_random_uuid() |
| `key_results` | `objective_id` | obrigatório; FK → objectives.id ON DELETE CASCADE |
| `key_results` | `title` | obrigatório |
| `key_results` | `start_value` | default 0 |
| `key_results` | `current_value` | default 0 |
| `key_results` | `target_value` | obrigatório |
| `key_results` | `progress` | default 0 |
| `key_results` | `created_at` | default now() |
| `key_results` | `updated_at` | default now() |
| `key_results` | `version` | default 1 |
| `key_result_updates` | `id` | PK; default gen_random_uuid() |
| `key_result_updates` | `key_result_id` | obrigatório; FK → key_results.id ON DELETE CASCADE |
| `key_result_updates` | `user_id` | obrigatório; FK → profiles.id |
| `key_result_updates` | `previous_value` | obrigatório |
| `key_result_updates` | `new_value` | obrigatório |
| `key_result_updates` | `created_at` | default now() |
| `pdi_plans` | `id` | PK; default gen_random_uuid() |
| `pdi_plans` | `employee_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `pdi_plans` | `title` | obrigatório |
| `pdi_plans` | `start_date` | obrigatório |
| `pdi_plans` | `end_date` | obrigatório |
| `pdi_plans` | `status` | default 'draft' |
| `pdi_plans` | `progress` | default 0 |
| `pdi_plans` | `created_at` | default now() |
| `pdi_plans` | `updated_at` | default now() |
| `pdi_plans` | `version` | default 1 |
| `pdi_actions` | `id` | PK; default gen_random_uuid() |
| `pdi_actions` | `plan_id` | obrigatório; FK → pdi_plans.id ON DELETE CASCADE |
| `pdi_actions` | `title` | obrigatório |
| `pdi_actions` | `completed` | default false |
| `pdi_actions` | `created_at` | default now() |
| `pdi_actions` | `version` | default 1 |
| `pdi_actions` | `action_type` | default 'other' |
| `pdi_actions` | `(tabela)` | constraint pdi_actions_action_type_check CHECK (action_type IN ('training', 'meeting', 'book', 'project', 'other', 'mentoring', 'feedback')), ADD CONSTRAINT pdi_actions_priority_check CHECK (priority IN ('low', 'medium', 'high')) |
| `one_on_ones` | `id` | PK; default gen_random_uuid() |
| `one_on_ones` | `manager_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `one_on_ones` | `report_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `one_on_ones` | `scheduled_at` | obrigatório |
| `one_on_ones` | `duration_minutes` | default 30 |
| `one_on_ones` | `status` | default 'scheduled' |
| `one_on_ones` | `created_at` | default now() |
| `one_on_ones` | `updated_at` | default now() |
| `one_on_one_topics` | `id` | PK; default gen_random_uuid() |
| `one_on_one_topics` | `meeting_id` | obrigatório; FK → one_on_ones.id ON DELETE CASCADE |
| `one_on_one_topics` | `title` | obrigatório |
| `one_on_one_topics` | `created_by` | obrigatório; FK → profiles.id |
| `one_on_one_topics` | `discussed` | default false |
| `one_on_one_topics` | `created_at` | default now() |
| `one_on_one_actions` | `id` | PK; default gen_random_uuid() |
| `one_on_one_actions` | `meeting_id` | obrigatório; FK → one_on_ones.id ON DELETE CASCADE |
| `one_on_one_actions` | `title` | obrigatório |
| `one_on_one_actions` | `assignee_id` | FK → profiles.id |
| `one_on_one_actions` | `completed` | default false |
| `one_on_one_actions` | `created_at` | default now() |
| `feedbacks` | `id` | PK; default gen_random_uuid() |
| `feedbacks` | `from_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `feedbacks` | `to_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `feedbacks` | `type` | obrigatório |
| `feedbacks` | `message` | obrigatório |
| `feedbacks` | `is_public` | default true |
| `feedbacks` | `created_at` | default now() |
| `feedback_reactions` | `id` | PK; default gen_random_uuid() |
| `feedback_reactions` | `feedback_id` | obrigatório; FK → feedbacks.id ON DELETE CASCADE |
| `feedback_reactions` | `user_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `feedback_reactions` | `emoji` | obrigatório |
| `feedback_reactions` | `created_at` | default now() |
| `feedback_reactions` | `(tabela)` | UNIQUE(feedback_id, user_id, emoji) |
| `climate_surveys` | `id` | PK; default gen_random_uuid() |
| `climate_surveys` | `name` | obrigatório |
| `climate_surveys` | `start_date` | obrigatório |
| `climate_surveys` | `end_date` | obrigatório |
| `climate_surveys` | `status` | default 'draft' |
| `climate_surveys` | `is_anonymous` | default true |
| `climate_surveys` | `created_by` | FK → profiles.id |
| `climate_surveys` | `created_at` | default now() |
| `climate_surveys` | `updated_at` | default now() |
| `climate_surveys` | `survey_kind` | default 'full' |
| `climate_surveys` | `parent_survey_id` | FK → climate_surveys.id ON DELETE SET NULL |
| `climate_surveys` | `auto_recur` | obrigatório |
| `climate_surveys` | `occurrence_number` | obrigatório |
| `climate_surveys` | `recurrence` | obrigatório |
| `climate_surveys` | `sample_percent` | obrigatório |
| `climate_surveys` | `(tabela)` | constraint climate_surveys_survey_kind_check CHECK (survey_kind IN ('full','pulse')) |
| `climate_surveys` | `(tabela)` | constraint climate_surveys_recurrence_check CHECK (recurrence IN ('none','weekly','biweekly','monthly')) |
| `survey_questions` | `id` | PK; default gen_random_uuid() |
| `survey_questions` | `survey_id` | obrigatório; FK → climate_surveys.id ON DELETE CASCADE |
| `survey_questions` | `text` | obrigatório |
| `survey_questions` | `type` | obrigatório |
| `survey_questions` | `position` | default 0 |
| `survey_questions` | `created_at` | default now() |
| `survey_questions` | `factor_id` | FK → engagement_factors.id ON DELETE SET NULL |
| `survey_responses` | `id` | PK; default gen_random_uuid() |
| `survey_responses` | `survey_id` | obrigatório; FK → climate_surveys.id ON DELETE CASCADE |
| `survey_responses` | `question_id` | obrigatório; FK → survey_questions.id ON DELETE CASCADE |
| `survey_responses` | `user_id` | FK → profiles.id ON DELETE SET NULL |
| `survey_responses` | `created_at` | default now() |
| `trainings` | `id` | PK; default gen_random_uuid() |
| `trainings` | `title` | obrigatório |
| `trainings` | `type` | default 'course' |
| `trainings` | `created_at` | default now() |
| `trainings` | `updated_at` | default now() |
| `trainings` | `notify_before_days` | default 7 |
| `trainings` | `created_by` | FK → users.id |
| `training_enrollments` | `id` | PK; default gen_random_uuid() |
| `training_enrollments` | `training_id` | obrigatório; FK → trainings.id ON DELETE CASCADE |
| `training_enrollments` | `user_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `training_enrollments` | `status` | default 'not_started' |
| `training_enrollments` | `progress` | default 0 |
| `training_enrollments` | `enrolled_at` | default now() |
| `training_enrollments` | `(tabela)` | UNIQUE(training_id, user_id) |
| `notifications` | `id` | PK; default gen_random_uuid() |
| `notifications` | `user_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `notifications` | `type` | obrigatório |
| `notifications` | `title` | obrigatório |
| `notifications` | `read` | default false |
| `notifications` | `created_at` | default now() |
| `training_reviews` | `id` | PK; default gen_random_uuid() |
| `training_reviews` | `training_id` | obrigatório; FK → trainings.id ON DELETE CASCADE |
| `training_reviews` | `user_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `training_reviews` | `rating` | obrigatório; CHECK rating BETWEEN 1 AND 5 |
| `training_reviews` | `created_at` | default now() |
| `training_reviews` | `updated_at` | default now() |
| `training_reviews` | `(tabela)` | UNIQUE (user_id, training_id) |
| `survey_participants` | `id` | PK; default gen_random_uuid() |
| `survey_participants` | `survey_id` | obrigatório; FK → climate_surveys.id ON DELETE CASCADE |
| `survey_participants` | `user_id` | obrigatório |
| `survey_participants` | `created_at` | default now() |
| `survey_participants` | `(tabela)` | UNIQUE (survey_id, user_id) |
| `notification_rate_limits` | `user_id` | obrigatório |
| `notification_rate_limits` | `window_start` | obrigatório |
| `notification_rate_limits` | `count` | default 0 |
| `notification_rate_limits` | `(tabela)` | PRIMARY KEY (user_id, window_start) |
| `security_audit_log` | `id` | PK; default gen_random_uuid() |
| `security_audit_log` | `action` | obrigatório |
| `security_audit_log` | `created_at` | default now() |
| `notification_rate_limit_hits` | `id` | PK; default gen_random_uuid() |
| `notification_rate_limit_hits` | `user_id` | obrigatório |
| `notification_rate_limit_hits` | `type` | obrigatório |
| `notification_rate_limit_hits` | `title` | obrigatório |
| `notification_rate_limit_hits` | `window_start` | obrigatório |
| `notification_rate_limit_hits` | `hit_count` | obrigatório |
| `notification_rate_limit_hits` | `created_at` | default now() |
| `cleanup_run_log` | `id` | PK; default gen_random_uuid() |
| `cleanup_run_log` | `created_at` | default now() |
| `cleanup_run_log` | `table_name` | obrigatório |
| `cleanup_run_log` | `deleted_rows` | default 0 |
| `cleanup_run_log` | `batches_run` | default 0 |
| `cleanup_run_log` | `duration_ms` | default 0 |
| `cleanup_explain_log` | `id` | PK; default gen_random_uuid() |
| `cleanup_explain_log` | `created_at` | default now() |
| `cleanup_explain_log` | `target_table` | obrigatório |
| `cleanup_explain_log` | `cutoff_used` | obrigatório |
| `cleanup_explain_log` | `plan_json` | obrigatório |
| `cleanup_explain_log` | `plan_text` | obrigatório |
| `cleanup_explain_log` | `index_scan_used` | default false |
| `security_alert_settings` | `alert_type` | PK |
| `security_alert_settings` | `threshold` | obrigatório; CHECK threshold >= 2 AND threshold <= 100 |
| `security_alert_settings` | `window_minutes` | obrigatório; CHECK window_minutes >= 1 AND window_minutes <= 1440 |
| `security_alert_settings` | `cooldown_minutes` | default 30; CHECK cooldown_minutes >= 0 AND cooldown_minutes <= 1440 |
| `security_alert_settings` | `updated_at` | default now() |
| `security_alert_last_fired` | `alert_type` | obrigatório |
| `security_alert_last_fired` | `actor_id` | obrigatório |
| `security_alert_last_fired` | `fired_at` | default now() |
| `security_alert_last_fired` | `(tabela)` | PRIMARY KEY (alert_type, actor_id) |
| `user_pinned_searches` | `id` | PK; default gen_random_uuid() |
| `user_pinned_searches` | `user_id` | obrigatório; FK → users.id ON DELETE CASCADE |
| `user_pinned_searches` | `kind` | obrigatório; CHECK kind IN ('profile','objective','feedback','training','command') |
| `user_pinned_searches` | `item_id` | obrigatório |
| `user_pinned_searches` | `label` | obrigatório |
| `user_pinned_searches` | `path` | obrigatório |
| `user_pinned_searches` | `position` | obrigatório; CHECK position >= 0 AND position < 10 |
| `user_pinned_searches` | `pinned_at` | default now() |
| `user_pinned_searches` | `updated_at` | default now() |
| `user_pinned_searches` | `(tabela)` | UNIQUE (user_id, kind, item_id) |
| `user_preferences` | `user_id` | PK; FK → users.id ON DELETE CASCADE |
| `user_preferences` | `pinned_limit` | default 10; CHECK pinned_limit BETWEEN 5 AND 50 |
| `user_preferences` | `updated_at` | default now() |
| `user_view_preferences` | `user_id` | obrigatório; FK → users.id ON DELETE CASCADE |
| `user_view_preferences` | `view_key` | obrigatório |
| `user_view_preferences` | `data` | default '{}'::jsonb |
| `user_view_preferences` | `updated_at` | default now() |
| `user_view_preferences` | `(tabela)` | PRIMARY KEY (user_id, view_key) |
| `feature_flags` | `id` | PK; default gen_random_uuid() |
| `feature_flags` | `key` | obrigatório; único |
| `feature_flags` | `enabled` | default false |
| `feature_flags` | `rollout_percentage` | default 100; CHECK rollout_percentage >= 0 AND rollout_percentage <= 100 |
| `feature_flags` | `created_at` | default now() |
| `feature_flags` | `updated_at` | default now() |
| `time_records` | `id` | PK; default gen_random_uuid() |
| `time_records` | `user_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `time_records` | `date` | obrigatório |
| `time_records` | `total_hours` | default 0 |
| `time_records` | `overtime_hours` | default 0 |
| `time_records` | `balance_hours` | default 0 |
| `time_records` | `status` | default 'regular' |
| `time_records` | `created_at` | default now() |
| `time_records` | `(tabela)` | check_in TIMESTAMP WITH TIME ZONE |
| `time_records` | `(tabela)` | check_out TIMESTAMP WITH TIME ZONE |
| `payroll_records` | `id` | PK; default gen_random_uuid() |
| `payroll_records` | `user_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `payroll_records` | `reference_month` | obrigatório |
| `payroll_records` | `type` | obrigatório |
| `payroll_records` | `file_url` | obrigatório |
| `payroll_records` | `gross_salary` | obrigatório |
| `payroll_records` | `net_salary` | obrigatório |
| `payroll_records` | `status` | default 'available' |
| `payroll_records` | `created_at` | default now() |
| `benefits` | `id` | PK; default gen_random_uuid() |
| `benefits` | `user_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `benefits` | `name` | obrigatório |
| `benefits` | `monthly_cost_employee` | default 0 |
| `benefits` | `monthly_usage_value` | default 0 |
| `benefits` | `status` | default 'active' |
| `benefits` | `created_at` | default now() |
| `vacation_records` | `id` | PK; default gen_random_uuid() |
| `vacation_records` | `user_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `vacation_records` | `accrued_days` | default 0 |
| `vacation_records` | `taken_days` | default 0 |
| `vacation_records` | `remaining_days` | default 0 |
| `vacation_records` | `created_at` | default now() |
| `disciplinary_records` | `id` | PK; default gen_random_uuid() |
| `disciplinary_records` | `user_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `disciplinary_records` | `type` | obrigatório |
| `disciplinary_records` | `date` | obrigatório |
| `disciplinary_records` | `created_at` | default now() |
| `variable_compensation` | `id` | PK; default gen_random_uuid() |
| `variable_compensation` | `user_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `variable_compensation` | `title` | obrigatório |
| `variable_compensation` | `amount` | obrigatório |
| `variable_compensation` | `created_at` | default now() |
| `transportation_vouchers` | `id` | PK; default gen_random_uuid() |
| `transportation_vouchers` | `user_id` | obrigatório; FK → profiles.id ON DELETE CASCADE |
| `transportation_vouchers` | `delivery_date` | obrigatório |
| `transportation_vouchers` | `amount` | obrigatório |
| `transportation_vouchers` | `reference_month` | obrigatório |
| `transportation_vouchers` | `created_at` | default now() |
| `career_paths` | `id` | PK; default gen_random_uuid() |
| `career_paths` | `name` | obrigatório |
| … +702 linhas — lista completa em `context.json` | | |

## D. Automações no banco (triggers e funções — regras que rodam sozinhas)

| Trigger | Quando | Tabela | Executa | Condição |
|---|---|---|---|---|
| trg_profiles_updated_at | BEFORE UPDATE | `profiles` | `update_updated_at_column` |  |
| on_auth_user_created | AFTER INSERT | `auth.users` | `handle_new_user` |  |
| kr_objective_recalc | AFTER INSERT OR UPDATE OR DELETE | `key_results` | `recalc_objective_progress` |  |
| pdi_action_recalc | AFTER INSERT OR UPDATE OR DELETE | `pdi_actions` | `recalc_pdi_progress` |  |
| trg_cycles_updated | BEFORE UPDATE | `evaluation_cycles` | `update_updated_at_column` |  |
| trg_evals_updated | BEFORE UPDATE | `evaluations` | `update_updated_at_column` |  |
| trg_obj_updated | BEFORE UPDATE | `objectives` | `update_updated_at_column` |  |
| trg_pdi_updated | BEFORE UPDATE | `pdi_plans` | `update_updated_at_column` |  |
| trg_oo_updated | BEFORE UPDATE | `one_on_ones` | `update_updated_at_column` |  |
| trg_surveys_updated | BEFORE UPDATE | `climate_surveys` | `update_updated_at_column` |  |
| trg_trainings_updated | BEFORE UPDATE | `trainings` | `update_updated_at_column` |  |
| seed_first_user_data_trigger | AFTER INSERT | `profiles` | `seed_first_user_data` |  |
| update_training_reviews_updated_at | BEFORE UPDATE | `training_reviews` | `update_updated_at_column` |  |
| trg_recalc_training_rating | AFTER INSERT OR UPDATE OR DELETE | `training_reviews` | `recalc_training_rating` |  |
| trg_audit_user_roles | AFTER INSERT OR DELETE | `user_roles` | `audit_user_roles` |  |
| trg_audit_feedback_delete | AFTER DELETE | `feedbacks` | `audit_feedback_delete` |  |
| trg_audit_profile_update_by_other | AFTER UPDATE | `profiles` | `audit_profile_update_by_other` |  |
| trg_touch_alert_settings | BEFORE UPDATE | `security_alert_settings` | `_touch_alert_settings` |  |
| trg_user_pinned_searches_updated_at | BEFORE UPDATE | `user_pinned_searches` | `update_updated_at_column` |  |
| update_user_preferences_updated_at | BEFORE UPDATE | `user_preferences` | `update_updated_at_column` |  |
| trg_uvp_updated_at | BEFORE UPDATE | `user_view_preferences` | `update_updated_at_column` |  |
| trg_uvp_validate | BEFORE INSERT OR UPDATE | `user_view_preferences` | `validate_user_view_preferences` |  |
| trg_objectives_version | BEFORE UPDATE | `objectives` | `increment_version` |  |
| trg_key_results_version | BEFORE UPDATE | `key_results` | `increment_version` |  |
| trg_evaluations_version | BEFORE UPDATE | `evaluations` | `increment_version` |  |
| update_feature_flags_updated_at | BEFORE UPDATE | `feature_flags` | `update_updated_at_column` |  |
| tr_objectives_version | BEFORE UPDATE | `objectives` | `increment_version` |  |
| tr_key_results_version | BEFORE UPDATE | `key_results` | `increment_version` |  |
| tr_evaluations_version | BEFORE UPDATE | `evaluations` | `increment_version` |  |
| tr_pdi_plans_version | BEFORE UPDATE | `pdi_plans` | `increment_version` |  |
| tr_pdi_actions_version | BEFORE UPDATE | `pdi_actions` | `increment_version` |  |
| update_time_entries_updated_at | BEFORE UPDATE | `time_entries` | `update_updated_at_column` |  |
| update_time_configurations_updated_at | BEFORE UPDATE | `time_configurations` | `update_updated_at_column` |  |
| update_time_adjustments_updated_at | BEFORE UPDATE | `time_adjustments` | `update_updated_at_column` |  |
| holidays_touch_updated_at | BEFORE UPDATE | `holidays` | `_touch_alert_settings` |  |
| absences_touch_updated_at | BEFORE UPDATE | `absences` | `_touch_alert_settings` |  |
| trg_leave_types_updated_at | BEFORE UPDATE | `leave_types` | `set_updated_at` |  |
| trg_leave_ent_updated_at | BEFORE UPDATE | `leave_entitlements` | `set_updated_at` |  |
| trg_leave_comments_updated_at | BEFORE UPDATE | `leave_request_comments` | `set_updated_at` |  |
| trg_i18n_lang_updated_at | BEFORE UPDATE | `i18n_languages` | `set_updated_at` |  |
| trg_i18n_tr_updated_at | BEFORE UPDATE | `i18n_translations` | `set_updated_at` |  |
| trg_email_tpl_updated_at | BEFORE UPDATE | `email_templates` | `set_updated_at` |  |
| trg_email_cfg_updated_at | BEFORE UPDATE | `email_configurations` | `set_updated_at` |  |
| trg_locations_updated_at | BEFORE UPDATE | `locations` | `set_updated_at` |  |
| trg_departments_updated_at | BEFORE UPDATE | `departments` | `set_updated_at` |  |
| trg_job_titles_updated_at | BEFORE UPDATE | `job_titles` | `set_updated_at` |  |
| trg_pay_grades_updated_at | BEFORE UPDATE | `pay_grades` | `set_updated_at` |  |
| trg_employment_statuses_updated_at | BEFORE UPDATE | `employment_statuses` | `set_updated_at` |  |
| trg_skills_catalog_updated | BEFORE UPDATE | `skills_catalog` | `set_updated_at` |  |
| trg_languages_catalog_updated | BEFORE UPDATE | `languages_catalog` | `set_updated_at` |  |
| trg_lrd_updated_at | BEFORE UPDATE | `leave_request_days` | `set_updated_at` |  |
| trg_la_updated_at | BEFORE UPDATE | `leave_approvals` | `set_updated_at` |  |
| trg_work_shifts_updated_at | BEFORE UPDATE | `work_shifts` | `set_updated_at` |  |
| trg_ews_updated_at | BEFORE UPDATE | `employee_work_shifts` | `set_updated_at` |  |
| trg_vacancies_updated_at | BEFORE UPDATE | `vacancies` | `set_updated_at` |  |
| trg_candidates_updated_at | BEFORE UPDATE | `candidates` | `set_updated_at` |  |
| trg_apps_updated_at | BEFORE UPDATE | `candidate_applications` | `set_updated_at` |  |
| trg_interviews_updated_at | BEFORE UPDATE | `interviews` | `set_updated_at` |  |
| trg_if_updated_at | BEFORE UPDATE | `interview_feedback` | `set_updated_at` |  |
| trg_ob_ck_updated_at | BEFORE UPDATE | `onboarding_checklists` | `set_updated_at` |  |
| trg_ob_tasks_updated_at | BEFORE UPDATE | `onboarding_tasks` | `set_updated_at` |  |
| trg_eo_updated_at | BEFORE UPDATE | `employee_onboarding` | `set_updated_at` |  |
| trg_eot_updated_at | BEFORE UPDATE | `employee_onboarding_tasks` | `set_updated_at` |  |
| trg_assets_updated_at | BEFORE UPDATE | `assets` | `set_updated_at` |  |
| trg_aa_updated_at | BEFORE UPDATE | `asset_assignments` | `set_updated_at` |  |
| trg_aa_sync_status | AFTER INSERT OR UPDATE | `asset_assignments` | `sync_asset_status` |  |
| trg_orgdoc_updated_at | BEFORE UPDATE | `organization_documents` | `set_updated_at` |  |
| trg_wf_def_updated_at | BEFORE UPDATE | `workflow_definitions` | `set_updated_at` |  |
| trg_wf_inst_updated_at | BEFORE UPDATE | `workflow_instances` | `set_updated_at` |  |
| trg_rep_def_updated_at | BEFORE UPDATE | `report_definitions` | `set_updated_at` |  |
| trg_api_tokens_updated_at | BEFORE UPDATE | `api_tokens` | `set_updated_at` |  |
| trg_wh_sub_updated_at | BEFORE UPDATE | `webhook_subscriptions` | `set_updated_at` |  |
| trg_wh_del_updated_at | BEFORE UPDATE | `webhook_deliveries` | `set_updated_at` |  |
| trg_cycle_competencies_updated | BEFORE UPDATE | `cycle_competencies` | `set_updated_at` |  |
| trg_nine_box_configs_updated_at | BEFORE UPDATE | `nine_box_configs` | `set_updated_at` |  |
| trg_nine_box_placements_updated_at | BEFORE UPDATE | `nine_box_placements` | `set_updated_at` |  |
| trg_calib_sessions_updated_at | BEFORE UPDATE | `calibration_sessions` | `set_updated_at` |  |
| trg_calib_participants_updated_at | BEFORE UPDATE | `calibration_participants` | `set_updated_at` |  |
| trg_calib_items_updated_at | BEFORE UPDATE | `calibration_items` | `set_updated_at` |  |
| trg_succ_plans_updated_at | BEFORE UPDATE | `succession_plans` | `set_updated_at` |  |
| trg_succ_candidates_updated_at | BEFORE UPDATE | `succession_candidates` | `set_updated_at` |  |
| trg_talent_pools_updated_at | BEFORE UPDATE | `talent_pools` | `set_updated_at` |  |
| trg_talent_members_updated_at | BEFORE UPDATE | `talent_pool_members` | `set_updated_at` |  |
| trg_company_values_updated_at | BEFORE UPDATE | `company_values` | `set_updated_at` |  |
| trg_recognitions_updated_at | BEFORE UPDATE | `recognitions` | `set_updated_at` |  |
| trg_lp_updated | BEFORE UPDATE | `learning_paths` | `set_updated_at` |  |
| trg_lpe_updated | BEFORE UPDATE | `learning_path_enrollments` | `set_updated_at` |  |
| trg_recalc_learning_paths | AFTER INSERT OR UPDATE OF STATUS | `training_enrollments` | `recalc_learning_paths_for_user` |  |
| trg_engagement_pillars_updated_at | BEFORE UPDATE | `engagement_pillars` | `update_updated_at_column` |  |
| trg_engagement_factors_updated_at | BEFORE UPDATE | `engagement_factors` | `update_updated_at_column` |  |
| trg_action_plan_progress | AFTER INSERT OR UPDATE OR DELETE | `action_plan_tasks` | `recalc_action_plan_progress` |  |
| trg_action_plan_task_completion | BEFORE INSERT OR UPDATE | `action_plan_tasks` | `sync_action_plan_task_completion` |  |
| trg_action_plans_updated | BEFORE UPDATE | `action_plans` | `update_updated_at_column` |  |
| trg_ai_insights_updated | BEFORE UPDATE | `ai_insights` | `update_updated_at_column` |  |
| trg_profiles_enqueue_webhook | AFTER INSERT OR UPDATE | `profiles` | `tg_enqueue_employee_webhook` |  |
| trg_org_settings_updated_at | BEFORE UPDATE | `organization_settings` | `set_updated_at` |  |
| trg_org_settings_updated_by | BEFORE INSERT OR UPDATE | `organization_settings` | `set_org_settings_updated_by` |  |
| trg_opinion_channel_messages_updated | BEFORE UPDATE | `opinion_channel_messages` | `update_updated_at_column` |  |
| medical_certificates_touch_updated_at | BEFORE UPDATE | `medical_certificates` | `set_updated_at` |  |
| medical_certificates_notify_reviewers | AFTER INSERT | `medical_certificates` | `_notify_medical_certificate_reviewers` |  |
| medical_certificates_notify_status | AFTER UPDATE | `medical_certificates` | `_notify_medical_certificate_status` |  |

Erros lançados por funções SQL (`RAISE EXCEPTION` = regra de negócio no banco):

| Função | Mensagem | Origem |
|---|---|---|
| `get_climate_enps_history` | not authenticated | `supabase/migrations/20260418231414_cc4f7e17-97a7-40e7-bc21-d17eb7d41973.sql` |
| `get_survey_text_responses` | not authenticated | `supabase/migrations/20260419144039_0be7cd13-f9de-4cb8-8c47-07b26aefd6bf.sql` |
| `get_survey_text_responses` | not authorized | `supabase/migrations/20260419144039_0be7cd13-f9de-4cb8-8c47-07b26aefd6bf.sql` |
| `get_user_email` | not authenticated | `supabase/migrations/20260419165642_938f5324-cd9c-460d-b7dd-7081d69a659f.sql` |
| `get_user_email` | not authorized | `supabase/migrations/20260419165642_938f5324-cd9c-460d-b7dd-7081d69a659f.sql` |
| `get_climate_metrics` | not authenticated | `supabase/migrations/20260419182050_368a6510-da80-4555-ac6c-8d4eb552a9f4.sql` |
| `get_climate_metrics` | survey not found | `supabase/migrations/20260419182050_368a6510-da80-4555-ac6c-8d4eb552a9f4.sql` |
| `get_climate_metrics` | not authorized | `supabase/migrations/20260419182050_368a6510-da80-4555-ac6c-8d4eb552a9f4.sql` |
| `get_survey_keyword_cloud` | not authenticated | `supabase/migrations/20260419183319_39f26dfa-5140-4948-9153-8f4be001ce81.sql` |
| `get_survey_keyword_cloud` | not authorized | `supabase/migrations/20260419183319_39f26dfa-5140-4948-9153-8f4be001ce81.sql` |
| `notify_user` | not authenticated | `supabase/migrations/20260421173634_6d6c2d63-0963-491a-b5dc-5d06f274e08c.sql` |
| `notify_user` | invalid title | `supabase/migrations/20260421173634_6d6c2d63-0963-491a-b5dc-5d06f274e08c.sql` |
| `notify_user` | invalid message | `supabase/migrations/20260421173634_6d6c2d63-0963-491a-b5dc-5d06f274e08c.sql` |
| `notify_user` | invalid link | `supabase/migrations/20260421173634_6d6c2d63-0963-491a-b5dc-5d06f274e08c.sql` |
| `notify_user` | invalid type | `supabase/migrations/20260421173634_6d6c2d63-0963-491a-b5dc-5d06f274e08c.sql` |
| `notify_user` | not authorized to notify this user | `supabase/migrations/20260421173634_6d6c2d63-0963-491a-b5dc-5d06f274e08c.sql` |
| `get_cron_failures_recent` | not authorized | `supabase/migrations/20260421185047_b59a254c-ac6d-42c3-ac99-b36e250b9ec1.sql` |
| `explain_cleanup_rate_limits` | not authenticated | `supabase/migrations/20260421192901_26725dbc-f698-4336-b8d3-83f00d653f14.sql` |
| `explain_cleanup_rate_limits` | not authorized | `supabase/migrations/20260421192901_26725dbc-f698-4336-b8d3-83f00d653f14.sql` |
| `explain_cleanup_rate_limits` | invalid table: % | `supabase/migrations/20260421192901_26725dbc-f698-4336-b8d3-83f00d653f14.sql` |
| `run_cleanup_rate_limits_logged` | not authenticated | `supabase/migrations/20260421192901_26725dbc-f698-4336-b8d3-83f00d653f14.sql` |
| `run_cleanup_rate_limits_logged` | not authorized | `supabase/migrations/20260421192901_26725dbc-f698-4336-b8d3-83f00d653f14.sql` |
| `compare_cleanup_duration_around_index` | admin only | `supabase/migrations/20260421193540_4aff9f88-da25-4d25-8276-b6bf2400bea6.sql` |
| `get_cleanup_job_runs` | admin only | `supabase/migrations/20260421193540_4aff9f88-da25-4d25-8276-b6bf2400bea6.sql` |
| `get_cleanup_recent_runs` | admin only | `supabase/migrations/20260421194143_9085e77c-bc6f-4dd2-b698-c6f518226f30.sql` |
| `get_rate_limit_hits_summary` | Forbidden: admin role required | `supabase/migrations/20260421202156_e577097a-12af-44c5-93cd-a57aea625a80.sql` |
| `get_rate_limit_hits` | Access denied: admin role required | `supabase/migrations/20260421205317_a05a62bb-7068-4afb-8307-01185df1c0d6.sql` |
| `get_recent_sensitive_action_bursts` | not authorized | `supabase/migrations/20260422115051_d5b891a0-cbfe-49c3-a615-1d46f084ba34.sql` |
| `update_security_alert_settings` | not authorized | `supabase/migrations/20260422115051_d5b891a0-cbfe-49c3-a615-1d46f084ba34.sql` |
| `update_security_alert_settings` | Limiar deve estar entre 2 e 100 | `supabase/migrations/20260422115051_d5b891a0-cbfe-49c3-a615-1d46f084ba34.sql` |
| `update_security_alert_settings` | Janela deve estar entre 1 e 1440 minutos | `supabase/migrations/20260422115051_d5b891a0-cbfe-49c3-a615-1d46f084ba34.sql` |
| `update_security_alert_settings` | Cooldown deve estar entre 0 e 1440 minutos | `supabase/migrations/20260422115051_d5b891a0-cbfe-49c3-a615-1d46f084ba34.sql` |
| `update_security_alert_settings` | Tipo de alerta desconhecido: % | `supabase/migrations/20260422115051_d5b891a0-cbfe-49c3-a615-1d46f084ba34.sql` |
| `replace_user_pinned` | not authenticated | `supabase/migrations/20260422141246_f964696e-9532-4b4d-9b96-a2d673e1ba54.sql` |
| `replace_user_pinned` | items must be a jsonb array | `supabase/migrations/20260422141246_f964696e-9532-4b4d-9b96-a2d673e1ba54.sql` |
| `replace_user_pinned` | too many pinned items (max 10, got %) | `supabase/migrations/20260422141246_f964696e-9532-4b4d-9b96-a2d673e1ba54.sql` |
| `validate_user_view_preferences` | invalid view_key: % | `supabase/migrations/20260712205921_6515c2e9-6eeb-4672-9f8c-f697cfa8a598.sql` |
| `validate_user_view_preferences` | data must be a JSON object | `supabase/migrations/20260712205921_6515c2e9-6eeb-4672-9f8c-f697cfa8a598.sql` |
| `resend_compensation_alert` | not authenticated | `supabase/migrations/20260712212310_f96efbd5-700c-48a3-bb65-fbab6d677f30.sql` |
| `resend_compensation_alert` | not authorized | `supabase/migrations/20260712212310_f96efbd5-700c-48a3-bb65-fbab6d677f30.sql` |
| `resend_compensation_alert` | alert not found | `supabase/migrations/20260712212310_f96efbd5-700c-48a3-bb65-fbab6d677f30.sql` |
| `get_compensation_alerts_by_user` | forbidden | `supabase/migrations/20260712214416_8d3046ad-7f8c-42b6-b60b-b5849c8f132b.sql` |
| `get_security_audit_by_actor` | forbidden | `supabase/migrations/20260712220142_98b00f5d-978c-4dd9-a4df-43ca7a4a5991.sql` |
| `get_slow_queries` | forbidden | `supabase/migrations/20260712221658_15844f0e-7a62-4637-b547-eae15d7fa480.sql` |
| `get_db_storage_stats` | forbidden | `supabase/migrations/20260712222150_74bc608b-a5b8-4fd0-b335-823dc1f9fd96.sql` |
| `get_db_connections_stats` | forbidden | `supabase/migrations/20260712222411_7997aea1-00e5-49b9-bfa2-fc8dd3f37555.sql` |
| `check_absence_overlap` | Já existe ausência ativa nesse intervalo (sobreposição não permitida) | `supabase/migrations/20260717114943_8932512b-64ff-4d18-b7d0-f6de7163768a.sql` |
| `submit_leave_request` | Não autenticado | `supabase/migrations/20260717114943_8932512b-64ff-4d18-b7d0-f6de7163768a.sql` |
| `submit_leave_request` | Tipo de ausência inválido | `supabase/migrations/20260717114943_8932512b-64ff-4d18-b7d0-f6de7163768a.sql` |
| `submit_leave_request` | Data final anterior à inicial | `supabase/migrations/20260717114943_8932512b-64ff-4d18-b7d0-f6de7163768a.sql` |
| `submit_leave_request` | Saldo insuficiente: disponível % dia(s), solicitado % | `supabase/migrations/20260717114943_8932512b-64ff-4d18-b7d0-f6de7163768a.sql` |
| `decide_leave_approval` | Decisão inválida | `supabase/migrations/20260717114943_8932512b-64ff-4d18-b7d0-f6de7163768a.sql` |
| `decide_leave_approval` | Aprovação não encontrada | `supabase/migrations/20260717114943_8932512b-64ff-4d18-b7d0-f6de7163768a.sql` |
| `decide_leave_approval` | Aprovação já decidida | `supabase/migrations/20260717114943_8932512b-64ff-4d18-b7d0-f6de7163768a.sql` |
| `decide_leave_approval` | Sem permissão para decidir esta aprovação | `supabase/migrations/20260717114943_8932512b-64ff-4d18-b7d0-f6de7163768a.sql` |
| `cancel_leave_request` | Ausência não encontrada | `supabase/migrations/20260717114943_8932512b-64ff-4d18-b7d0-f6de7163768a.sql` |
| `cancel_leave_request` | Sem permissão para cancelar | `supabase/migrations/20260717114943_8932512b-64ff-4d18-b7d0-f6de7163768a.sql` |
| `cancel_leave_request` | Ausência não cancelável no status atual | `supabase/migrations/20260717114943_8932512b-64ff-4d18-b7d0-f6de7163768a.sql` |
| `start_employee_onboarding` | Somente admin | `supabase/migrations/20260717115426_5d40342c-c4a1-4a26-8f28-054d554aa2a3.sql` |
| `start_employee_onboarding` | Checklist inválido | `supabase/migrations/20260717115426_5d40342c-c4a1-4a26-8f28-054d554aa2a3.sql` |
| `create_api_token` | Somente admin | `supabase/migrations/20260717115813_cb6b8070-56fb-4438-815c-8eb4978a660c.sql` |
| `generate_cycle_assignments` | not authorized | `supabase/migrations/20260726154505_ce2d170c-8854-4778-953e-706b437b925b.sql` |
| `generate_cycle_assignments` | ciclo não encontrado | `supabase/migrations/20260726154505_ce2d170c-8854-4778-953e-706b437b925b.sql` |
| `generate_cycle_assignments` | ciclo encerrado — não é possível gerar avaliações | `supabase/migrations/20260726154505_ce2d170c-8854-4778-953e-706b437b925b.sql` |
| `get_cycle_progress` | not authenticated | `supabase/migrations/20260726154505_ce2d170c-8854-4778-953e-706b437b925b.sql` |
| `get_cycle_progress` | not authorized | `supabase/migrations/20260726154505_ce2d170c-8854-4778-953e-706b437b925b.sql` |
| `get_weighted_scores` | not authenticated | `supabase/migrations/20260726154505_ce2d170c-8854-4778-953e-706b437b925b.sql` |
| `get_weighted_scores` | ciclo não encontrado | `supabase/migrations/20260726154505_ce2d170c-8854-4778-953e-706b437b925b.sql` |
| `get_nine_box_matrix` | not authenticated | `supabase/migrations/20260726160634_a1f973d6-86f4-4f41-ae30-b8825109f5ef.sql` |
| `get_nine_box_matrix` | configuração do nine box não encontrada | `supabase/migrations/20260726160634_a1f973d6-86f4-4f41-ae30-b8825109f5ef.sql` |
| `get_climate_heatmap` | not authenticated | `supabase/migrations/20260726162416_8250b244-684e-44ff-b1f9-b7df88c5a516.sql` |
| `get_climate_heatmap` | not authorized | `supabase/migrations/20260726162416_8250b244-684e-44ff-b1f9-b7df88c5a516.sql` |
| `get_climate_heatmap` | survey not found | `supabase/migrations/20260726162416_8250b244-684e-44ff-b1f9-b7df88c5a516.sql` |
| `get_people_analytics` | Acesso negado: requer perfil de administrador ou gestor | `supabase/migrations/20260726163434_c69f8967-21f8-47f2-b79b-587d2e90ac95.sql` |
| `get_trainings_metrics` | not_authenticated | `supabase/migrations/20260726175328_badd6035-bdcb-4ddd-9eaa-acd1b74d4b96.sql` |
| `get_recognition_metrics` | not authenticated | `supabase/migrations/20260726175635_031679de-afca-4b0b-973f-cddefcb6b093.sql` |
| `generate_pulse_occurrence` | not authorized | `supabase/migrations/20260727130747_65422719-0fbc-406d-9027-3b5819e88279.sql` |
| `generate_pulse_occurrence` | survey % not found | `supabase/migrations/20260727130747_65422719-0fbc-406d-9027-3b5819e88279.sql` |
| `generate_pulse_occurrence` | survey % is not a pulse survey | `supabase/migrations/20260727130747_65422719-0fbc-406d-9027-3b5819e88279.sql` |
| `generate_pulse_occurrence` | survey % has no recurrence configured | `supabase/migrations/20260727130747_65422719-0fbc-406d-9027-3b5819e88279.sql` |
| `generate_due_pulse_occurrences` | not authorized | `supabase/migrations/20260727130747_65422719-0fbc-406d-9027-3b5819e88279.sql` |
| `get_survey_group_comparison` | not authenticated | `supabase/migrations/20260728140000_c1f7a05b-3e94-4d2a-b7c8-5a9d2e4f6b71.sql` |
| `get_survey_group_comparison` | not authorized | `supabase/migrations/20260728140000_c1f7a05b-3e94-4d2a-b7c8-5a9d2e4f6b71.sql` |
| `get_survey_group_comparison` | unsupported dimension: % | `supabase/migrations/20260728140000_c1f7a05b-3e94-4d2a-b7c8-5a9d2e4f6b71.sql` |
| `get_survey_group_comparison` | survey not found | `supabase/migrations/20260728140000_c1f7a05b-3e94-4d2a-b7c8-5a9d2e4f6b71.sql` |
| `submit_opinion_message` | autenticacao obrigatoria | `supabase/migrations/20260728160000_5e9c1d74-3a82-4f6b-9c15-8d2e7a04b3cf.sql` |
| `submit_opinion_message` | mensagem vazia | `supabase/migrations/20260728160000_5e9c1d74-3a82-4f6b-9c15-8d2e7a04b3cf.sql` |
| `get_engagement_risk_scores` | not authenticated | `supabase/migrations/20260728170000_9b1e4c72-6d38-4a51-b7f0-3c5a8e1d9f42.sql` |
| `get_engagement_risk_scores` | forbidden | `supabase/migrations/20260728170000_9b1e4c72-6d38-4a51-b7f0-3c5a8e1d9f42.sql` |
| `get_engagement_risk_scores` | periodo invalido | `supabase/migrations/20260728170000_9b1e4c72-6d38-4a51-b7f0-3c5a8e1d9f42.sql` |
| `get_leadership_scores` | not authenticated | `supabase/migrations/20260728170000_9b1e4c72-6d38-4a51-b7f0-3c5a8e1d9f42.sql` |
| `get_leadership_scores` | forbidden | `supabase/migrations/20260728170000_9b1e4c72-6d38-4a51-b7f0-3c5a8e1d9f42.sql` |
| `get_pulse_trend` | not authorized | `supabase/migrations/20261229184500_3f7a91c2-5e14-4b8d-9a06-2c7d4e8f1b53.sql` |
| `log_own_security_event` | Not authenticated | `supabase/migrations/20270105090000_lgpd_own_audit_rpc.sql` |
| `log_own_security_event` | Invalid action | `supabase/migrations/20270105090000_lgpd_own_audit_rpc.sql` |
| `convert_opinion_to_action_plan` | permissao negada | `supabase/migrations/20270107120000_opinion_channel_fix_role.sql` |
| `submit_medical_certificate` | Não autenticado | `supabase/migrations/20270108090000_medical_certificates.sql` |
| `submit_medical_certificate` | Tipo de atestado inválido | `supabase/migrations/20270108090000_medical_certificates.sql` |
| `submit_medical_certificate` | Informe a data inicial do atestado | `supabase/migrations/20270108090000_medical_certificates.sql` |
| `submit_medical_certificate` | Informe ao menos 1 dia (máximo 365) | `supabase/migrations/20270108090000_medical_certificates.sql` |
| `submit_medical_certificate` | CID deve ter no máximo 10 caracteres | `supabase/migrations/20270108090000_medical_certificates.sql` |
| `submit_medical_certificate` | Anexo inválido ou não encontrado | `supabase/migrations/20270108090000_medical_certificates.sql` |
| `decide_medical_certificate` | Não autenticado | `supabase/migrations/20270108090000_medical_certificates.sql` |
| `decide_medical_certificate` | Decisão inválida | `supabase/migrations/20270108090000_medical_certificates.sql` |
| `decide_medical_certificate` | Atestado não encontrado | `supabase/migrations/20270108090000_medical_certificates.sql` |
| `decide_medical_certificate` | Sem permissão para decidir este atestado | `supabase/migrations/20270108090000_medical_certificates.sql` |
| `decide_medical_certificate` | Informe o motivo da recusa | `supabase/migrations/20270108090000_medical_certificates.sql` |
| `decide_medical_certificate` | Este atestado já foi decidido (%) | `supabase/migrations/20270108090000_medical_certificates.sql` |
| `cancel_medical_certificate` | Não autenticado | `supabase/migrations/20270108090000_medical_certificates.sql` |
| `cancel_medical_certificate` | Atestado não encontrado | `supabase/migrations/20270108090000_medical_certificates.sql` |
| `cancel_medical_certificate` | Atestado já decidido não pode ser cancelado | `supabase/migrations/20270108090000_medical_certificates.sql` |

## E. Estados, máquinas de estado e transições

### E.1 Colunas de status no banco

| Tabela | Coluna | Valores permitidos (enum/CHECK) | Default |
|---|---|---|---|
| `evaluation_cycles` | `status` | `draft`, `active`, `closed` | `draft` |
| `evaluations` | `status` | `pending`, `in_progress`, `submitted` | `pending` |
| `objectives` | `status` | `not_started`, `in_progress`, `at_risk`, `completed`, `cancelled` | `not_started` |
| `pdi_plans` | `status` | `draft`, `active`, `completed`, `cancelled` | `draft` |
| `one_on_ones` | `status` | `scheduled`, `completed`, `cancelled` | `scheduled` |
| `climate_surveys` | `status` | `draft`, `active`, `closed` | `draft` |
| `training_enrollments` | `status` | `not_started`, `in_progress`, `completed` | `not_started` |
| `time_records` | `status` | **livre (sem enum/CHECK)** | `regular` |
| `payroll_records` | `status` | **livre (sem enum/CHECK)** | `available` |
| `benefits` | `status` | **livre (sem enum/CHECK)** | `active` |
| `user_career_progress` | `requirements_status` | **livre (sem enum/CHECK)** |  |
| `time_entries` | `status` | `adjusted`, `approved`, `pending`, `rejected` | `pending` |
| `time_adjustments` | `status` | `approved`, `pending`, `rejected` | `pending` |
| `absences` | `status` | `aprovada`, `cancelada`, `pendente`, `rejeitada` | `pendente` |
| `locations` | `state` | **livre (sem enum/CHECK)** |  |
| `employee_addresses` | `state` | **livre (sem enum/CHECK)** |  |
| `leave_approvals` | `status` | `approved`, `pending`, `rejected`, `skipped` | `pending` |
| `vacancies` | `status` | `archived`, `closed`, `draft`, `published` | `draft` |
| `candidate_applications` | `stage` | `applied`, `hired`, `interview`, `offer`, `rejected`, `screening`, `withdrawn` | `applied` |
| `interviews` | `status` | `cancelled`, `completed`, `no_show`, `scheduled` | `scheduled` |
| `employee_onboarding` | `status` | `cancelled`, `completed`, `in_progress` | `in_progress` |
| `employee_onboarding_tasks` | `status` | `completed`, `in_progress`, `pending`, `skipped` | `pending` |
| `assets` | `status` | `assigned`, `available`, `lost`, `maintenance`, `retired` | `available` |
| `workflow_states` | `state_type` | `end`, `intermediate`, `rejected`, `start` | `intermediate` |
| `report_executions` | `status` | `error`, `success` | `success` |
| `webhook_deliveries` | `status` | `abandoned`, `delivered`, `failed`, `pending` | `pending` |
| `calibration_sessions` | `status` | `closed`, `draft`, `in_progress` | `draft` |
| `calibration_items` | `status` | `approved`, `discussed`, `pending` | `pending` |
| `learning_path_enrollments` | `status` | `completed`, `in_progress` | `in_progress` |
| `action_plans` | `status` | `draft`, `active`, `paused`, `completed`, `cancelled` | `draft` |
| `action_plan_tasks` | `status` | `draft`, `active`, `paused`, `completed`, `cancelled` | `draft` |
| `opinion_channel_messages` | `status` | `new`, `in_review`, `answered`, `archived` | `new` |
| `medical_certificates` | `status` | `cancelado`, `pendente`, `recusado`, `validado` | `pendente` |
| `v_ausencias_calendar` | `status` | **livre (sem enum/CHECK)** |  |
| `v_ausencias_mensal` | `status` | **livre (sem enum/CHECK)** |  |
| `v_ausencias_por_status` | `status` | **livre (sem enum/CHECK)** |  |
| `v_avaliacoes_por_ciclo` | `ciclo_status` | **livre (sem enum/CHECK)** |  |
| `v_clima_por_pesquisa` | `status` | **livre (sem enum/CHECK)** |  |
| `v_okr_progresso` | `status` | `not_started`, `in_progress`, `at_risk`, `completed`, `cancelled` |  |
| `v_onboarding_progresso` | `status` | **livre (sem enum/CHECK)** |  |
| `v_pdi_progresso` | `status` | **livre (sem enum/CHECK)** |  |
| `v_recrutamento_pipeline` | `status_vaga` | **livre (sem enum/CHECK)** |  |

### E.2 Mapas de transição declarados no código

- **pageTransition** (`src/lib/animations.ts`):
  ```ts
  type: "spring", stiffness: 300, damping: 30,
  ```

### E.3 Valores de status usados no código (escreve / compara / filtra)

| Campo | Valor | Uso | Onde |
|---|---|---|---|
| `status` | `CHANNEL_ERROR` | compara | `src/hooks/useClimate.ts`<br>`src/hooks/useFeedbacks.ts`<br>`src/hooks/useNotifications.ts`<br>`src/hooks/useRealtimeInstabilityToast.ts`<br>`src/lib/realtime.ts` |
| `status` | `CLOSED` | compara | `src/hooks/useClimate.ts`<br>`src/hooks/useFeedbacks.ts`<br>`src/hooks/useRealtimeInstabilityToast.ts`<br>`src/hooks/useRealtimeStatus.ts`<br>`src/lib/realtime.ts` |
| `status` | `SUBSCRIBED` | compara | `src/hooks/useRealtimeInstabilityToast.ts`<br>`src/lib/realtime.ts` |
| `status` | `Status` | escreve | `src/lib/auditDiff.ts` |
| `status` | `TIMED_OUT` | compara | `src/hooks/useClimate.ts`<br>`src/hooks/useFeedbacks.ts`<br>`src/hooks/useNotifications.ts`<br>`src/hooks/useRealtimeInstabilityToast.ts`<br>`src/lib/realtime.ts` |
| `status` | `abandoned` | escreve | `supabase/functions/webhook-dispatch/index.ts` |
| `status` | `active` | compara, escreve, filtra | `src/components/clima/CommentsTab.tsx`<br>`src/components/clima/PulseSurveysTab.tsx`<br>`src/components/clima/SurveyCard.tsx`<br>`src/components/pdi/PDIPlanCard.tsx`<br>`src/hooks/useClimate.ts`<br>… +7 |
| `status` | `all` | compara, escreve | `src/components/clima/ActionPlansTab.tsx`<br>`src/components/clima/OpinionChannelTab.tsx`<br>`src/components/ponto/ManagerAbsencesQueue.tsx`<br>`src/components/ponto/ManagerAdjustmentsQueue.tsx`<br>`src/hooks/ponto/useManagerAbsences.ts`<br>… +1 |
| `status` | `answered` | compara, escreve | `src/components/clima/OpinionMessageCard.tsx`<br>`src/hooks/useOpinionChannel.ts` |
| `status` | `approved` | compara, escreve, filtra | `src/components/calibration/CalibrationItemsTable.tsx`<br>`src/components/ponto/AdjustmentsList.tsx`<br>`src/components/ponto/ManagerAdjustmentsQueue.tsx`<br>`src/components/ponto/history/PontoHistoryRow.tsx`<br>`src/hooks/ponto/useTimeAdjustments.ts`<br>… +2 |
| `status` | `aprovada` | compara, escreve, filtra | `src/components/ponto/ManagerAbsencesQueue.tsx`<br>`src/components/ponto/MonthlyReportCard.tsx`<br>`src/components/ponto/SignedMirrorCard.tsx`<br>`src/hooks/ponto/useAbsences.ts` |
| `status` | `archived` | compara, escreve | `src/components/clima/OpinionMessageCard.tsx` |
| `status` | `at_risk` | compara | `src/pages/Metas.tsx` |
| `status` | `break` | compara | `src/pages/ponto/PunchCard.tsx` |
| `status` | `cancelada` | compara, escreve | `src/components/ponto/ManagerAbsencesQueue.tsx`<br>`src/hooks/ponto/useAbsences.ts` |
| `status` | `cancelled` | compara, escreve | `src/components/pdi/PDIPlanCard.tsx`<br>`src/hooks/useOneOnOneMutations.ts`<br>`src/hooks/usePDIByEmployee.ts`<br>`src/hooks/usePDIMutations.ts`<br>`src/pages/PDI.tsx`<br>… +1 |
| `status` | `closed` | compara | `src/components/clima/CommentsTab.tsx`<br>`src/components/clima/SurveyCard.tsx`<br>`src/hooks/useCalibration.ts`<br>`src/hooks/useClimate.ts`<br>`src/pages/avaliacao/CalibrationTab.tsx`<br>… +1 |
| `status` | `completed` | compara, escreve | `src/components/clima/PlanCard.tsx`<br>`src/components/oneonone/AgendaMeetingChip.tsx`<br>`src/components/pdi/PDIPlanCard.tsx`<br>`src/components/trainings/EnrollmentProgressDialog.tsx`<br>`src/components/trainings/TrainingCard.tsx`<br>… +12 |
| `status` | `current` | compara | `src/pages/PlanoCarreira.tsx` |
| `status` | `delivered` | compara, escreve | `src/pages/AdminIntegracoes.tsx`<br>`supabase/functions/webhook-dispatch/index.ts` |
| `status` | `denied` | compara | `src/components/ponto/LocationCard.tsx` |
| `status` | `discussed` | escreve | `src/components/calibration/CalibrationItemsTable.tsx` |
| `status` | `done` | compara | `src/pages/PlanoCarreira.tsx` |
| `status` | `draft` | compara, escreve | `src/components/clima/ActionPlanFormDialog.tsx`<br>`src/components/clima/DimensionsTab.tsx`<br>`src/components/clima/GroupComparisonTab.tsx`<br>`src/components/clima/HeatmapTab.tsx`<br>`src/components/clima/PillarsTab.tsx`<br>… +9 |
| `status` | `error` | compara, escreve | `src/components/pinned/SyncStatusBadge.tsx`<br>`src/components/ponto/LocationCard.tsx`<br>`src/hooks/pinned/store.ts`<br>`src/pages/pinned-searches/useSyncToasts.ts` |
| `status` | `fail` | compara | `src/components/audit/RateLimitHitsSummaryCard.tsx` |
| `status` | `failed` | compara, filtra | `src/components/audit/AnalyzeHotTablesCard.tsx`<br>`src/components/audit/CleanupRecentDurationCard.tsx`<br>`src/components/audit/CronJobsTab.tsx`<br>`src/components/audit/CronRunsTab.tsx`<br>`src/components/audit/JobDetailsSheet.tsx`<br>… +2 |
| `status` | `future` | compara | `src/pages/PlanoCarreira.tsx` |
| `status` | `granted` | compara | `src/components/ponto/LocationCard.tsx`<br>`src/pages/ponto/useGuardedPontoAction.ts` |
| `status` | `idle` | compara | `src/components/layout/RealtimeStatusDot.tsx`<br>`src/hooks/pinned/store.ts` |
| `status` | `in_progress` | compara, escreve | `src/hooks/useDashboard.ts`<br>`src/hooks/useObjectiveMutations.ts`<br>`src/hooks/useTrainings.ts`<br>`src/pages/Metas.tsx`<br>`src/pages/avaliacao/helpers.tsx` |
| `status` | `in_review` | compara, escreve | `src/components/clima/OpinionMessageCard.tsx` |
| `status` | `inside` | compara, escreve | `src/components/ponto/LocationCard.tsx`<br>`src/components/ponto/history/PontoHistoryRow.tsx`<br>`src/hooks/ponto/usePonto.ts`<br>`src/lib/ponto/history.ts`<br>`src/pages/ponto/useGuardedPontoAction.ts` |
| `status` | `local_only` | compara, escreve | `src/components/dashboard/PinnedShortcuts.tsx`<br>`src/components/layout/global-search/PinnedSection.tsx`<br>`src/hooks/pinned/store.ts` |
| `status` | `na` | escreve | `src/components/audit/RateLimitHitsSummaryCard.tsx` |
| `status` | `new` | filtra | `src/hooks/useOpinionChannel.ts` |
| `status` | `next` | compara | `src/pages/PlanoCarreira.tsx` |
| `status` | `not_started` | compara, filtra | `src/hooks/useAgenda.ts`<br>`src/pages/Metas.tsx`<br>`supabase/functions/notify-training-deadlines/index.ts` |
| `status` | `ok` | compara | `src/components/audit/RateLimitHitsSummaryCard.tsx` |
| `status` | `outside` | compara | `src/components/ponto/LocationCard.tsx`<br>`src/components/ponto/history/PontoHistoryRow.tsx`<br>`src/lib/ponto/history.ts`<br>`src/pages/ponto/PunchCard.tsx` |
| `status` | `pendente` | compara, escreve | `src/components/ponto/AbsencesCard.tsx`<br>`src/components/ponto/ManagerAbsencesQueue.tsx`<br>`src/hooks/ponto/useAbsences.ts`<br>`src/pages/atestados/MyCertificatesTab.tsx`<br>`src/pages/atestados/ReviewQueue.tsx` |
| `status` | `pending` | compara, escreve, filtra | `src/components/ponto/ManagerAdjustmentsQueue.tsx`<br>`src/components/ponto/history/PontoHistoryRow.tsx`<br>`src/hooks/evaluations.types.ts`<br>`src/hooks/ponto/useTimeAdjustments.ts`<br>`src/hooks/useDashboard.ts`<br>… +6 |
| `status` | `published` | filtra | `supabase/functions/public-api/index.ts` |
| `status` | `reconnecting` | compara | `src/components/layout/RealtimeStatusDot.tsx` |
| `status` | `rejected` | compara | `src/components/ponto/AdjustmentsList.tsx`<br>`src/components/ponto/ManagerAdjustmentsQueue.tsx`<br>`src/lib/ponto/history.ts` |
| `status` | `rejeitada` | compara | `src/components/ponto/ManagerAbsencesQueue.tsx` |
| `status` | `requesting` | compara | `src/components/ponto/LocationCard.tsx` |
| `status` | `running` | compara | `src/components/audit/CleanupRecentDurationCard.tsx`<br>`src/components/audit/CronJobsTab.tsx`<br>`src/components/audit/CronRunsTab.tsx`<br>`src/components/audit/JobDetailsSheet.tsx`<br>`src/components/audit/JobHistoryView.tsx` |
| `status` | `saved` | compara | `src/components/oneonone/MeetingNotesEditor.tsx` |
| `status` | `saving` | compara | `src/components/oneonone/MeetingNotesEditor.tsx` |
| `status` | `scheduled` | compara, filtra | `src/components/oneonone/AgendaDayList.tsx`<br>`src/components/oneonone/OneOnOneCard.tsx`<br>`src/hooks/useAgenda.ts`<br>`src/hooks/useDashboard.ts`<br>`src/pages/OneOnOne.tsx`<br>… +1 |
| `status` | `starting` | compara | `src/components/audit/CleanupRecentDurationCard.tsx`<br>`src/components/audit/CronRunsTab.tsx`<br>`src/components/audit/JobHistoryView.tsx` |
| `status` | `submitted` | compara, filtra | `src/hooks/useDashboard.ts`<br>`src/pages/avaliacao/helpers.tsx`<br>`src/pages/avaliacao/useAvaliacaoData.ts` |
| `status` | `succeeded` | compara | `src/components/audit/AnalyzeHotTablesCard.tsx`<br>`src/components/audit/CleanupIndexComparisonCard.tsx`<br>`src/components/audit/CleanupRecentDurationCard.tsx`<br>`src/components/audit/CronJobsTab.tsx`<br>`src/components/audit/CronRunsTab.tsx`<br>… +2 |
| `status` | `success` | escreve | `src/pages/ReportRunner.tsx` |
| `status` | `synced` | compara, escreve | `src/hooks/pinned/store.ts`<br>`src/pages/pinned-searches/useSyncToasts.ts` |
| `status` | `syncing` | compara, escreve | `src/hooks/pinned/store.ts`<br>`src/pages/pinned-searches/useSyncToasts.ts` |
| `status` | `unavailable` | compara | `src/components/ponto/LocationCard.tsx` |
| `status` | `unknown` | compara, escreve | `src/lib/ponto/history.ts`<br>`src/lib/ponto/perimeter.ts` |
| `status` | `verified` | compara | `src/components/configuracoes/SecurityTab.tsx` |
| `status` | `working` | compara | `src/pages/ponto/PunchCard.tsx` |
| `phase` | `after` | compara | `src/components/audit/CleanupIndexComparisonCard.tsx` |
| `phase` | `before` | compara, escreve | `src/components/audit/CleanupIndexComparisonCard.tsx`<br>`src/hooks/useCleanupIndexComparison.ts` |
| `last_status` | `failed` | compara | `src/components/audit/CronJobsTab.tsx` |
| `type` | `ADD_TOAST` | compara, escreve | `src/hooks/use-toast.ts` |
| `type` | `DISMISS_TOAST` | compara, escreve | `src/hooks/use-toast.ts` |
| `type` | `REMOVE_TOAST` | compara, escreve | `src/hooks/use-toast.ts` |
| `type` | `Tipo` | escreve | `src/lib/auditDiff.ts` |
| `type` | `UPDATE_TOAST` | compara, escreve | `src/hooks/use-toast.ts` |
| `type` | `all` | compara, escreve | `src/components/audit/RateLimitHitsTab.tsx`<br>`src/components/audit/rate-limit-hits/constants.ts`<br>`src/components/audit/rate-limit-hits/useRateLimitFilters.ts`<br>`src/hooks/useRateLimitHits.ts` |
| `type` | `array` | escreve | `supabase/functions/analyze-sentiment/index.ts`<br>`supabase/functions/engagement-insights/index.ts`<br>`supabase/functions/ponto-insights/index.ts` |
| `type` | `auto` | compara | `src/components/evaluation/GenerateEvaluationsDialog.tsx` |
| `type` | `book` | compara | `src/components/pdi/PDIPlanCard.tsx`<br>`src/components/pdi/PDITimeline.tsx` |
| `type` | `boolean` | compara, escreve | `src/components/clima/QuestionInput.tsx`<br>`src/components/clima/SurveyResponseDialog.tsx`<br>`src/pages/Organizacao.tsx` |
| `type` | `break_end` | compara | `src/hooks/ponto/usePonto.ts`<br>`src/lib/ponto/cltCompliance.ts`<br>`src/lib/ponto/history.ts`<br>`src/lib/ponto/workedMinutes.ts` |
| `type` | `break_start` | compara | `src/hooks/ponto/usePonto.ts`<br>`src/lib/ponto/cltCompliance.ts`<br>`src/lib/ponto/history.ts`<br>`src/lib/ponto/workedMinutes.ts` |
| `type` | `button` | escreve | `src/components/pinned/SyncStatusBadge.tsx` |
| `type` | `check_in` | compara | `src/hooks/ponto/usePonto.ts`<br>`src/lib/ponto/cltCompliance.ts`<br>`src/lib/ponto/history.ts`<br>`src/lib/ponto/workedMinutes.ts` |
| `type` | `check_out` | compara | `src/hooks/ponto/usePonto.ts`<br>`src/lib/ponto/cltCompliance.ts`<br>`src/lib/ponto/history.ts`<br>`src/lib/ponto/workedMinutes.ts` |
| `type` | `climate` | escreve | `src/hooks/useActionPlans.ts` |
| `type` | `constructive` | compara | `src/components/feedback/FeedbackCard.tsx` |
| `type` | `date` | compara | `src/components/clima/QuestionInput.tsx`<br>`src/components/clima/SurveyResponseDialog.tsx` |
| `type` | `enps` | compara | `src/components/clima/SurveyResponseDialog.tsx` |
| `type` | `evaluation` | compara, escreve | `src/components/notifications/NotificationsBell.tsx`<br>`src/hooks/useEvaluationDetail.ts` |
| `type` | `feedback` | compara, escreve | `src/components/notifications/NotificationsBell.tsx`<br>`src/components/pdi/PDIPlanCard.tsx`<br>`src/components/pdi/PDITimeline.tsx`<br>`src/hooks/useFeedbacks.ts`<br>`src/hooks/useOpinionChannel.ts`<br>… +2 |
| `type` | `ferias` | escreve | `src/components/ponto/AbsencesCard.tsx` |
| `type` | `function` | escreve | `supabase/functions/analyze-sentiment/index.ts`<br>`supabase/functions/engagement-insights/index.ts`<br>`supabase/functions/ponto-insights/index.ts` |
| `type` | `integer` | escreve | `supabase/functions/engagement-insights/index.ts` |
| `type` | `manager` | compara, escreve | `src/components/evaluation/GenerateEvaluationsDialog.tsx` |
| `type` | `matrix` | compara | `src/components/clima/QuestionInput.tsx`<br>`src/components/clima/SurveyResponseDialog.tsx` |
| `type` | `meeting` | compara | `src/components/pdi/PDIPlanCard.tsx`<br>`src/components/pdi/PDITimeline.tsx` |
| `type` | `mentoring` | compara | `src/components/pdi/PDIPlanCard.tsx`<br>`src/components/pdi/PDITimeline.tsx` |
| `type` | `multiple_choice` | compara | `src/components/clima/SurveyResponseDialog.tsx`<br>`src/hooks/useClimate.ts` |
| `type` | `nps` | compara | `src/components/clima/QuestionInput.tsx` |
| `type` | `number` | compara, escreve | `src/pages/Organizacao.tsx` |
| `type` | `object` | escreve | `supabase/functions/analyze-sentiment/index.ts`<br>`supabase/functions/engagement-insights/index.ts`<br>`supabase/functions/ponto-insights/index.ts` |
| `type` | `objective` | compara | `src/components/notifications/NotificationsBell.tsx` |
| `type` | `one_on_one` | compara, escreve | `src/components/notifications/NotificationsBell.tsx`<br>`src/hooks/useOneOnOneMutations.ts` |
| `type` | `praise` | compara, escreve | `src/components/feedback/FeedbackCard.tsx`<br>`src/components/feedback/FeedbackForm.tsx` |
| `type` | `project` | compara | `src/components/pdi/PDIPlanCard.tsx`<br>`src/components/pdi/PDITimeline.tsx` |
| `type` | `ranking` | compara | `src/components/clima/QuestionInput.tsx` |
| `type` | `scale` | compara | `src/components/clima/SurveyResponseDialog.tsx` |
| `type` | `select` | compara, escreve | `src/pages/Organizacao.tsx` |
| `type` | `self` | compara, escreve | `src/components/evaluation/GenerateEvaluationsDialog.tsx`<br>`src/hooks/evaluations.types.ts`<br>`src/hooks/useEvaluationMutations.ts` |
| `type` | `single_choice` | compara | `src/components/clima/QuestionInput.tsx` |
| `type` | `slider` | compara | `src/components/clima/QuestionInput.tsx` |
| `type` | `spring` | escreve | `src/components/dashboard/FeatureCard.tsx`<br>`src/components/dashboard/KpiCard.tsx`<br>`src/components/dashboard/PinnedShortcuts.tsx`<br>`src/lib/animations.ts` |
| `type` | `string` | compara, escreve | `src/components/audit/rate-limit-hits/constants.ts`<br>`supabase/functions/analyze-sentiment/index.ts`<br>`supabase/functions/engagement-insights/index.ts`<br>`supabase/functions/ponto-insights/index.ts` |
| `type` | `suggestion` | compara | `src/components/feedback/FeedbackCard.tsx` |
| `type` | `system` | escreve, filtra | `src/hooks/ponto/useTimeAdjustments.ts`<br>`supabase/functions/ponto-reminders/index.ts` |
| `type` | `text` | compara | `src/components/clima/SurveyResponseDialog.tsx` |
| `type` | `training` | compara, escreve, filtra | `src/components/notifications/NotificationsBell.tsx`<br>`src/components/pdi/PDIPlanCard.tsx`<br>`src/components/pdi/PDITimeline.tsx`<br>`src/hooks/useTrainings.ts`<br>`supabase/functions/notify-training-deadlines/index.ts` |
| `role` | `Papel` | escreve | `src/lib/auditDiff.ts` |
| `role` | `admin` | compara, escreve, filtra | `src/components/layout/AppSidebar.tsx`<br>`supabase/functions/notify-cron-failures/index.ts`<br>`supabase/functions/notify-training-deadlines/index.ts` |
| `role` | `combobox` | compara | `src/hooks/useHighContrastShortcut.ts` |
| `role` | `searchbox` | compara | `src/hooks/useHighContrastShortcut.ts` |
| `role` | `system` | escreve | `supabase/functions/analyze-sentiment/index.ts`<br>`supabase/functions/engagement-insights/index.ts`<br>`supabase/functions/ponto-insights/index.ts` |
| `role` | `textbox` | compara | `src/hooks/useHighContrastShortcut.ts` |
| `role` | `user` | escreve | `supabase/functions/analyze-sentiment/index.ts`<br>`supabase/functions/engagement-insights/index.ts`<br>`supabase/functions/ponto-insights/index.ts` |
| `opinion_message_status` | `new` | escreve | `src/integrations/supabase/types.ts` |
| `action_plan_status` | `draft` | escreve | `src/integrations/supabase/types.ts` |
| `cycle_status` | `draft` | escreve | `src/integrations/supabase/types.ts` |
| `enrollment_status` | `not_started` | escreve | `src/integrations/supabase/types.ts` |
| `evaluation_status` | `pending` | escreve | `src/integrations/supabase/types.ts` |
| `meeting_status` | `scheduled` | escreve | `src/integrations/supabase/types.ts` |
| `pdi_status` | `draft` | escreve | `src/integrations/supabase/types.ts` |
| `survey_status` | `draft` | escreve | `src/integrations/supabase/types.ts` |
| `perimeter_status` | `inside` | escreve | `src/lib/ponto/buildPontoInsert.ts` |

### E.4 Enums e listas de valores

| Nome | Valores | Onde |
|---|---|---|
| app_role | `admin`, `gestor`, `colaborador` | banco |
| cycle_status | `draft`, `active`, `closed` | banco |
| evaluation_type | `self`, `peer`, `manager`, `subordinate` | banco |
| evaluation_status | `pending`, `in_progress`, `submitted` | banco |
| objective_status | `not_started`, `in_progress`, `at_risk`, `completed`, `cancelled` | banco |
| objective_scope | `individual`, `team`, `company` | banco |
| pdi_status | `draft`, `active`, `completed`, `cancelled` | banco |
| meeting_status | `scheduled`, `completed`, `cancelled` | banco |
| feedback_type | `praise`, `constructive`, `suggestion`, `request` | banco |
| survey_status | `draft`, `active`, `closed` | banco |
| question_type | `scale`, `enps`, `text`, `multiple_choice`, `nps`, `single_choice`, `matrix`, `ranking`, `slider`, `date`, `boolean` | banco |
| training_type | `course`, `trail`, `workshop`, `reading` | banco |
| enrollment_status | `not_started`, `in_progress`, `completed` | banco |
| action_plan_status | `draft`, `active`, `paused`, `completed`, `cancelled` | banco |
| action_plan_priority | `low`, `medium`, `high`, `critical` | banco |
| opinion_message_status | `new`, `in_review`, `answered`, `archived` | banco |
| AnnouncePriority | polite \| assertive | `src/components/a11y/live-announcer-context.ts` |
| ExplainTable | notification_rate_limits \| notification_rate_limit_hits | `src/components/audit/cleanup-diagnostics/format.ts` |
| SortKey | recent \| oldest \| most_hits \| least_hits | `src/components/audit/rate-limit-hits/constants.ts` |
| VALID_PAGE_SIZES | 25, 50, 100 | `src/components/audit/rate-limit-hits/constants.ts` |
| Sentiment | positive \| neutral \| negative \| loading \| error | `src/components/clima/SentimentBadge.tsx` |
| SyncStatus | synced \| syncing \| local_only \| error | `src/components/pinned/SyncStatusBadge.tsx` |
| SyncSource | local \| storage-event \| visibility \| poll \| server \| realtime | `src/components/pinned/SyncStatusBadge.tsx` |
| CycleKind | 90 \| 180 \| 360 | `src/hooks/evaluations.types.ts` |
| ObjectiveScope | individual \| team \| company | `src/hooks/objectives.types.ts` |
| ObjectiveStatus | not_started \| in_progress \| at_risk \| completed \| cancelled | `src/hooks/objectives.types.ts` |
| MeetingStatus | scheduled \| completed \| cancelled | `src/hooks/oneonone.types.ts` |
| PDIActionType | training \| meeting \| book \| project \| mentoring \| feedback \| other | `src/hooks/pdi.types.ts` |
| PDIPriority | low \| medium \| high | `src/hooks/pdi.types.ts` |
| AgendaKind | training \| one_on_one | `src/hooks/useAgenda.ts` |
| AgendaBucket | overdue \| today \| tomorrow \| next_7 \| next_30 \| later | `src/hooks/useAgenda.ts` |
| AppRole | admin \| gestor \| colaborador | `src/hooks/useAuth.tsx` |
| CalibrationStatus | draft \| in_progress \| closed | `src/hooks/useCalibration.ts` |
| CalibrationItemStatus | pending \| discussed \| approved | `src/hooks/useCalibration.ts` |
| CleanupComparisonVerdict | improvement \| regression \| no_change \| insufficient \| inconclusive \| no_marker \| no_job | `src/hooks/useCleanupIndexComparison.ts` |
| SurveyKind | full \| pulse | `src/hooks/useClimate.ts` |
| SurveyRecurrence | none \| weekly \| biweekly \| monthly | `src/hooks/useClimate.ts` |
| GroupDimension | department \| job_title \| location \| manager | `src/hooks/useClimate.ts` |
| FallbackMode | auto \| forced-on \| forced-off | `src/hooks/useDndFallbackDetection.ts` |
| FallbackSource | manual \| error \| no-drop \| sensor-timeout | `src/hooks/useDndFallbackDetection.ts` |
| InsightKind | monthly_summary \| risk_alert \| leadership_score | `src/hooks/useEngagementInsights.ts` |
| RiskLevel | critico \| alto \| medio \| baixo \| sem_amostra | `src/hooks/useEngagementInsights.ts` |
| FeedbackFilter | all \| received \| sent | `src/hooks/useFeedbacks.ts` |
| GeoStatus | idle \| requesting \| granted \| denied \| unavailable \| error | `src/hooks/useGeolocation.ts` |
| OPINION_CATEGORIES | "Ambiente de trabalho", "Liderança", "Processos", "Remuneração", "Carreira", "Saúde e bem-estar", "Outro", | `src/hooks/useOpinionChannel.ts` |
| PIMTable | employee_dependents \| employee_emergency_contacts \| employee_addresses \| employee_documents \| employee_work_experience \| employee_education \| employee_skills \| employee_languages | `src/hooks/usePIM.ts` |
| RateLimitHitsPeriod | all \| 1h \| today \| 7d \| 30d | `src/hooks/useRateLimitHits.ts` |
| RateLimitHitsSortBy | created_at \| hit_count | `src/hooks/useRateLimitHits.ts` |
| RateLimitHitsSortDir | asc \| desc | `src/hooks/useRateLimitHits.ts` |
| AggregatedStatus | connected \| reconnecting \| disconnected \| idle | `src/hooks/useRealtimeStatus.ts` |
| RecentKind | profile \| objective \| feedback \| training \| command | `src/hooks/useRecentSearches.ts` |
| RecognitionVisibility | public \| private | `src/hooks/useRecognition.ts` |
| Criticality | low \| medium \| high \| critical | `src/hooks/useSuccession.ts` |
| RiskLevel | low \| medium \| high | `src/hooks/useSuccession.ts` |
| Readiness | ready_now \| ready_1_2 \| ready_3_5 \| developing | `src/hooks/useSuccession.ts` |
| Theme | light \| dark \| system | `src/hooks/useThemeContext.ts` |
| ResolvedTheme | light \| dark | `src/hooks/useThemeContext.ts` |
| MedicalCertificateStatus | pendente \| validado \| recusado \| cancelado | `src/hooks/atestados/types.ts` |
| MEDICAL_CERTIFICATE_TYPES | "medico", "odontologico", "acompanhamento", "maternidade", "paternidade", "luto", "casamento", "outros", | `src/hooks/atestados/types.ts` |
| PinnedSyncStatus | synced \| syncing \| local_only \| error | `src/hooks/pinned/constants.ts` |
| PinnedSyncSource | local \| storage-event \| visibility \| poll | `src/hooks/pinned/constants.ts` |
| ServerSyncSource | server \| realtime | `src/hooks/pinned/serverSync.ts` |
| ServerSyncStatus | idle \| syncing \| synced \| error | `src/hooks/pinned/serverSync.ts` |
| AbsenceType | ferias \| atestado \| licenca \| folga \| home_office \| outro | `src/hooks/ponto/useAbsences.ts` |
| AbsenceStatus | pendente \| aprovada \| rejeitada \| cancelada | `src/hooks/ponto/useAbsences.ts` |
| ManagerAbsenceFilter | pendente \| aprovada \| rejeitada \| all | `src/hooks/ponto/useManagerAbsences.ts` |
| PontoStatus | outside \| working \| break | `src/hooks/ponto/usePonto.ts` |
| PontoActionType | check_in \| break_start \| break_end \| check_out | `src/hooks/ponto/usePonto.ts` |
| AdjustmentType | check_in \| break_start \| break_end \| check_out | `src/hooks/ponto/useTimeAdjustments.ts` |
| REQUIRED_ENV_VARS | "VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY", | `src/lib/env.ts` |
| LogLevel | silent \| error \| warn \| info \| debug | `src/lib/logger.ts` |
| RealtimePostgresEvent | INSERT \| UPDATE \| DELETE \| * | `src/lib/realtime.ts` |
| RealtimeStatus | SUBSCRIBED \| CHANNEL_ERROR \| TIMED_OUT \| CLOSED | `src/lib/realtime.ts` |
| CircuitState | CLOSED, // Operação normal OPEN, // Falha persistente, bloqueia chamadas HALF_OPEN // Testando se o serviço voltou | `src/lib/resilience.ts` |
| FeedbackTrendKey | praise \| constructive \| suggestion \| request | `src/lib/dashboard/aggregate.ts` |
| MONTH_LABELS | "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez", | `src/lib/dashboard/aggregate.ts` |
| BAR_COLORS | "hsl(270 60% 55%)", "hsl(142 70% 45%)", "hsl(38 92% 50%)", "hsl(210 90% 55%)", "hsl(280 70% 60%)", "hsl(0 84% 60%)", | `src/lib/dashboard/aggregate.ts` |
| CltViolationCode | interjornada_below_11h \| intraday_break_missing \| intraday_break_too_short \| daily_hours_exceeded | `src/lib/ponto/cltCompliance.ts` |
| CltSeverity | warning \| critical | `src/lib/ponto/cltCompliance.ts` |
| CompensationSeverity | ok \| warning \| critical | `src/lib/ponto/compensation.ts` |
| DateRange | all \| 7 \| 30 \| 90 | `src/lib/ponto/history.ts` |
| PerimeterStatus | inside \| outside \| unknown | `src/lib/ponto/history.ts` |
| AdjustmentFilter | all \| pending \| approved \| rejected \| none | `src/lib/ponto/history.ts` |
| SortKey | date \| total \| perimeter | `src/lib/ponto/history.ts` |
| SortDir | asc \| desc | `src/lib/ponto/history.ts` |
| PAGE_SIZE_OPTIONS | 30, 50, 100 | `src/lib/ponto/history.ts` |
| MONTHLY_CSV_HEADER | "Data", "Dia da semana", "Entrada", "Sa\u00edda", "Marca\u00e7\u00f5es", "Minutos trabalhados", "Horas trabalhadas", "Meta (min)", "Saldo (min)", "Feriado", "Aus\u00eancia", "Observa\u00e7\u00e3o", | `src/lib/ponto/monthlyConsolidation.ts` |
| MONTHLY_PDF_HEADER | "Data", "Dia", "Marca\u00e7\u00f5es", "Trabalhado", "Meta", "Saldo", "Observa\u00e7\u00e3o", | `src/lib/ponto/monthlyConsolidation.ts` |
| PerimeterStatus | inside \| outside \| unknown | `src/lib/ponto/perimeter.ts` |
| NotificacoesDateRange | 7d \| 30d \| 90d \| custom \| all | `src/pages/notificacoes/filters.ts` |
| Category | all \| feedback \| oneonone \| evaluation \| other | `src/pages/notificacoes/types.ts` |
| DateRange | 7d \| 30d \| 90d \| custom \| all | `src/pages/notificacoes/types.ts` |
| SortOrder | newest \| oldest | `src/pages/notificacoes/types.ts` |
| ReadFilter | all \| read \| unread | `src/pages/notificacoes-historico/types.ts` |
| StatusKind | subscribed \| reconnecting \| error \| closed \| pending | `src/pages/status/types.ts` |
| CatalogFilter | all \| overdue \| soon \| no_due | `src/pages/treinamentos/types.ts` |
| SummaryTone | primary \| destructive \| warning \| muted | `src/pages/treinamentos-visao-geral/SummaryCard.tsx` |
| AlertBucket | overdue \| today \| soon | `src/pages/treinamentos-visao-geral/types.ts` |

## F. Validações de entrada

### F.1 Schemas Zod

- **surveyFormSchema** (`src/components/clima/SurveyForm.tsx`, z.object, encadeia refine):
  ```ts
  { name: z.string().min(3, "O título deve ter pelo menos 3 caracteres"), description: z.string().optional(), start_date: z.date({ required_error: "Data de início é obrigatória" }), end_date: z.date({ required_error: "Data de término é obrigatória" }), is_anonymous: z.boolean().default(true), survey_kind: z.enum(["full", "pulse"]).default("full"), recurrence: z.enum(["none", "weekly", "biweekly", "monthly"]).default("none"), sample_percent: z.coerce .number({ invalid_type_error: "Informe um percentual entre 1 e 100" }) .int("Use um número inteiro") .min(1, "Mínimo de 1%") .max(100, "Máximo de 100%") .default(100), auto_recur: z.boolean().default(false), }
  ```
  - Regras cruzadas (refine): “A data de término deve ser igual ou posterior ao início.”
- **schema** (`src/components/feedback/FeedbackForm.tsx`, z.object):
  ```ts
  { to_id: z.string().uuid({ message: "Selecione um destinatário" }), type: z.enum(["praise", "constructive", "suggestion", "request"]), message: z.string().trim().min(10, "Mínimo 10 caracteres").max(1000, "Máximo 1000 caracteres"), is_public: z.boolean(), }
  ```
- **oneOnOneFormSchema** (`src/components/oneonone/OneOnOneForm.tsx`, z.object):
  ```ts
  { report_id: z.string().uuid({ message: "Selecione um liderado" }), date: z.date({ required_error: "Selecione uma data" }), time: z.string().regex(/^([01]\d|2[0-3]):?([0-5]\d)$/, { message: "Hora inválida" }), duration: z.coerce.number().min(5), notes: z.string().optional(), }
  ```
- **schema** (`src/components/ponto/NewAdjustmentDialog.tsx`, z.object):
  ```ts
  { date: z.string().min(1, "Informe a data"), time: z.string().min(1, "Informe o horário"), type: z.enum(["check_in", "break_start", "break_end", "check_out"]), reason: z .string() .trim() .min(10, "Descreva a justificativa (mínimo 10 caracteres)") .max(500, "Máximo 500 caracteres"), }
  ```
- **notificationSchema** (`src/hooks/useNotifications.ts`, z.object):
  ```ts
  { userId: z.string().uuid(), type: z.enum(NOTIFICATION_TYPES), title: z.string().trim().min(1).max(200), message: z.string().trim().max(2000).optional().nullable(), link: z.string().trim().max(500).optional().nullable(), }
  ```
- **emailSchema** (`src/pages/Auth.tsx`, z.string):
  ```ts
  
  ```
- **passwordSchema** (`src/pages/Auth.tsx`, z.string):
  ```ts
  
  ```
- **nameSchema** (`src/pages/Auth.tsx`, z.string):
  ```ts
  
  ```
- **passwordSchema** (`src/pages/ResetPassword.tsx`, z.string):
  ```ts
  
  ```

### F.2 react-hook-form (register/rules)

_nenhum item encontrado_

### F.3 Restrições em inputs HTML (required/min/max/pattern)

| Campo | Restrições | Arquivo |
|---|---|---|
| `alert-threshold` | type=number, min=RANGES.threshold.min, max=RANGES.threshold.max | `src/components/audit/SecurityAlertSettingsCard.tsx` |
| `alert-window` | type=number, min=RANGES.windowMinutes.min, max=RANGES.windowMinutes.max | `src/components/audit/SecurityAlertSettingsCard.tsx` |
| `alert-cooldown` | type=number, min=RANGES.cooldownMinutes.min, max=RANGES.cooldownMinutes.max | `src/components/audit/SecurityAlertSettingsCard.tsx` |
| `cs-date` | type=datetime-local | `src/components/calibration/CalibrationSessionForm.tsx` |
| `plan-start` | type=date | `src/components/clima/ActionPlanFormDialog.tsx` |
| `plan-due` | type=date | `src/components/clima/ActionPlanFormDialog.tsx` |
| `delete-confirmation` | type=email | `src/components/configuracoes/DataPrivacyTab.tsx` |
| `mfa-code` | max | `src/components/configuracoes/SecurityTab.tsx` |
| `max-peers` | max, type=number, min=0, max=20, max | `src/components/evaluation/CycleConfigFields.tsx` |
| `id` | type=number, min=0, max=100 | `src/components/evaluation/CycleConfigFields.tsx` |
| `nb-potscore` | type=number, step=0.1, min=0, max=10 | `src/components/nine-box/NineBoxPlacementDialog.tsx` |
| `kr-start` | type=number | `src/components/objectives/KeyResultForm.tsx` |
| `kr-target` | type=number | `src/components/objectives/KeyResultForm.tsx` |
| `abs-start` | type=date | `src/components/ponto/AbsencesCard.tsx` |
| `abs-end` | type=date, min=draft.startDate | `src/components/ponto/AbsencesCard.tsx` |
| `abs-reason` | max | `src/components/ponto/AbsencesCard.tsx` |
| `hol-date` | type=date | `src/components/ponto/HolidaysCard.tsx` |
| `adj-date` | type=date | `src/components/ponto/NewAdjustmentDialog.tsx` |
| `start-time` | disabled=!isAdmin | `src/components/ponto/ShiftConfigCard.tsx` |
| `end-time` | disabled=!isAdmin | `src/components/ponto/ShiftConfigCard.tsx` |
| `work-hours` | type=number, min=1, max=12, step=0.5, disabled=!isAdmin | `src/components/ponto/ShiftConfigCard.tsx` |
| `break-min` | min, type=number, min=0, max=240, step=5, disabled=!isAdmin | `src/components/ponto/ShiftConfigCard.tsx` |
| `comp-window` | type=number, min=1, max=365, step=1, disabled=!isAdmin | `src/components/ponto/ShiftConfigCard.tsx` |
| `comp-max-pos` | max, type=number, min=0, max=500, step=1, max, disabled=!isAdmin | `src/components/ponto/ShiftConfigCard.tsx` |
| `comp-max-neg` | max, type=number, min=0, max=500, step=1, max, disabled=!isAdmin | `src/components/ponto/ShiftConfigCard.tsx` |
| `value-name` | max | `src/components/recognition/CompanyValuesPanel.tsx` |
| `value-desc` | max | `src/components/recognition/CompanyValuesPanel.tsx` |
| `rec-message` | max | `src/components/recognition/RecognitionForm.tsx` |
| `dev-from` | type=date | `src/components/reports/DevDashboardFilters.tsx` |
| `dev-to` | type=date | `src/components/reports/DevDashboardFilters.tsx` |
| `sc-position` | type=number, min=0 | `src/components/succession/SuccessionCandidateForm.tsx` |
| `enrollment-notify` | type=number, min=1, max=30 | `src/components/trainings/EnrollmentProgressDialog.tsx` |
| `training-hours` | type=number, min=0, step=0.5 | `src/components/trainings/TrainingForm.tsx` |
| `training-notify` | type=number, min=1, max=30 | `src/components/trainings/TrainingForm.tsx` |
| `login-email` | type=email, required | `src/pages/Auth.tsx` |
| `login-password` | type=password, required | `src/pages/Auth.tsx` |
| `signup-name` | required | `src/pages/Auth.tsx` |
| `signup-email` | type=email, required | `src/pages/Auth.tsx` |
| `signup-password` | type=password, required | `src/pages/Auth.tsx` |
| `forgot-email` | type=email, required | `src/pages/Auth.tsx` |
| `full_name` | required | `src/pages/MeuPerfil.tsx` |
| `birth_date` | type=date | `src/pages/MeuPerfil.tsx` |
| `full_name` | required | `src/pages/MeuPerfil.tsx` |
| `relationship` | required | `src/pages/MeuPerfil.tsx` |
| `phone_primary` | required | `src/pages/MeuPerfil.tsx` |
| `email` | type=email | `src/pages/MeuPerfil.tsx` |
| `country` | required | `src/pages/MeuPerfil.tsx` |
| `street` | required | `src/pages/MeuPerfil.tsx` |
| `city` | required | `src/pages/MeuPerfil.tsx` |
| `doc_number` | required | `src/pages/MeuPerfil.tsx` |
| `issue_date` | type=date | `src/pages/MeuPerfil.tsx` |
| `expiry_date` | type=date | `src/pages/MeuPerfil.tsx` |
| `company` | required | `src/pages/MeuPerfil.tsx` |
| `job_title` | required | `src/pages/MeuPerfil.tsx` |
| `start_date` | type=date, required | `src/pages/MeuPerfil.tsx` |
| `end_date` | type=date, disabled=isCurrent | `src/pages/MeuPerfil.tsx` |
| `institution` | required | `src/pages/MeuPerfil.tsx` |
| `course` | required | `src/pages/MeuPerfil.tsx` |
| `start_year` | type=number, min=1950, max=2100 | `src/pages/MeuPerfil.tsx` |
| `end_year` | type=number, min=1950, max=2100 | `src/pages/MeuPerfil.tsx` |
| `years_of_experience` | type=number, step=0.5, min=0 | `src/pages/MeuPerfil.tsx` |
| `new-password` | type=password, required | `src/pages/ResetPassword.tsx` |
| `confirm-password` | type=password, required | `src/pages/ResetPassword.tsx` |
| `mc-inicio` | type=date | `src/pages/atestados/MyCertificatesTab.tsx` |
| `mc-dias` | type=number, min=1, max=MEDICAL_CERTIFICATE_MAX_DAYS | `src/pages/atestados/MyCertificatesTab.tsx` |
| `mc-file` | accept=MEDICAL_CERTIFICATE_ACCEPT | `src/pages/atestados/MyCertificatesTab.tsx` |
| `mc-cid` | max | `src/pages/atestados/MyCertificatesTab.tsx` |
| `mc-crm` | max | `src/pages/atestados/MyCertificatesTab.tsx` |
| `mc-medico` | max | `src/pages/atestados/MyCertificatesTab.tsx` |
| `mc-obs` | max | `src/pages/atestados/MyCertificatesTab.tsx` |
| `path-points` | type=number, min=0 | `src/pages/treinamentos/PathFormDialog.tsx` |

## G. Fórmulas e derivações (como valores são calculados)

### G.1 Colunas calculadas no banco

_nenhum item encontrado_

### G.2 Views (consultas derivadas)

| View | SELECT |
|---|---|
| `public_profiles` | `SELECT id, full_name, job_title, department, avatar_url, manager_id, created_at, updated_at FROM public.profiles` |
| `v_headcount_por_departamento` | `SELECT COALESCE(d.name, p.department, 'Sem departamento') AS departamento, COUNT(p.id)::int AS total_colaboradores FROM public.profiles p LEFT JOIN public.departments d ON d.id = p.department_id GROUP BY 1 ORDER BY 2 DESC` |
| `v_ausencias_mensal` | `SELECT date_trunc('month', a.start_date)::date AS mes, COALESCE(lt.name, a.type, 'Não classificado') AS tipo, a.status, COUNT(*)::int AS total_solicitacoes, COALESCE(SUM((a.end_date - a.start_date) + 1), 0)::int AS total_dias FROM public.absences a LEFT JOIN public.leave_types lt ON lt.id = a.leave_ …` |
| `v_ausencias_por_status` | `SELECT status, COUNT(*)::int AS total FROM public.absences GROUP BY status ORDER BY total DESC` |
| `v_ausencias_por_colaborador` | `SELECT p.id AS colaborador_id, p.full_name AS colaborador, d.name AS departamento, COUNT(a.id) FILTER (WHERE a.status = 'approved') AS ausencias_aprovadas, COUNT(a.id) FILTER (WHERE a.status = 'pending') AS ausencias_pendentes, COUNT(a.id) FILTER (WHERE a.status = 'rejected') AS ausencias_rejeitadas …` |
| `v_treinamentos_por_status` | `SELECT t.id AS treinamento_id, t.title AS treinamento, t.type AS tipo, COUNT(e.id) AS total_matriculas, COUNT(e.id) FILTER (WHERE e.status = 'completed') AS concluidas, COUNT(e.id) FILTER (WHERE e.status = 'in_progress') AS em_andamento, COUNT(e.id) FILTER (WHERE e.status = 'not_started') AS nao_ini …` |
| `v_okr_progresso` | `SELECT o.id AS objetivo_id, o.title AS objetivo, p.full_name AS dono, o.scope AS escopo, o.team AS time, o.period AS periodo, o.status, o.progress AS progresso_objetivo, COUNT(kr.id) AS total_key_results, COUNT(kr.id) FILTER (WHERE kr.progress >= 100) AS krs_concluidos, COALESCE(ROUND(AVG(kr.progres …` |
| `v_avaliacoes_por_ciclo` | `SELECT c.id AS cycle_id, c.name AS ciclo, c.status::text AS ciclo_status, c.start_date, c.end_date, COUNT(e.id) AS total_avaliacoes, COUNT(*) FILTER (WHERE e.status = 'pending') AS pendentes, COUNT(*) FILTER (WHERE e.status = 'in_progress') AS em_andamento, COUNT(*) FILTER (WHERE e.status = 'submitt …` |
| `v_feedbacks_por_periodo` | `SELECT date_trunc('month', f.created_at)::date AS periodo, to_char(date_trunc('month', f.created_at), 'YYYY-MM') AS mes, COUNT(*) AS total_feedbacks, COUNT(*) FILTER (WHERE f.type = 'praise') AS elogios, COUNT(*) FILTER (WHERE f.type = 'constructive') AS construtivos, COUNT(*) FILTER (WHERE f.type = …` |
| `v_clima_por_pesquisa` | `SELECT s.id AS survey_id, s.name AS pesquisa, s.status::text AS status, s.start_date, s.end_date, s.is_anonymous AS anonima, (SELECT COUNT(*) FROM public.survey_participants sp WHERE sp.survey_id = s.id) AS convidados, (SELECT COUNT(DISTINCT r.user_id) FROM public.survey_responses r WHERE r.survey_i …` |
| `v_pdi_progresso` | `SELECT p.id AS plan_id, pr.full_name AS colaborador, pr.email AS email, p.title AS plano, p.focus_area AS foco, p.status::text AS status, p.start_date, p.end_date, p.progress AS progresso_registrado, COUNT(a.id) AS total_acoes, COUNT(*) FILTER (WHERE a.completed = true) AS acoes_concluidas, COUNT(*) …` |
| `v_one_on_ones_por_gestor` | `SELECT o.manager_id, mp.full_name AS gestor_nome, COUNT(DISTINCT o.report_id) AS liderados_com_1on1, COUNT(*) AS total_reunioes, COUNT(*) FILTER (WHERE o.status = 'completed') AS realizadas, COUNT(*) FILTER (WHERE o.status = 'scheduled') AS agendadas, COUNT(*) FILTER (WHERE o.status = 'cancelled') A …` |
| `v_recrutamento_pipeline` | `SELECT v.id AS vacancy_id, v.title AS vaga, v.status AS status_vaga, d.name AS departamento, l.name AS localidade, v.vacancies_count AS posicoes, v.published_at, v.closes_at, COUNT(a.id) AS total_candidaturas, COUNT(*) FILTER (WHERE a.stage = 'applied') AS aplicados, COUNT(*) FILTER (WHERE a.stage = …` |
| `v_onboarding_progresso` | `SELECT eo.id AS onboarding_id, eo.user_id, p.full_name AS colaborador, p.email AS colaborador_email, p.department AS departamento, eo.process_type, eo.status, eo.start_date, eo.target_end_date, eo.completed_at, eo.buddy_id, pb.full_name AS buddy, eo.checklist_id, oc.name AS checklist_nome, COALESCE( …` |
| `v_ativos_por_colaborador` | `SELECT p.id AS user_id, p.full_name, p.email, p.department, COUNT(*)::int AS total_ativos, COALESCE(SUM(a.purchase_price), 0)::numeric(14,2) AS valor_total, COUNT(*) FILTER (WHERE a.status = 'maintenance')::int AS em_manutencao, COUNT(*) FILTER (WHERE a.warranty_until IS NOT NULL AND a.warranty_unti …` |
| `v_ponto_horas_trabalhadas` | `WITH ordered AS ( SELECT te.user_id, te.type, te.entry_at, (te.entry_at AT TIME ZONE 'America/Sao_Paulo')::date AS local_date, LAG(te.type) OVER (PARTITION BY te.user_id ORDER BY te.entry_at) AS prev_type FROM public.time_entries te ), clean AS ( SELECT user_id, type, entry_at, local_date FROM order …` |
| `v_ajustes_ponto_por_status` | `WITH base AS ( SELECT ta.user_id, p.full_name AS colaborador, p.email, date_trunc('month', ta.requested_at)::date AS mes, ta.status, ta.reviewed_at, EXTRACT(EPOCH FROM (ta.reviewed_at - ta.requested_at))/3600.0 AS horas_ate_revisao FROM public.time_adjustments ta LEFT JOIN public.profiles p ON p.id …` |
| `v_ausencias_calendar` | `WITH expanded AS ( SELECT a.id AS absence_id, a.user_id, p.full_name, COALESCE(p.department, 'Sem departamento') AS department, a.type, a.status, a.leave_type_id, lt.code AS leave_type_code, lt.name AS leave_type_name, COALESCE(lt.color, '#64748b') AS color, COALESCE(lt.is_paid, true) AS is_paid, a. …` |
| `v_treinamentos_conclusao_por_area` | `WITH base AS ( SELECT COALESCE(NULLIF(TRIM(p.department), ''), d.name, 'Sem departamento') AS departamento, te.status, te.progress, te.completed_at, te.enrolled_at, t.due_date, te.user_id, te.training_id FROM public.training_enrollments te JOIN public.trainings t ON t.id = te.training_id LEFT JOIN p …` |

### G.3 Funções de cálculo/decisão no código

- **computeDelta(current: number, previous: number)** — `src/components/audit/JobHistoryView.tsx`
  ```
  if (previous <= 0 || !isFinite(previous)) return { pct: null, direction: "flat" }; const pct = ((current - previous) / previous) * 100; const direction = Math.abs(pct) < 1 ? "flat" : pct > 0 ? "up" : "down"; return { pct, direction };
  ```
- **computeStats(rows: typeof allEntries)** — `src/components/audit/JobHistoryView.tsx`
  ```
  const total = rows.length; const succeeded = rows.filter((e) => e.status === "succeeded").length; const succeededPct = total > 0 ? (succeeded / total) * 100 : 0; const durations = rows.map((e) => e.duration_s).filter((d): d is number => d != null); const avg = durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : 0; const p95 = percentile([...durations].sort((a, b) => a - b), 95); return { total, succeededPct, avg, p95, hasDurations: durations.length > 0 };
  ```
- **computeChecks(topRecipient: ReturnType<typeof useRateLimitHitsSummary>["topRecipient"])** — `src/components/audit/RateLimitHitsSummaryCard.tsx`
  ```
  if (!topRecipient) { return [ { id: "recipient-id", label: "Recipient ID presente", status: "na", detail: "sem topRecipient" }, { id: "profile-join", label: "Join com profiles encontrou registro", status: "na", detail: "sem topRecipient" }, { id: "friendly-name", label: "Nome amigável disponível", status: "na", detail: "sem topRecipient" }, { id: "uuid-fallback", label: "Fallback de UUID truncado em uso", status: "na", detail: "sem topRecipient" }, ]; } const hasId = !!topRecipient.recipient_id; …
  ```
- **ValidationChecklist({ topRecipient, }: { topRecipient: ReturnType<typeof useRateLimitHitsSummary>["topRecipient"]; })** — `src/components/audit/RateLimitHitsSummaryCard.tsx`
  ```
  const checks = useMemo(() => computeChecks(topRecipient), [topRecipient]); const okCount = checks.filter((c) => c.status === "ok").length; return ( <details className="mt-4 rounded-lg border border-border/60 bg-muted/20 px-3 py-2"> <summary className="cursor-pointer text-sm font-medium text-muted-foreground select-none flex items-center justify-between gap-2"> <span>Diagnóstico do join com profiles</span> <span className="text-xs font-mono"> ({okCount}/{checks.length} ok) </span> </summary> <div …
  ```
- **validate(values: typeof DEFAULTS)** — `src/components/audit/SecurityAlertSettingsCard.tsx`
  ```
  const errs: Partial<Record<keyof typeof DEFAULTS, string>> = {}; if ( !Number.isInteger(values.threshold) || values.threshold < RANGES.threshold.min || values.threshold > RANGES.threshold.max ) { errs.threshold = `Valor entre ${RANGES.threshold.min} e ${RANGES.threshold.max}.`; } if ( !Number.isInteger(values.windowMinutes) || values.windowMinutes < RANGES.windowMinutes.min || values.windowMinutes > RANGES.windowMinutes.max ) { errs.windowMinutes = `Valor entre ${RANGES.windowMinutes.min} e ${RA …
  ```
- **validateRLFilters(raw: unknown)** — `src/components/audit/rate-limit-hits/constants.ts`
  ```
  if (!raw || typeof raw !== "object") return null; const r = raw as Record<string, unknown>; const periodOk = (VALID_PERIODS as string[]).includes(r.period as string) ? (r.period as RateLimitHitsPeriod) : "all"; return { searchInput: typeof r.searchInput === "string" ? r.searchInput : "", period: periodOk, type: typeof r.type === "string" ? r.type : "all", sinceOverride: typeof r.sinceOverride === "string" ? r.sinceOverride : null, };
  ```
- **FeedbackCharts({ feedbacks: feedbacksProp, userId }: Props)** — `src/components/charts/FeedbackCharts.tsx`
  ```
  const feedbacks = Array.isArray(feedbacksProp) ? feedbacksProp : []; const byType = useMemo(() => { const map: Record<string, number> = { praise: 0, constructive: 0, suggestion: 0, request: 0 }; feedbacks.forEach((f) => { map[f.type] = (map[f.type] || 0) + 1; }); return Object.entries(map).map(([type, count]) => ({ tipo: TYPE_LABEL[type], total: count, fill: TYPE_COLORS[type], })); }, [feedbacks]); const weekly = useMemo(() => { // Last 8 weeks const now = new Date(); const weeks: { label: strin …
  ```
- **FeedbackTrendChart({ data }: Props = {})** — `src/components/charts/FeedbackTrendChart.tsx`
  ```
  const chartData = data && data.length > 0 ? data : FALLBACK; return ( <ChartContainer config={chartConfig} className="aspect-auto h-[300px] w-full"> <ResponsiveContainer width="100%" height="100%" debounce={100}> <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}> <defs> <linearGradient id="colorPraise" x1="0" y1="0" x2="0" y2="1"> <stop offset="5%" stopColor="var(--color-praise)" stopOpacity={0.3} /> <stop offset="95%" stopColor="var(--color-praise)" stopOpacity={0} …
  ```
- **scoreClass(score: number | null)** — `src/components/clima/FactorsHeatmap.tsx`
  ```
  if (score === null) return "bg-muted text-muted-foreground"; if (score >= 4.5) return "bg-success/30 text-foreground"; if (score >= 4) return "bg-success/20 text-foreground"; if (score >= 3.5) return "bg-warning/20 text-foreground"; if (score >= 3) return "bg-warning/30 text-foreground"; return "bg-destructive/25 text-foreground";
  ```
- **scoreClass(score: number | null)** — `src/components/clima/HeatmapTab.tsx`
  ```
  if (score === null) return "bg-muted text-muted-foreground"; if (score >= 4.5) return "bg-success/30 text-foreground"; if (score >= 4) return "bg-success/20 text-foreground"; if (score >= 3.5) return "bg-warning/20 text-foreground"; if (score >= 3) return "bg-warning/30 text-foreground"; return "bg-destructive/25 text-foreground";
  ```
- **ConvertDialog({ message, onClose, }: { message: OpinionMessage; onClose: ()** — `src/components/clima/OpinionChannelTab.tsx`
  ```
  void;
  ```
- **RankingInput({ questionId, choices, value, onChange }: RankingProps)** — `src/components/clima/QuestionInput.tsx`
  ```
  const answered = value?.options_value ?? []; const [fallback, setFallback] = useState<string[]>([]); const order = answered.length ? answered : fallback.length ? fallback : choices; const move = (index: number, delta: number) => { const target = index + delta; if (target < 0 || target >= order.length) return; const next = [...order]; [next[index], next[target]] = [next[target], next[index]]; setFallback(next); onChange({ options_value: next }); }; return ( <ol className="space-y-2"> {order.map(( …
  ```
- **GenerateEvaluationsDialog({ cycleId, cycleName, open, onOpenChange, onGenerate, }: Props)** — `src/components/evaluation/GenerateEvaluationsDialog.tsx`
  ```
  const [profiles, setProfiles] = useState<Profile[]>([]); const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set()); const [search, setSearch] = useState(""); const [loading, setLoading] = useState(false); const [submitting, setSubmitting] = useState(false); const [type, setType] = useState<"self" | "manager" | "auto">("auto"); const { generateAssignments } = useCycleConfig(cycleId); useEffect(() => { if (open) { setLoading(true); (async () => { const { data } = await supabase .from( …
  ```
- **FeedbackCard({ feedback, onReact, }: { feedback: FeedbackWithRelations; onReact: (id: string)** — `src/components/feedback/FeedbackCard.tsx`
  ```
  void;
  ```
- **FeedbackForm({ onSent }: { onSent?: ()** — `src/components/feedback/FeedbackForm.tsx`
  ```
  void }) {
  ```
- **score(s: RealtimeChannelStatus)** — `src/components/layout/RealtimeStatusDot.tsx`
  ```
  
  ```
- **validatePrefs(raw: unknown)** — `src/components/oneonone/AgendaView.tsx`
  ```
  if (!raw || typeof raw !== "object") return null; const m = (raw as { mode?: unknown }).mode; if (m === "day" || m === "week") return { mode: m }; return null;
  ```
- **validateFilters(raw: unknown)** — `src/components/ponto/CompensationAlertsHistoryCard.tsx`
  ```
  if (!raw || typeof raw !== "object") return null; const r = raw as Partial<FiltersState>; const severity = SEVERITIES.includes(r.severity as SeverityFilter) ? (r.severity as SeverityFilter) : "all"; const period = PERIODS.includes(r.period as PeriodFilter) ? (r.period as PeriodFilter) : "7d"; const selectedDay = typeof r.selectedDay === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.selectedDay) ? r.selectedDay : null; return { severity, period, selectedDay };
  ```
- **validatePrefs(raw: unknown)** — `src/components/ponto/PontoHistoryTable.tsx`
  ```
  if (!raw || typeof raw !== "object") return null; const r = raw as Record<string, unknown>; const { filter: f, adjustment: a, sortKey: sk, sortDir: sd, pageSize: ps, dateRange: dr } = r; const validF = f === "all" || f === "inside" || f === "outside" || f === "unknown"; const validA = a === undefined || a === "all" || a === "pending" || a === "approved" || a === "rejected" || a === "none"; const validSk = sk === undefined || sk === "date" || sk === "total" || sk === "perimeter"; const validSd = …
  ```
- **validateStored(raw: unknown)** — `src/components/reports/DevDashboardFilters.tsx`
  ```
  if (!raw || typeof raw !== "object") return null; const r = raw as Record<string, unknown>; if (typeof r.period !== "string") return null; return { period: r.period, from: typeof r.from === "string" ? r.from : "", to: typeof r.to === "string" ? r.to : "", department: typeof r.department === "string" ? r.department : "", ownerId: typeof r.ownerId === "string" ? r.ownerId : "", };
  ```
- **computeRange(period: string, from: string, to: string)** — `src/components/reports/DevDashboardFilters.tsx`
  ```
  from: string; to: string
  ```
- **computeTaskProgress(tasks: ActionPlanTask[])** — `src/hooks/useActionPlans.ts`
  ```
  const total = tasks.length; const done = tasks.reduce((acc, t) => acc + (t.completed ? 1 : 0), 0); return { total, done, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
  ```
- **invalidate()** — `src/hooks/useDashboard.ts`
  ```
  if (timer) clearTimeout(timer); timer = setTimeout(() => { timer = null; qc.invalidateQueries({ queryKey: dashboardKeys.all }); }, REALTIME_INVALIDATE_DELAY_MS);
  ```
- **validate(data: unknown)** — `src/hooks/useDndFallbackDetection.ts`
  ```
  if (!data || typeof data !== "object") return null; const d = data as Partial<PersistedShape>; if (d.mode !== "auto" && d.mode !== "forced-on" && d.mode !== "forced-off") return null; return { mode: d.mode, source: (d.source ?? null) as FallbackSource };
  ```
- **computeActive(mode: FallbackMode, autoTriggered: boolean)** — `src/hooks/useDndFallbackDetection.ts`
  ```
  if (mode === "forced-on") return true; if (mode === "forced-off") return false; return autoTriggered;
  ```
- **toScore(raw: unknown)** — `src/hooks/useEngagement.ts`
  ```
  n: number; score: number | null; suppressed: boolean
  ```
- **invalidate()** — `src/hooks/useEvaluationsList.ts`
  ```
  qc.invalidateQueries({ queryKey: evaluationKeys.all });
  ```
- **fetchFeedbacks()** — `src/hooks/useFeedbacks.ts`
  ```
  const { data, error } = await supabase .from("feedbacks") .select( `id, message, type, is_public, created_at, from_id, to_id, from:profiles!feedbacks_from_id_fkey(id, full_name, avatar_url, job_title), to:profiles!feedbacks_to_id_fkey(id, full_name, avatar_url, job_title), reactions:feedback_reactions(id, emoji, user_id)`, ) .order("created_at", { ascending: false }) .limit(200); if (error) throw error; return (data as RawFeedbackRow[] | null)?.map(mapRow) ?? [];
  ```
- **invalidate()** — `src/hooks/useFeedbacks.ts`
  ```
  qc.invalidateQueries({ queryKey: feedbackKeys.list() });
  ```
- **invalidate()** — `src/hooks/useObjectivesList.ts`
  ```
  qc.invalidateQueries({ queryKey: objectiveKeys.all });
  ```
- **invalidate()** — `src/hooks/useOneOnOnesList.ts`
  ```
  qc.invalidateQueries({ queryKey: oneOnOneKeys.all });
  ```
- **invalidate()** — `src/hooks/useOpinionChannel.ts`
  ```
  queryClient.invalidateQueries({ queryKey: opinionChannelKeys.all });
  ```
- **invalidate()** — `src/hooks/usePDIList.ts`
  ```
  qc.invalidateQueries({ queryKey: pdiKeys.all });
  ```
- **computeSnapshot()** — `src/hooks/useRealtimeStatus.ts`
  ```
  if (channels.size === 0) return "idle"; let hasError = false; for (const s of channels.values()) { if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") hasError = true; if (s === "SUBSCRIBED" && !hasError) continue; } if (hasError) return "reconnecting"; // all SUBSCRIBED for (const s of channels.values()) { if (s !== "SUBSCRIBED") return "disconnected"; } return "connected";
  ```
- **validateRecentArray(data: unknown)** — `src/hooks/useRecentSearches.ts`
  ```
  if (!Array.isArray(data)) return null; return data.filter( (it): it is RecentItem => it && typeof it.id === "string" && typeof it.kind === "string" && typeof it.label === "string" && typeof it.path === "string" && typeof it.ts === "number", );
  ```
- **fetchFeed(filters: RecognitionFilters, userId: string,)** — `src/hooks/useRecognition.ts`
  ```
  let query = supabase .from("recognitions") .select( "id, sender_id, receiver_id, value_id, message, points, visibility, created_at", ) .order("created_at", { ascending: false }) .limit(FEED_LIMIT); if (filters.scope === "received") query = query.eq("receiver_id", userId); if (filters.scope === "sent") query = query.eq("sender_id", userId); if (filters.valueId) query = query.eq("value_id", filters.valueId); const { data, error } = await query; if (error) throw new Error(error.message); const rows …
  ```
- **validateMedicalCertificateFile(file: { name: string; type: string; size: number; })** — `src/hooks/atestados/types.ts`
  ```
  if (!file.name?.trim()) return "Escolha o arquivo do atestado."; if (!ALLOWED_MIME.includes(file.type)) { return "Formato não aceito. Envie foto (JPG, PNG, WEBP) ou PDF."; } if (file.size <= 0) return "O arquivo está vazio."; if (file.size > MEDICAL_CERTIFICATE_MAX_BYTES) { return "Arquivo acima de 5 MB. Tire uma foto menor ou envie um PDF reduzido."; } return null;
  ```
- **validatePinnedArray(data: unknown)** — `src/hooks/pinned/storage.ts`
  ```
  if (!Array.isArray(data)) return null; const filtered = data.filter( (it): it is RecentItem => it && typeof it.id === "string" && typeof it.kind === "string" && typeof it.label === "string" && typeof it.path === "string" && typeof it.ts === "number", ); if (import.meta.env.DEV && filtered.length !== data.length) { // eslint-disable-next-line no-console console.warn( `[pinned] discarded ${data.length - filtered.length} invalid entrie(s) of ${data.length}`, ); } return filtered;
  ```
- **generateBatchId()** — `src/hooks/pinned/storage.ts`
  ```
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") { return crypto.randomUUID(); } return `batch-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  ```
- **computeKRProgress(kr: KeyResult)** — `src/lib/okr.ts`
  ```
  const total = kr.target_value - kr.start_value; if (total === 0) return 100; const current = kr.current_value - kr.start_value; const progress = (current / total) * 100; return Math.min(Math.max(progress, 0), 100);
  ```
- **computeObjectiveProgress(krs: KeyResult[])** — `src/lib/okr.ts`
  ```
  if (krs.length === 0) return 0; const sum = krs.reduce((acc, kr) => acc + computeKRProgress(kr), 0); return Math.round(sum / krs.length);
  ```
- **computeDelay(attempt: number)** — `src/lib/realtime.ts`
  ```
  const base = Math.min(MAX_DELAY_MS, BASE_DELAY_MS * 2 ** attempt); const jitterFactor = 0.8 + Math.random() * 0.4; // ±20% return Math.round(base * jitterFactor);
  ```
- **validateSavedSurveyDates(saved: SurveyDateInputs,)** — `src/lib/surveyDates.ts`
  ```
  const startDate = parseLocalDate(saved.start_date) ?? undefined; const endDate = parseLocalDate(saved.end_date) ?? undefined; return compareSurveyDates(saved, { startDate, endDate });
  ```
- **calculateEnps(values: number[])** — `src/lib/dashboard/aggregate.ts`
  ```
  const clean = values.filter((v) => v !== null && v !== undefined && !Number.isNaN(v)); if (clean.length === 0) return null; const promoters = clean.filter((v) => v >= 9).length; const detractors = clean.filter((v) => v <= 6).length; return Math.round(((promoters - detractors) / clean.length) * 100);
  ```
- **computeDateWindow(dateRange: DateRange)** — `src/lib/ponto/history.ts`
  ```
  if (dateRange === "all") return null; const days = Number(dateRange); const today = new Date(); today.setHours(0, 0, 0, 0); const currStart = new Date(today); currStart.setDate(currStart.getDate() - (days - 1)); const prevEnd = new Date(currStart); prevEnd.setDate(prevEnd.getDate() - 1); const prevStart = new Date(prevEnd); prevStart.setDate(prevStart.getDate() - (days - 1)); return { days, currStartKey: toDateKey(currStart), currEndKey: toDateKey(today), prevStartKey: toDateKey(prevStart), prev …
  ```
- **computeTotals(rows: DayRow[], adjustmentsByDay: Map<string, AdjustmentSummary>,)** — `src/lib/ponto/history.ts`
  ```
  let totalMinutes = 0; let daysWithWork = 0; let daysOutside = 0; let daysInside = 0; let daysUnknown = 0; let pendingAdjustments = 0; for (const r of rows) { if (r.totalMinutes > 0) { totalMinutes += r.totalMinutes; daysWithWork += 1; } const p = r.perimeter ?? "unknown"; if (p === "inside") daysInside += 1; else if (p === "outside") daysOutside += 1; else daysUnknown += 1; const adj = adjustmentsByDay.get(r.dateKey); if (adj) pendingAdjustments += adj.pending; } const avgMinutes = daysWithWork …
  ```
- **computePreviousTotals(rows: DayRow[], dateWindow: DateWindow | null, filter: PerimeterFilter, adjFilter: AdjustmentFilter, adjustmentsByDay: M)** — `src/lib/ponto/history.ts`
  ```
  if (!dateWindow) return null; const { prevStartKey, prevEndKey } = dateWindow; let totalMinutes = 0; let daysWithWork = 0; let daysOutside = 0; let pendingAdjustments = 0; for (const r of rows) { if (r.dateKey < prevStartKey || r.dateKey > prevEndKey) continue; if (filter !== "all" && (r.perimeter ?? "unknown") !== filter) continue; if (adjFilter !== "all") { const adj = adjustmentsByDay.get(r.dateKey); if (adjFilter === "none") { if (adj) continue; } else if (!adj || adj[adjFilter] <= 0) contin …
  ```
- **invalidateAll()** — `src/pages/AdminFeatureFlags.tsx`
  ```
  qc.invalidateQueries({ queryKey: QUERY_KEY }); qc.invalidateQueries({ queryKey: HOOK_QUERY_KEY });
  ```
- **FeedList({ feedbacks, loading, onReact, }: { feedbacks: FeedbackWithRelations[]; loading: boolean; onReact: (id: string)** — `src/pages/Feedback.tsx`
  ```
  void;
  ```
- **Feedback()** — `src/pages/Feedback.tsx`
  ```
  const { user } = useAuth(); const { feedbacks: allFeedbacks, loading, toggleReaction } = useFeedbacksList("all"); const [searchParams, setSearchParams] = useSearchParams(); useHighlightFromQuery(["id", "highlight"]); // ?action=new → scroll the embedded FeedbackForm into view + focus first field useEffect(() => { if (searchParams.get("action") !== "new") return; const id = window.requestAnimationFrame(() => { const card = document.getElementById("feedback-form-card"); if (card) { card.scrollInto …
  ```
- **validateTab(raw: unknown)** — `src/pages/PDIEmployee.tsx`
  ```
  tab: TabKey
  ```
- **RankingAprendizagemTab()** — `src/pages/treinamentos/RankingAprendizagemTab.tsx`
  ```
  const { rows, loading, error } = useLearningLeaderboard(15); if (loading) { return ( <div className="space-y-2"> {Array.from({ length: 5 }).map((_, i) => ( <Skeleton key={i} className="h-14 w-full" /> ))} </div> ); } if (error) { return ( <div className="py-12 text-center text-muted-foreground" role="alert"> <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-destructive opacity-70" aria-hidden /> <p className="text-sm text-destructive">Não foi possível carregar o ranking.</p> <p className="mt …
  ```

### G.4 Percentuais e multiplicadores no código

| Trecho | Arquivo |
|---|---|
| `const p95Idx = Math.min(durations.length - 1, Math.floor(durations.length * 0.95));` | `src/components/audit/CleanupRecentDurationCard.tsx` |
| `transition={{ delay: idx * 0.1 }}` | `src/components/clima/DimensionsTab.tsx` |
| `transition={{ duration: 1, delay: idx * 0.1, ease: "easeOut" }}` | `src/components/clima/DimensionsTab.tsx` |
| `transition={{ delay: Math.min(idx * 0.05, 0.3) }}` | `src/components/clima/PillarsTab.tsx` |
| `transition={{ delay: idx * 0.05 }}` | `src/components/dashboard/ActivityList.tsx` |
| `transition={{ delay: idx * 0.05 }}` | `src/components/dashboard/FeatureCard.tsx` |
| `/** Score de liderança por gestor (50% clima, 30% 1:1, 20% feedbacks). */` | `src/hooks/useEngagementInsights.ts` |
| `const jitterFactor = 0.8 + Math.random() * 0.4; // ±20%` | `src/lib/realtime.ts` |
| `* fica encapsulado em um único ponto, mantendo a assinatura pública 100% tipada.` | `src/lib/typedRpc.ts` |
| `* - Fim de semana: meta = 0. Horas trabalhadas contam 100% como positivo.` | `src/lib/ponto/hoursBank.ts` |
| `* Retorna a distância em metros. Precisão suficiente para geofencing (< 1%` | `src/lib/ponto/perimeter.ts` |

## H. Parâmetros de negócio (constantes, prazos, limites)

### H.1 Constantes

| Constante | Valor | Arquivo |
|---|---|---|
| `WEEK_MS` | `7` | `src/components/audit/AnalyzeHotTablesCard.tsx` |
| `STALE_MS` | `8` | `src/components/audit/AnalyzeHotTablesCard.tsx` |
| `NOTIFY_USER_RATE_LIMIT` | `20` | `src/components/audit/RateLimitHitsTab.tsx` |
| `PAGE_SIZE` | `25` | `src/components/audit/SecurityAuditActorDialog.tsx` |
| `TOTAL_WARN_MS` | `1` | `src/components/audit/SlowQueriesCard.tsx` |
| `MEAN_WARN_MS` | `100` | `src/components/audit/SlowQueriesCard.tsx` |
| `DEFAULT_PAGE_SIZE` | `25` | `src/components/audit/rate-limit-hits/constants.ts` |
| `MIN_VERTICES` | `3` | `src/components/charts/PerformanceRadarChart.tsx` |
| `PAGE_SIZE` | `10` | `src/components/clima/CommentsTab.tsx` |
| `MAX` | `4000` | `src/components/clima/OpinionComposeForm.tsx` |
| `MAX_AVATAR_BYTES` | `2` | `src/components/configuracoes/ProfileTab.tsx` |
| `UNDO_DURATION_MS` | `8000` | `src/components/filters/ClearFiltersAction.tsx` |
| `AGENDA_FIRST_HOUR` | `8` | `src/components/oneonone/AgendaWeekGrid.tsx` |
| `AGENDA_LAST_HOUR` | `20` | `src/components/oneonone/AgendaWeekGrid.tsx` |
| `AGENDA_VISIBLE_DAYS` | `5` | `src/components/oneonone/AgendaWeekGrid.tsx` |
| `VISIBLE_LIMIT` | `10` | `src/components/pinned/RemovalHistoryPanel.tsx` |
| `RECENT_THRESHOLD_MS` | `5000` | `src/components/pinned/SyncStatusBadge.tsx` |
| `DAILY_TARGET_MIN` | `480` | `src/components/ponto/AiInsightsCard.tsx` |
| `WINDOW_DAYS` | `30` | `src/components/ponto/AiInsightsCard.tsx` |
| `DAILY_TARGET_MIN` | `480` | `src/components/ponto/AnalyticsCard.tsx` |
| `ALERT_LIMIT` | `200` | `src/components/ponto/CompensationAlertsHistoryCard.tsx` |
| `PAGE_SIZE` | `25` | `src/components/ponto/CompensationAlertsUserDialog.tsx` |
| `DAILY_TARGET_MIN` | `480` | `src/components/ponto/HoursBankCard.tsx` |
| `DEFAULT_DAILY_TARGET_MIN` | `480` | `src/components/ponto/TeamAttendanceHeatmap.tsx` |
| `MAX_MESSAGE` | `2000` | `src/components/recognition/RecognitionForm.tsx` |
| `MOBILE_BREAKPOINT` | `768` | `src/hooks/use-mobile.tsx` |
| `TOAST_LIMIT` | `1` | `src/hooks/use-toast.ts` |
| `TOAST_REMOVE_DELAY` | `1000000` | `src/hooks/use-toast.ts` |
| `DEFAULT_COMPETENCIES_PERIOD` | `"all"` | `src/hooks/useDashboard.ts` |
| `REALTIME_INVALIDATE_DELAY_MS` | `1` | `src/hooks/useDashboard.ts` |
| `FAILURE_WINDOW_MS` | `60` | `src/hooks/useDndFallbackDetection.ts` |
| `FAILURE_THRESHOLD` | `3` | `src/hooks/useDndFallbackDetection.ts` |
| `SENSOR_TIMEOUT_MS` | `800` | `src/hooks/useDndFallbackDetection.ts` |
| `TAXONOMY_STALE_MS` | `5` | `src/hooks/useEngagement.ts` |
| `SCORES_STALE_MS` | `60` | `src/hooks/useEngagement.ts` |
| `INSIGHT_MIN_N` | `3` | `src/hooks/useEngagementInsights.ts` |
| `TTL_MS` | `60` | `src/hooks/useGlobalSearchIndex.ts` |
| `DEFAULT_LOCALE` | `"pt-BR"` | `src/hooks/useI18n.tsx` |
| `COOLDOWN_MS` | `5000` | `src/hooks/useNotifications.ts` |
| `ONE_ON_ONE_HISTORY_MONTHS` | `12` | `src/hooks/useOneOnOnesList.ts` |
| `ONE_ON_ONE_MAX_ROWS` | `500` | `src/hooks/useOneOnOnesList.ts` |
| `DEFAULT_PINNED_LIMIT` | `10` | `src/hooks/usePinnedLimit.ts` |
| `MIN_PINNED_LIMIT` | `5` | `src/hooks/usePinnedLimit.ts` |
| `MAX_PINNED_LIMIT` | `50` | `src/hooks/usePinnedLimit.ts` |
| `UNDO_STACK_CAPACITY` | `5` | `src/hooks/usePinnedUndoStack.ts` |
| `UNDO_TTL_MS` | `30` | `src/hooks/usePinnedUndoStack.ts` |
| `THRESHOLD` | `3` | `src/hooks/useRealtimeInstabilityToast.ts` |
| `MIN_TOAST_INTERVAL_MS` | `10` | `src/hooks/useRealtimeInstabilityToast.ts` |
| `MAX_ITEMS` | `5` | `src/hooks/useRecentSearches.ts` |
| `FEED_LIMIT` | `100` | `src/hooks/useRecognition.ts` |
| `ALERT_TYPE` | `"sensitive_action_burst"` | `src/hooks/useSecurityAlertSettings.ts` |
| `DEBOUNCE_MS` | `500` | `src/hooks/useViewPreferences.ts` |
| `MEDICAL_CERTIFICATE_MAX_BYTES` | `5` | `src/hooks/atestados/types.ts` |
| `MEDICAL_CERTIFICATE_MAX_DAYS` | `365` | `src/hooks/atestados/types.ts` |
| `MEDICAL_CERTIFICATE_ACCEPT` | `"image/jpeg,image/png,image/webp,application/pdf"` | `src/hooks/atestados/types.ts` |
| `MEDICAL_CERTIFICATE_BUCKET` | `"atestados"` | `src/hooks/atestados/types.ts` |
| `MAX_PINNED_ITEMS` | `50` | `src/hooks/pinned/constants.ts` |
| `MAX_HISTORY_ENTRIES` | `50` | `src/hooks/pinned/constants.ts` |
| `HISTORY_TTL_MS` | `5` | `src/hooks/pinned/constants.ts` |
| `POLL_INTERVAL_MS` | `2000` | `src/hooks/pinned/constants.ts` |
| `HISTORY_PURGE_INTERVAL_MS` | `60` | `src/hooks/pinned/constants.ts` |
| `ECHO_WINDOW_MS` | `1500` | `src/hooks/pinned/serverSync.ts` |
| `PUSH_DEBOUNCE_MS` | `500` | `src/hooks/pinned/serverSync.ts` |
| `MANAGER_ABSENCES_MAX_ROWS` | `200` | `src/hooks/ponto/useManagerAbsences.ts` |
| `MIN_HISTORY_DAYS` | `180` | `src/hooks/ponto/usePonto.ts` |
| `HISTORY_PAGE_SIZE` | `1000` | `src/hooks/ponto/usePonto.ts` |
| `BASE_DELAY_MS` | `1000` | `src/lib/realtime.ts` |
| `MAX_DELAY_MS` | `30000` | `src/lib/realtime.ts` |
| `MAX_ATTEMPTS` | `10` | `src/lib/realtime.ts` |
| `WARN_THROTTLE_MS` | `60` | `src/lib/realtime.ts` |
| `REPORT_EXPORT_MAX_ROWS` | `20000` | `src/lib/reportQuery.ts` |
| `SCALE_MIN` | `1` | `src/lib/survey-config.ts` |
| `SCALE_MAX` | `5` | `src/lib/survey-config.ts` |
| `ENPS_MIN` | `0` | `src/lib/survey-config.ts` |
| `ENPS_MAX` | `10` | `src/lib/survey-config.ts` |
| `MIN_COMPENSATION_WINDOW_MONTHS` | `6` | `src/lib/ponto/compensation.ts` |
| `DAILY_GOAL_HOURS` | `8` | `src/lib/ponto/history.ts` |
| `GOAL_TOLERANCE_HOURS` | `0.25` | `src/lib/ponto/history.ts` |
| `EXPECTED_CHARTS` | `2` | `src/pages/Clima.tsx` |
| `PAGE_SIZE` | `5` | `src/pages/pinned-searches/constants.ts` |
| `DAILY_TARGET_MIN` | `480` | `src/pages/ponto/constants.ts` |
| `MAX_LOGS` | `200` | `src/pages/status/types.ts` |
| `MAX_BATCH` | `50` | `supabase/functions/analyze-sentiment/index.ts` |
| `MAX_TEXT_LEN` | `1500` | `supabase/functions/analyze-sentiment/index.ts` |
| `MODEL_SUMMARY` | `"google/gemini-3.5-flash"` | `supabase/functions/engagement-insights/index.ts` |
| `MODEL_RECOMMENDATION` | `"openai/gpt-5.4-mini"` | `supabase/functions/engagement-insights/index.ts` |
| `NOTIFICATION_TITLE_MAX` | `200` | `supabase/functions/notify-cron-failures/logic.ts` |
| `NOTIFICATION_MESSAGE_MAX` | `1900` | `supabase/functions/notify-cron-failures/logic.ts` |
| `EMPTY_RETURN_MESSAGE` | `"(sem mensagem de retorno)"` | `supabase/functions/notify-cron-failures/logic.ts` |
| `WINDOW_MIN` | `10` | `supabase/functions/ponto-reminders/index.ts` |
| `DEFAULT_FROM` | `"RH360 <no-reply@rh360.app>"` | `supabase/functions/send-email/index.ts` |
| `BATCH_SIZE` | `25` | `supabase/functions/webhook-dispatch/index.ts` |
| `DELIVERY_TIMEOUT_MS` | `10` | `supabase/functions/webhook-dispatch/index.ts` |

### H.2 Prazos, expirações e janelas de tempo

| Trecho | Arquivo |
|---|---|
| `assertiveTimer.current = setTimeout(() => setAssertiveMsg(""), 3000);` | `src/components/a11y/LiveAnnouncer.tsx` |
| `politeTimer.current = setTimeout(() => setPoliteMsg(""), 3000);` | `src/components/a11y/LiveAnnouncer.tsx` |
| `const STALE_MS = 8 * 24 * 60 * 60 * 1000; // >8 dias sem rodar = stale` | `src/components/audit/AnalyzeHotTablesCard.tsx` |
| `const WEEK_MS = 7 * 24 * 60 * 60 * 1000;` | `src/components/audit/AnalyzeHotTablesCard.tsx` |
| `window.setTimeout(() => { setHighlightedJobId((curr) => (curr === jobid ? null : curr)); }, 2500);` | `src/components/audit/CronJobsTab.tsx` |
| `const id = window.setTimeout(() => setLocalError(null), 4000);` | `src/components/clima/PlanCard.tsx` |
| `const t = setTimeout(() => setConfirming(false), 3000);` | `src/components/layout/global-search/PinnedSection.tsx` |
| `clearConfirmRef.current.timeout = window.setTimeout(() => { setConfirming(false); clearConfirmRef.current.timeout = null; }, 3000);` | `src/components/layout/global-search/hooks/usePinnedClearShortcut.ts` |
| `: `${format(weekStart, "d MMM", { locale: ptBR })} – ${format(addDays(weekStart, 6), "d MMM yyyy", { locale: ptBR })}`;` | `src/components/oneonone/AgendaView.tsx` |
| `const end = endOfDay(addDays(weekStart, 6)).getTime();` | `src/components/oneonone/AgendaView.tsx` |
| `setCursor((c) => (mode === "day" ? addDays(c, 1) : addWeeks(c, 1)));` | `src/components/oneonone/AgendaView.tsx` |
| `timer.current = window.setTimeout(async () => { await onSave(value); lastSaved.current = value; setStatus("saved"); window.setTimeout(() => setStatus("idle"), 1 …` | `src/components/oneonone/MeetingNotesEditor.tsx` |
| `timer.current = setTimeout(() => setConfirming(false), 3000);` | `src/components/pinned/PinnedListItem.tsx` |
| `const TAXONOMY_STALE_MS = 5 * 60 * 1000;` | `src/hooks/useEngagement.ts` |
| `staleTime: 2 * 60 * 1000,` | `src/hooks/useEngagementInsights.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useEngagementInsights.ts` |
| `{ enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },` | `src/hooks/useGeolocation.ts` |
| `timeoutId = window.setTimeout(() => { el.classList.remove("ring-highlight"); removed = true; }, 2600);` | `src/hooks/useHighlightFromQuery.ts` |
| `const MIN_TOAST_INTERVAL_MS = 10 * 60 * 1000;` | `src/hooks/useRealtimeInstabilityToast.ts` |
| `gcTime: 30 * 60 * 1000,` | `src/hooks/ponto/useTimeConfiguration.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/ponto/useTimeConfiguration.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/pages/ReportRunner.tsx` |
| `return Math.ceil((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));` | `src/pages/avaliacao/helpers.tsx` |
| `const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;` | `src/pages/notificacoes/filters.ts` |
| `return Math.round((dueUTC - todayUTC) / (24 * 60 * 60 * 1000));` | `supabase/functions/notify-training-deadlines/index.ts` |
| `'Boa colaboração técnica. Sugestão: aumentar visibilidade das decisões em canal público.', now() - interval '5 days'` | `supabase/migrations/20260418171040_e2f63f65-6c85-4b98-ba6c-cccefceb0fae.sql` |
| `'Joaquim conduziu o trimestre com excelente clareza e empatia. Manteve foco mesmo em momentos de pressão.', now() - interval '3 days'` | `supabase/migrations/20260418171040_e2f63f65-6c85-4b98-ba6c-cccefceb0fae.sql` |
| `AND created_at > now() - interval '60 seconds'` | `supabase/migrations/20260420121757_74d3b6f7-8255-4699-bd22-716d01457072.sql` |
| `AND created_at > now() - interval '60 seconds'` | `supabase/migrations/20260420122220_398575e7-5812-4f8b-b58e-7418ce672b0c.sql` |
| `WHERE window_start < now() - interval '10 minutes';` | `supabase/migrations/20260420122220_398575e7-5812-4f8b-b58e-7418ce672b0c.sql` |
| `AND created_at > now() - interval '60 seconds'` | `supabase/migrations/20260420165507_0863590c-ef8e-47c8-b5dd-e7944da92106.sql` |
| `AND created_at > now() - interval '60 seconds'` | `supabase/migrations/20260420171630_31073fd4-014d-438b-870d-570dfaae4d74.sql` |
| `WHERE created_at < now() - interval '30 days';` | `supabase/migrations/20260420171630_31073fd4-014d-438b-870d-570dfaae4d74.sql` |
| `WHERE window_start < now() - interval '10 minutes';` | `supabase/migrations/20260420171630_31073fd4-014d-438b-870d-570dfaae4d74.sql` |
| `AND created_at > now() - interval '60 seconds'` | `supabase/migrations/20260421173634_6d6c2d63-0963-491a-b5dc-5d06f274e08c.sql` |
| `_cutoff := now() - interval '10 minutes';` | `supabase/migrations/20260421192901_26725dbc-f698-4336-b8d3-83f00d653f14.sql` |
| `_cutoff := now() - interval '30 days';` | `supabase/migrations/20260421192901_26725dbc-f698-4336-b8d3-83f00d653f14.sql` |
| `_cutoff_hits timestamptz := now() - interval '30 days';` | `supabase/migrations/20260421192901_26725dbc-f698-4336-b8d3-83f00d653f14.sql` |
| `_cutoff_logs timestamptz := now() - interval '90 days';` | `supabase/migrations/20260421192901_26725dbc-f698-4336-b8d3-83f00d653f14.sql` |
| `_cutoff_nrl timestamptz := now() - interval '10 minutes';` | `supabase/migrations/20260421192901_26725dbc-f698-4336-b8d3-83f00d653f14.sql` |
| `AND h.created_at >= now() - interval '24 hours'` | `supabase/migrations/20260421202156_e577097a-12af-44c5-93cd-a57aea625a80.sql` |
| `WHERE h.created_at >= now() - interval '24 hours'` | `supabase/migrations/20260421202156_e577097a-12af-44c5-93cd-a57aea625a80.sql` |
| `date_trunc('hour', now() - interval '23 hours'),` | `supabase/migrations/20260421202156_e577097a-12af-44c5-93cd-a57aea625a80.sql` |
| `interval '1 hour'` | `supabase/migrations/20260421202156_e577097a-12af-44c5-93cd-a57aea625a80.sql` |
| `_cutoff_cal timestamptz := now() - interval '180 days';` | `supabase/migrations/20260712212454_13ac885f-3504-4153-94c1-2f0a5d1ce2cf.sql` |
| `_cutoff_hits timestamptz := now() - interval '30 days';` | `supabase/migrations/20260712212454_13ac885f-3504-4153-94c1-2f0a5d1ce2cf.sql` |
| `_cutoff_logs timestamptz := now() - interval '90 days';` | `supabase/migrations/20260712212454_13ac885f-3504-4153-94c1-2f0a5d1ce2cf.sql` |
| `_cutoff_nrl timestamptz := now() - interval '10 minutes';` | `supabase/migrations/20260712212454_13ac885f-3504-4153-94c1-2f0a5d1ce2cf.sql` |
| `IF _last IS NULL OR _last < now() - interval '24 hours' THEN` | `supabase/migrations/20260712212703_808a372f-e742-41e9-b7ef-a9451d849fbf.sql` |
| `IF _last_alert IS NOT NULL AND _last_alert > now() - interval '6 hours' THEN` | `supabase/migrations/20260712212703_808a372f-e742-41e9-b7ef-a9451d849fbf.sql` |
| `COUNT(*) FILTER (WHERE o.scheduled_at >= now() - interval '30 days') AS ultimos_30_dias,` | `supabase/migrations/20260717134101_b541e91c-a670-47ea-8a00-5e5b9b805e60.sql` |
| `COUNT(*) FILTER (WHERE o.scheduled_at >= now() - interval '90 days') AS ultimos_90_dias,` | `supabase/migrations/20260717134101_b541e91c-a670-47ea-8a00-5e5b9b805e60.sql` |
| `CROSS JOIN LATERAL generate_series(a.start_date, a.end_date, interval '1 day') AS gs(dia)` | `supabase/migrations/20260723114128_855ec286-536b-456c-a37c-d82b2181661b.sql` |
| `AND completed_at >= date_trunc('month', now()) - interval '5 months'` | `supabase/migrations/20260726175328_badd6035-bdcb-4ddd-9eaa-acd1b74d4b96.sql` |
| `WHEN 'biweekly' THEN interval '14 days'` | `supabase/migrations/20260727130747_65422719-0fbc-406d-9027-3b5819e88279.sql` |
| `WHEN 'monthly' THEN interval '1 month'` | `supabase/migrations/20260727130747_65422719-0fbc-406d-9027-3b5819e88279.sql` |
| `WHEN 'weekly' THEN interval '7 days'` | `supabase/migrations/20260727130747_65422719-0fbc-406d-9027-3b5819e88279.sql` |
| `expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),` | `supabase/migrations/20260728170000_9b1e4c72-6d38-4a51-b7f0-3c5a8e1d9f42.sql` |

### H.3 Limites de paginação

| Limite | Arquivo |
|---|---|
| 200 | `src/hooks/useActionPlans.ts` |
| 1 | `src/hooks/useCareerProgress.ts` |
| 1 | `src/hooks/useDashboard.ts` |
| 5 | `src/hooks/useDashboard.ts` |
| 20 | `src/hooks/useEngagementInsights.ts` |
| 200 | `src/hooks/useFeedbacks.ts` |
| 100 | `src/hooks/useGlobalSearchIndex.ts` |
| 200 | `src/hooks/useGlobalSearchIndex.ts` |
| 50 | `src/hooks/useLearningPaths.ts` |
| 20 | `src/hooks/useObjectiveMutations.ts` |
| 200 | `src/hooks/useOpinionChannel.ts` |
| 200 | `src/hooks/useSurveyDateDiagnostics.ts` |
| 200 | `src/hooks/atestados/useMedicalCertificates.ts` |
| 50 | `src/hooks/atestados/useMedicalCertificates.ts` |
| 100 | `src/hooks/ponto/useTimeAdjustments.ts` |
| 50 | `src/hooks/ponto/useTimeAdjustments.ts` |
| 2 | `src/hooks/ponto/useTimeConfiguration.ts` |
| 0 | `src/lib/reportQuery.ts` |
| 1 | `src/lib/reportQuery.ts` |
| 1000 | `src/lib/reportQuery.ts` |
| 30 | `src/pages/AdminIntegracoes.tsx` |
| 500 | `src/pages/notificacoes-historico/useHistoryData.ts` |
| 1 | `supabase/functions/notify-cron-failures/index.ts` |
| 1 | `supabase/functions/notify-training-deadlines/index.ts` |
| 1000 | `supabase/functions/public-api/index.ts` |

## I. Regras implícitas em mensagens de erro/validação

| Mensagem | Arquivo |
|---|---|
| ${msg}: esperado ${JSON.stringify(b)} obtido ${JSON.stringify(a)} | `scripts/ai-context/cenarios.fixture.mjs` |
| ${label} falhou com exit ${result.status}: ${normalizeWhitespace(result.stderr)} | `scripts/ci/lint-ratchet.mjs` |
| --base nao combina com --staged. | `scripts/ci/lint-ratchet.mjs` |
| --base nao combina com --update-baseline. | `scripts/ci/lint-ratchet.mjs` |
| --staged nao combina com --update-baseline. | `scripts/ci/lint-ratchet.mjs` |
| Argumento desconhecido: ${argument} | `scripts/ci/lint-ratchet.mjs` |
| Baseline ESLint invalido ou com schema diferente de ${SCHEMA_VERSION}. | `scripts/ci/lint-ratchet.mjs` |
| ESLint falhou com exit ${result.status}: ${normalizeWhitespace(result.stderr)} | `scripts/ci/lint-ratchet.mjs` |
| ESLint local nao encontrado. Execute a instalacao das dependencias primeiro. | `scripts/ci/lint-ratchet.mjs` |
| ESLint nao produziu JSON valido: ${error.message} | `scripts/ci/lint-ratchet.mjs` |
| Entrada invalida no relatorio JSON do ESLint. | `scripts/ci/lint-ratchet.mjs` |
| Nao foi possivel ler ${description} em ${filePath}: ${error.message} | `scripts/ci/lint-ratchet.mjs` |
| O ESLint ou eslint.config.js mudou desde a geracao do baseline. Revise a mudanca e regenere o baseline. | `scripts/ci/lint-ratchet.mjs` |
| O relatorio do ESLint deve ser um array JSON. | `scripts/ci/lint-ratchet.mjs` |
| Valor ausente para ${argument}. | `scripts/ci/lint-ratchet.mjs` |
| Argumento desconhecido: ${argument} | `scripts/ci/typecheck-ratchet.mjs` |
| Baseline de typecheck invalido ou com schema diferente de ${SCHEMA_VERSION}. | `scripts/ci/typecheck-ratchet.mjs` |
| Mudou o escopo do typecheck (${mudou.join( | `scripts/ci/typecheck-ratchet.mjs` |
| Nao foi possivel ler ${description} em ${filePath}: ${error.message} | `scripts/ci/typecheck-ratchet.mjs` |
| O TypeScript mudou de ${baseline.tscVersion \|\|  | `scripts/ci/typecheck-ratchet.mjs` |
| TypeScript local nao encontrado. Execute a instalacao das dependencias primeiro. | `scripts/ci/typecheck-ratchet.mjs` |
| Valor ausente para ${argument}. | `scripts/ci/typecheck-ratchet.mjs` |
| tsc -b falhou com exit ${status}: ${normalizeWhitespace(output)} | `scripts/ci/typecheck-ratchet.mjs` |
| tsc -b saiu com exit ${status} sem nenhum diagnostico TypeScript parseavel  | `scripts/ci/typecheck-ratchet.mjs` |
| context.json contaminado: generate.py leu ${schema.types_file} como fonte de schema.  | `scripts/ci/types-drift.mjs` |
| context.json sem a chave  | `scripts/ci/types-drift.mjs` |
| caminho de  | `scripts/lib/seguranca-processo.mjs` |
| comando nao encontrado no PATH:  | `scripts/lib/seguranca-processo.mjs` |
| O teste offline não permite consultas ao banco | `scripts/supabase_snapshot/test_snapshot.py` |
| banco indisponível na fixture | `scripts/supabase_snapshot/test_snapshot.py` |
| catálogo indisponível na fixture | `scripts/supabase_snapshot/test_snapshot.py` |
| permission denied for schema auth | `scripts/supabase_snapshot/test_snapshot.py` |
| relation  | `scripts/supabase_snapshot/test_snapshot.py` |
| statement timeout simulado | `scripts/supabase_snapshot/test_snapshot.py` |
| view removida depois da consulta ao catálogo | `scripts/supabase_snapshot/test_snapshot.py` |
| view sem permissão na fixture | `scripts/supabase_snapshot/test_snapshot.py` |
|  style= | `src/main.tsx` |
|                aria-live= | `src/components/a11y/LiveAnnouncer.tsx` |
|   aria-live= | `src/components/a11y/LiveAnnouncer.tsx` |
|              aria-live= | `src/components/audit/CronJobsTab.tsx` |
| Falha ao copiar | `src/components/audit/JobDetailsSheet.tsx` |
| ; import { Skeleton } from  | `src/components/audit/SecurityAlertSettingsCard.tsx` |
|                className= | `src/components/audit/SurveyDateDiagnosticsView.tsx` |
|  className= | `src/components/auth/ProtectedRoute.tsx` |
| Acesso negado | `src/components/auth/ProtectedRoute.tsx` |
| Informe o título do plano | `src/components/clima/ActionPlanFormDialog.tsx` |
|  className= | `src/components/clima/ActionPlansTab.tsx` |
| Erro ao exportar:  | `src/components/clima/CommentsTab.tsx` |
|  className= | `src/components/clima/GroupComparisonTab.tsx` |
|  className= | `src/components/clima/HeatmapTab.tsx` |
|  className= | `src/components/clima/MonthlySummaryCard.tsx` |
|  className= | `src/components/clima/PillarsTab.tsx` |
|  className= | `src/components/clima/PlanCard.tsx` |
|  className= | `src/components/clima/QuestionEditor.tsx` |
|  className= | `src/components/clima/SurveyForm.tsx` |
| Erro ao excluir a conta:  | `src/components/configuracoes/DataPrivacyTab.tsx` |
| Erro ao exportar dados:  | `src/components/configuracoes/DataPrivacyTab.tsx` |
| A imagem deve ter no máximo 2 MB. | `src/components/configuracoes/ProfileTab.tsx` |
| Erro ao atualizar perfil:  | `src/components/configuracoes/ProfileTab.tsx` |
| Erro ao subir imagem:  | `src/components/configuracoes/ProfileTab.tsx` |
| Selecione um arquivo de imagem (JPG, PNG, WEBP ou GIF). | `src/components/configuracoes/ProfileTab.tsx` |
| Código inválido:  | `src/components/configuracoes/SecurityTab.tsx` |
| Erro ao iniciar MFA:  | `src/components/configuracoes/SecurityTab.tsx` |
|  aria-live= | `src/components/evaluation/EvaluationForm.tsx` |
| ; import { Badge } from  | `src/components/evaluation/EvaluationForm.tsx` |
| Nenhuma avaliação pôde ser gerada (verifique se os colaboradores possuem gestores). | `src/components/evaluation/GenerateEvaluationsDialog.tsx` |
|  className= | `src/components/pdi/PDIPlanForm.tsx` |
| ; import { Button } from  | `src/components/pinned/DndFallbackBanner.tsx` |
| Limite deve estar entre ${MIN_PINNED_LIMIT} e ${MAX_PINNED_LIMIT}. | `src/components/pinned/PinnedLimitCard.tsx` |
| Erro ao solicitar | `src/components/ponto/AbsencesCard.tsx` |
| Não foi possível gerar insights | `src/components/ponto/AiInsightsCard.tsx` |
| , { _alert_id: id });       if (rErr) {         toast.error( | `src/components/ponto/CompensationAlertsHistoryCard.tsx` |
| Não enviado:  | `src/components/ponto/CompensationAlertsHistoryCard.tsx` |
| Erro ao criar feriado | `src/components/ponto/HolidaysCard.tsx` |
| Erro ao remover | `src/components/ponto/HolidaysCard.tsx` |
| Informe o nome do feriado | `src/components/ponto/HolidaysCard.tsx` |
|        className= | `src/components/ponto/HolidaysLoadWarning.tsx` |
| >             <AlertCircle className= | `src/components/ponto/ManagerAbsencesQueue.tsx` |
| Erro ao registrar decisão | `src/components/ponto/ManagerAbsencesQueue.tsx` |
| >             <AlertCircle className= | `src/components/ponto/ManagerAdjustmentsQueue.tsx` |
| Erro ao registrar decisão | `src/components/ponto/ManagerAdjustmentsQueue.tsx` |
| Falha na verificação | `src/components/ponto/MirrorVerifierCard.tsx` |
| Hash inválido | `src/components/ponto/MirrorVerifierCard.tsx` |
| Falha ao gerar relatório | `src/components/ponto/MonthlyReportCard.tsx` |
| Erro ao enviar solicitação | `src/components/ponto/NewAdjustmentDialog.tsx` |
|              className= | `src/components/ponto/ShiftConfigCard.tsx` |
| Erro ao salvar | `src/components/ponto/ShiftConfigCard.tsx` |
| Falha ao gerar espelho | `src/components/ponto/SignedMirrorCard.tsx` |
|  className={cn(alertVariants({ variant }), className)} {...props} /> )); Alert.displayName =  | `src/components/ui/alert.tsx` |
| useChart must be used within a <ChartContainer /> | `src/components/ui/chart.tsx` |
| useFormField should be used within <FormField> | `src/components/ui/form.tsx` |
| Informe o título da tarefa | `src/hooks/useActionPlans.ts` |
| Informe o título do plano | `src/hooks/useActionPlans.ts` |
| Não autenticado | `src/hooks/useActionPlans.ts` |
|    aria-live= | `src/hooks/useAnnounce.ts` |
| useAuth must be used within AuthProvider | `src/hooks/useAuth.tsx` |
| Erro ao atualizar situação:  | `src/hooks/useCalibration.ts` |
| Erro ao excluir sessão:  | `src/hooks/useCalibration.ts` |
| Erro ao importar avaliados:  | `src/hooks/useCalibration.ts` |
| Erro ao salvar item:  | `src/hooks/useCalibration.ts` |
| Erro ao salvar sessão:  | `src/hooks/useCalibration.ts` |
| Falha ao capturar EXPLAIN | `src/hooks/useCleanupDiagnostics.ts` |
| Falha ao executar cleanup | `src/hooks/useCleanupDiagnostics.ts` |
| Nenhum plano retornado | `src/hooks/useCleanupDiagnostics.ts` |
| Erro ao adicionar pergunta:  | `src/hooks/useClimate.ts` |
| Erro ao atualizar pesquisa:  | `src/hooks/useClimate.ts` |
| Erro ao atualizar status:  | `src/hooks/useClimate.ts` |
| Erro ao carregar comentários:  | `src/hooks/useClimate.ts` |
| Erro ao criar pesquisa:  | `src/hooks/useClimate.ts` |
| Erro ao enviar respostas:  | `src/hooks/useClimate.ts` |
| Erro ao gerar próxima rodada:  | `src/hooks/useClimate.ts` |
| Erro ao remover pergunta:  | `src/hooks/useClimate.ts` |
| Erro ao gerar avaliações:  | `src/hooks/useCycleConfig.ts` |
| Erro ao salvar competências:  | `src/hooks/useCycleConfig.ts` |
| Conflito de edição | `src/hooks/useEvaluationDetail.ts` |
| Erro ao salvar | `src/hooks/useEvaluationDetail.ts` |
| Erro ao atualizar ciclo:  | `src/hooks/useEvaluationMutations.ts` |
| Erro ao criar avaliação:  | `src/hooks/useEvaluationMutations.ts` |
| Erro ao criar avaliações em massa:  | `src/hooks/useEvaluationMutations.ts` |
| Erro ao criar ciclo:  | `src/hooks/useEvaluationMutations.ts` |
| Erro ao excluir ciclo:  | `src/hooks/useEvaluationMutations.ts` |
| Erro ao carregar avaliações | `src/hooks/useEvaluationsList.ts` |
| .       setTimeout(() => announce( | `src/hooks/useFeedbacks.ts` |
| Dados incompletos | `src/hooks/useFeedbacks.ts` |
| Não autenticado | `src/hooks/useFeedbacks.ts` |
| Erro ao carregar nuvem de palavras:  | `src/hooks/useKeywordCloud.ts` |
| Não foi possível carregar as trilhas de aprendizagem | `src/hooks/useLearningPaths.ts` |
| Erro ao remover posicionamento:  | `src/hooks/useNineBox.ts` |
| Erro ao salvar posicionamento:  | `src/hooks/useNineBox.ts` |
| Falha ao atualizar notificação. | `src/hooks/useNotifications.ts` |
| Falha ao marcar notificações como lidas. | `src/hooks/useNotifications.ts` |
| Conflito de edição | `src/hooks/useObjectiveMutations.ts` |
| Erro ao atualizar | `src/hooks/useObjectiveMutations.ts` |
| Erro ao criar Key Result | `src/hooks/useObjectiveMutations.ts` |
| Erro ao criar objetivo | `src/hooks/useObjectiveMutations.ts` |
| Erro ao excluir | `src/hooks/useObjectiveMutations.ts` |
| Erro ao excluir KR | `src/hooks/useObjectiveMutations.ts` |
| Erro ao registrar atualização | `src/hooks/useObjectiveMutations.ts` |
| Erro ao carregar objetivos | `src/hooks/useObjectivesList.ts` |
| Erro ao adicionar ação | `src/hooks/useOneOnOneMutations.ts` |
| Erro ao adicionar tópico | `src/hooks/useOneOnOneMutations.ts` |
| Erro ao agendar | `src/hooks/useOneOnOneMutations.ts` |
| Erro ao atualizar | `src/hooks/useOneOnOneMutations.ts` |
| Erro ao cancelar | `src/hooks/useOneOnOneMutations.ts` |
| Erro ao confirmar presença | `src/hooks/useOneOnOneMutations.ts` |
| Erro ao remover | `src/hooks/useOneOnOneMutations.ts` |
| Erro ao carregar 1:1s | `src/hooks/useOneOnOnesList.ts` |
| Não foi possível atualizar | `src/hooks/useOpinionChannel.ts` |
| Não foi possível converter | `src/hooks/useOpinionChannel.ts` |
| Não foi possível enviar | `src/hooks/useOpinionChannel.ts` |
| Não foi possível remover | `src/hooks/useOpinionChannel.ts` |
| Não foi possível responder | `src/hooks/useOpinionChannel.ts` |
| Resposta vazia | `src/hooks/useOpinionChannel.ts` |
| Sessão expirada | `src/hooks/useOpinionChannel.ts` |
| Erro ao remover: ${e.message} | `src/hooks/useOrganization.ts` |
| Erro ao salvar: ${e.message} | `src/hooks/useOrganization.ts` |
| Não foi possível salvar: ${error.message} | `src/hooks/useOrganizationSettings.ts` |
| Erro ao carregar PDIs | `src/hooks/usePDIList.ts` |
| Conflito de edição | `src/hooks/usePDIMutations.ts` |
| Erro ao atualizar | `src/hooks/usePDIMutations.ts` |
| Erro ao criar PDI | `src/hooks/usePDIMutations.ts` |
| Erro ao criar ação | `src/hooks/usePDIMutations.ts` |
| Erro ao excluir | `src/hooks/usePDIMutations.ts` |
| Erro ao remover: ${e.message} | `src/hooks/usePIM.ts` |
| Erro ao salvar: ${e.message} | `src/hooks/usePIM.ts` |
| Usuário não autenticado | `src/hooks/usePIM.ts` |
| Limite deve estar entre ${MIN_PINNED_LIMIT} e ${MAX_PINNED_LIMIT}. | `src/hooks/usePinnedLimit.ts` |
| Você precisa estar autenticado para alterar o limite. | `src/hooks/usePinnedLimit.ts` |
| Conexão instável | `src/hooks/useRealtimeInstabilityToast.ts` |
| ${label}: ${error.message} | `src/hooks/useRecognition.ts` |
| Escreva uma mensagem com pelo menos 3 caracteres. | `src/hooks/useRecognition.ts` |
| Não é possível reconhecer a si mesmo. | `src/hooks/useRecognition.ts` |
| Créditos de IA esgotados no workspace. | `src/hooks/useSentimentAnalysis.ts` |
| Falha ao analisar sentimento dos comentários. | `src/hooks/useSentimentAnalysis.ts` |
| IA temporariamente indisponível (limite atingido). | `src/hooks/useSentimentAnalysis.ts` |
| ${label}: ${error.message} | `src/hooks/useSuccession.ts` |
| useTheme must be used within a ThemeProvider | `src/hooks/useThemeContext.ts` |
| Erro ao atualizar:  | `src/hooks/useTrainings.ts` |
| Erro ao avaliar:  | `src/hooks/useTrainings.ts` |
| Erro ao criar:  | `src/hooks/useTrainings.ts` |
| Erro ao matricular em massa:  | `src/hooks/useTrainings.ts` |
| Erro ao matricular:  | `src/hooks/useTrainings.ts` |
| Erro:  | `src/hooks/useTrainings.ts` |
| Não foi possível sincronizar seus favoritos com o servidor. | `src/hooks/pinned/store.ts` |
| Batida não registrada | `src/hooks/ponto/usePonto.ts` |
| not authenticated | `src/hooks/ponto/useTimeAdjustments.ts` |
| O percentual deve ser um número inteiro entre 0 e 100 | `src/pages/AdminFeatureFlags.tsx` |
| Não autenticado | `src/pages/AdminIntegracoes.tsx` |
| Dados inválidos | `src/pages/Auth.tsx` |
| E-mail inválido | `src/pages/Auth.tsx` |
| Erro ao cadastrar | `src/pages/Auth.tsx` |
| Erro ao entrar | `src/pages/Auth.tsx` |
| Erro ao entrar com Google | `src/pages/Auth.tsx` |
|              aria-live= | `src/pages/Dashboard.tsx` |
| ; import { Button } from  | `src/pages/Dashboard.tsx` |
| Faça login para usar a demo. | `src/pages/DemoFeedbackAnnounce.tsx` |
| ][aria-live= | `src/pages/DemoFeedbackAnnounce.tsx` |
| Erro ao exportar:  | `src/pages/Metas.tsx` |
| Campo obrigatório: ${f.label} | `src/pages/Organizacao.tsx` |
|              className= | `src/pages/PDIEmployee.tsx` |
| Erro ao atualizar requisito | `src/pages/PlanoCarreira.tsx` |
|  aria-live= | `src/pages/RelatorioDesenvolvimento.tsx` |
| ; import { Skeleton } from  | `src/pages/RelatorioDesenvolvimento.tsx` |
| Senha inválida | `src/pages/ResetPassword.tsx` |
| Senhas diferentes | `src/pages/ResetPassword.tsx` |
|              >               <AlertCircle className= | `src/pages/atestados/MyCertificatesTab.tsx` |
| >                 <AlertCircle className= | `src/pages/atestados/MyCertificatesTab.tsx` |
| Atestado não enviado | `src/pages/atestados/MyCertificatesTab.tsx` |
| Não foi possível abrir o arquivo | `src/pages/atestados/MyCertificatesTab.tsx` |
| Não foi possível cancelar | `src/pages/atestados/MyCertificatesTab.tsx` |
|            >             <AlertCircle className= | `src/pages/atestados/ReviewQueue.tsx` |
| >                       <AlertCircle className= | `src/pages/atestados/ReviewQueue.tsx` |
| Não foi possível abrir o anexo | `src/pages/atestados/ReviewQueue.tsx` |
|                aria-live= | `src/pages/dashboard/ChartsRowSecondary.tsx` |
| ; import { Button } from  | `src/pages/dashboard/ChartsRowSecondary.tsx` |
|            data-testid= | `src/pages/notificacoes/components/NotificacoesFiltersBar.tsx` |
| Erro ao carregar histórico | `src/pages/notificacoes-historico/useHistoryData.ts` |
| Erro ao salvar favoritos | `src/pages/pinned-searches/useSyncToasts.ts` |
| ; import { Button } from  | `src/pages/ponto/HistoryTab.tsx` |
| >           <AlertTitle>Não foi possível carregar o histórico</AlertTitle>           <AlertDescription className= | `src/pages/ponto/HistoryTab.tsx` |
| >         <AlertTriangle className= | `src/pages/treinamentos/RankingAprendizagemTab.tsx` |
| Não foi possível reprocessar as notificações | `src/pages/treinamentos-visao-geral/useFireAlerts.ts` |
|  ? riskToolSchema() : kind ===  | `supabase/functions/engagement-insights/index.ts` |
| ) {       const { data, error } = await caller.rpc( | `supabase/functions/engagement-insights/index.ts` |
| ,        period_start?, period_end?, min_n? } -> risco por time //   { kind:  | `supabase/functions/engagement-insights/index.ts` |
| Configuração de ambiente incompleta | `supabase/functions/gdpr-delete-user/index.ts` |
| Missing Authorization header | `supabase/functions/gdpr-delete-user/index.ts` |
| Not authenticated | `supabase/functions/gdpr-delete-user/index.ts` |
| Not authenticated | `supabase/functions/gdpr-export-user-data/index.ts` |
| unauthorized | `supabase/functions/migrate-helper/index.ts` |
| unknown_action | `supabase/functions/migrate-helper/index.ts` |
| Missing scope: ${required} | `supabase/functions/public-api/index.ts` |
| ,      | `supabase/migrations/20260712212703_808a372f-e742-41e9-b7ef-a9451d849fbf.sql` |

## J. Controle de acesso no código (checagens de perfil/permissão)

| Valor comparado | Arquivo |
|---|---|
| `admin` | `src/components/clima/OpinionChannelTab.tsx` |
| `admin` | `src/components/configuracoes/OrganizationTab.tsx` |
| `admin` | `src/components/layout/AppSidebar.tsx` |
| `gestor` | `src/components/layout/AppSidebar.tsx` |
| `admin` | `src/components/layout/RealtimeStatusDot.tsx` |
| `admin` | `src/components/ponto/CompensationAlertsHistoryCard.tsx` |
| `admin` | `src/components/ponto/HolidaysCard.tsx` |
| `admin` | `src/components/ponto/ShiftConfigCard.tsx` |
| `role` | `src/hooks/useAuth.tsx` |
| `admin` | `src/hooks/useCleanupDiagnostics.ts` |
| `admin` | `src/hooks/useCleanupIndexComparison.ts` |
| `admin` | `src/hooks/useCleanupRecentRuns.ts` |
| `admin` | `src/hooks/useCleanupRunLog.ts` |
| `admin` | `src/hooks/useClimate.ts` |
| `admin` | `src/hooks/useCronJobHistory.ts` |
| `admin` | `src/hooks/useCronJobs.ts` |
| `admin` | `src/hooks/useCronRuns.ts` |
| `admin` | `src/hooks/useCycleConfig.ts` |
| `gestor` | `src/hooks/useCycleConfig.ts` |
| `admin` | `src/hooks/useDbConnectionsStats.ts` |
| `admin` | `src/hooks/useDbStorageStats.ts` |
| `combobox` | `src/hooks/useHighContrastShortcut.ts` |
| `searchbox` | `src/hooks/useHighContrastShortcut.ts` |
| `textbox` | `src/hooks/useHighContrastShortcut.ts` |
| `admin` | `src/hooks/usePeopleAnalytics.ts` |
| `gestor` | `src/hooks/usePeopleAnalytics.ts` |
| `admin` | `src/hooks/useRateLimitHitTypes.ts` |
| `admin` | `src/hooks/useRateLimitHits.ts` |
| `admin` | `src/hooks/useRateLimitHitsSummary.ts` |
| `admin` | `src/hooks/useSecurityAuditLog.ts` |
| `admin` | `src/hooks/useSlowQueries.ts` |
| `admin` | `src/hooks/useTrainings.ts` |
| `admin` | `src/hooks/ponto/useTeamAttendance.ts` |
| `admin` | `src/pages/Atestados.tsx` |
| `gestor` | `src/pages/Atestados.tsx` |
| `admin` | `src/pages/Avaliacao.tsx` |
| `admin` | `src/pages/Configuracoes.tsx` |
| `admin` | `src/pages/Notificacoes.tsx` |
| `gestor` | `src/pages/Notificacoes.tsx` |
| `admin` | `src/pages/NotificacoesHistorico.tsx` |
| `gestor` | `src/pages/NotificacoesHistorico.tsx` |
| `admin` | `src/pages/Organizacao.tsx` |
| `admin` | `src/pages/Ponto.tsx` |
| `gestor` | `src/pages/Ponto.tsx` |
| `admin` | `src/pages/Reconhecimento.tsx` |
| `admin` | `src/pages/RelatorioDesenvolvimento.tsx` |
| `gestor` | `src/pages/RelatorioDesenvolvimento.tsx` |
| `admin` | `src/pages/Sucessao.tsx` |
| `admin` | `src/pages/TreinamentosVisaoGeral.tsx` |
| `gestor` | `src/pages/TreinamentosVisaoGeral.tsx` |
| `admin` | `src/pages/avaliacao/CalibrationTab.tsx` |
| `gestor` | `src/pages/avaliacao/CalibrationTab.tsx` |
| `admin` | `src/pages/avaliacao/NineBoxTab.tsx` |
| `gestor` | `src/pages/avaliacao/NineBoxTab.tsx` |
| `admin` | `src/pages/treinamentos/TrilhasTab.tsx` |
| `admin` | `supabase/migrations/20260418221041_c8294261-d295-4235-bfd7-fb38be6e099a.sql` |
| `admin` | `supabase/migrations/20260418231414_cc4f7e17-97a7-40e7-bc21-d17eb7d41973.sql` |
| `admin` | `supabase/migrations/20260419144039_0be7cd13-f9de-4cb8-8c47-07b26aefd6bf.sql` |
| `admin` | `supabase/migrations/20260419165642_938f5324-cd9c-460d-b7dd-7081d69a659f.sql` |
| `admin` | `supabase/migrations/20260419182050_368a6510-da80-4555-ac6c-8d4eb552a9f4.sql` |
| `admin` | `supabase/migrations/20260419183319_39f26dfa-5140-4948-9153-8f4be001ce81.sql` |
| `admin` | `supabase/migrations/20260420121757_74d3b6f7-8255-4699-bd22-716d01457072.sql` |
| `admin` | `supabase/migrations/20260420122220_398575e7-5812-4f8b-b58e-7418ce672b0c.sql` |
| `admin` | `supabase/migrations/20260420165507_0863590c-ef8e-47c8-b5dd-e7944da92106.sql` |
| `admin` | `supabase/migrations/20260420171630_31073fd4-014d-438b-870d-570dfaae4d74.sql` |
| `admin` | `supabase/migrations/20260421173634_6d6c2d63-0963-491a-b5dc-5d06f274e08c.sql` |
| `admin` | `supabase/migrations/20260421192901_26725dbc-f698-4336-b8d3-83f00d653f14.sql` |
| `admin` | `supabase/migrations/20260712212130_edf841bf-3698-4fa3-bb01-bd17e6969057.sql` |
| `admin` | `supabase/migrations/20260712212310_f96efbd5-700c-48a3-bb65-fbab6d677f30.sql` |
| `admin` | `supabase/migrations/20260717114943_8932512b-64ff-4d18-b7d0-f6de7163768a.sql` |
| `admin` | `supabase/migrations/20260726162416_8250b244-684e-44ff-b1f9-b7df88c5a516.sql` |
| `admin` | `supabase/migrations/20260728140000_c1f7a05b-3e94-4d2a-b7c8-5a9d2e4f6b71.sql` |
| `admin` | `supabase/migrations/20260728170000_9b1e4c72-6d38-4a51-b7f0-3c5a8e1d9f42.sql` |
| `gestor` | `supabase/migrations/20260728170000_9b1e4c72-6d38-4a51-b7f0-3c5a8e1d9f42.sql` |

## K. Testes como especificação (1162 testes em 174 arquivos — nomes completos em `context.json`)

| Arquivo | Testes | Exemplos do que o sistema DEVE fazer |
|---|---|---|
| `src/lib/__tests__/dates.test.ts` | 48 | parseLocalDate — entradas problemáticas · strings com espaços (trim aplicado antes do regex) · string com espaços em volta de date-only válida é tratada como date-only (trim) · apenas espaço à esquerda preserva o dia 22 sem shift de fuso … |
| `src/test/regressions/e481-atestados.test.tsx` | 32 | validateMedicalCertificateFile (limites de aceite) · aceita JPG, PNG, WEBP e PDF dentro do limite · aceita arquivo exatamente no limite de 5 MB · recusa tipo não aceito com motivo … |
| `src/lib/__tests__/reportQuery.test.ts` | 23 | resolveViewName · aceita view com prefixo v_ · remove o schema qualificado · rejeita tabelas operacionais … |
| `src/test/regressions/e157-announce.test.tsx` | 21 | E157 — useActionPlanMutations anuncia resultado · savePlan criado anuncia sucesso · savePlan atualizado anuncia sucesso · savePlan sem titulo anuncia erro … |
| `src/test/regressions/notificacoes-custom-range-invalid-detection.test.tsx` | 19 | Notificacoes — detecção de De > Até no intervalo personalizado · sanitizeCustomRange (unitário) · detecta De > Até em datas próximas e zera ambos · detecta De > Até com diferença grande (virada de ano) … |
| `src/lib/__tests__/toLocalDateString-iso-utc.test.ts` | 18 | toLocalDateString — invariantes válidos em qualquer fuso · runtime detectado: offset=${RUNTIME_OFFSET_MIN}min (${     IS_UTC ?  · toLocalDateString SEMPRE bate com getFullYear/Month/Date locais · date-only  … |
| `src/test/regressions/e481-atestados-ui.test.tsx` | 18 | E481 — tela /atestados · colaborador vê a rota dentro do layout e o formulário, mas não a fila do DP · perfil %s vê a aba Fila do DP · sem atestados, a lista mostra o estado vazio com mensagem clara … |
| `src/lib/__tests__/auditDiff.test.ts` | 17 | diffAuditPayload · returns empty list when both null · returns empty list when objects are deeply equal · detects a single changed field … |
| `src/lib/ponto/__tests__/compensation.test.ts` | 17 | evaluateCompensation · saldo zero → ok e mensagem neutra · saldo positivo < 80% → ok · saldo positivo entre 80% e 100% → warning … |
| `src/lib/ponto/__tests__/monthlyConsolidation.test.ts` | 17 | consolidateMonth · calcula trabalhado, meta e saldo de um dia util completo · dia futuro nao calcula trabalhado e mantem a meta · hoje em aberto usa now como referencia … |
| `src/lib/okr.test.ts` | 16 | computeKRProgress · should calculate correct progress for positive growth · should handle start value > 0 · should cap progress at 100 … |
| `src/components/layout/global-search/__tests__/buildPinnableMap.test.ts` | 15 | normalizeValue · lowercases input · trims surrounding whitespace · collapses internal whitespace … |
| `src/lib/__tests__/rpc.test.ts` | 14 | asArray · retorna o próprio array quando o payload é válido · retorna [] para payload malformado: %s · preserva a referência do array original (sem cópia desnecessária) … |
| `supabase/functions/notify-sensitive-action-bursts/index.test.ts` | 14 | T1: 4 ações em 5min — não dispara (count < 5) · T2: 5 ações variadas em 5min — dispara com link enriquecido · T3: 7 ações em 8min — dispara com count=7 na mensagem · T4: 5 ações em 15min (3 fora + 2 dentro) — não dispara … |
| `src/components/layout/__tests__/header-tooltips.test.ts` | 13 | header-tooltips: HEADER_TOOLTIPS · search() inclui atalho na descrição e no aria-label · notifications(0) usa estado vazio · notifications(n>0) inclui contagem em description e ariaLabel … |
| `src/test/regressions/routes-smoke.test.tsx` | 13 | smoke: rota %s · monta sem lançar e renderiza um <h1> · não emite console.error crítico durante render · não emite warnings/erros críticos relacionados a rotas durante render … |
| `src/lib/ponto/__tests__/teamAttendance.test.ts` | 12 | aggregateTeamAttendance · retorna janela de dias na ordem cronológica ascendente · sem colaboradores retorna rows vazio mas mantém eixo de dias · calcula minutos por dia com par check_in/check_out completo … |
| `src/hooks/__tests__/useActionPlans.test.ts` | 11 | computeTaskProgress · devolve zero quando não há tarefas · arredonda o percentual concluído · displayProgress … |
| `src/hooks/ponto/__tests__/deriveStatusFromEntries.test.ts` | 11 | deriveStatusFromEntries · retorna  · retorna  · retorna  … |
| `src/lib/__tests__/csv.test.ts` | 11 | csvEscape · retorna string vazia para null/undefined · não altera valores simples · envolve em aspas quando há separadores ou quebras … |
| `src/lib/ponto/__tests__/perimeter.test.ts` | 11 | haversineMeters · retorna ~0 para o mesmo ponto · mede ~200 m entre pontos separados por 0.0018° de latitude · é simétrico (A→B = B→A) … |
| `src/lib/ponto/__tests__/workedMinutes.test.ts` | 11 | todaysWorkedMinutes · retorna 0 quando não há eventos · check_in sem check_out conta até agora · jornada completa com intervalo desconta a pausa … |
| `src/test/regressions/engagement-insights.test.ts` | 11 | mapRiskRows · lê snake_case vindo da RPC · aceita camelCase e tolera nulos e risco desconhecido · ignora payload que não é lista … |
| `src/test/regressions/protected-route-roles.test.tsx` | 11 | ProtectedRoute real: sessão e atraso do carregamento · sem sessão redireciona para /auth e preserva o caminho original · enquanto loading=true mostra skeleton e não decide permissão · com sessão e sem papel exigido mostra o conteúdo … |
| `scripts/lib/seguranca-processo.test.mjs` | 10 | resolverExecutavel devolve caminho absoluto existente igual ao do shell · resolverExecutavel lanca para comando inexistente · estaDentro aceita a raiz e subpastas · estaDentro recusa  … |
| `src/hooks/__tests__/useOpinionChannel.test.ts` | 10 | mapOpinionMessage · mapeia a linha completa do banco · marca is_mine apenas quando a policy devolveu o vinculo de autoria · nao expoe author_id a partir da mensagem … |
| `src/lib/ponto/__tests__/buildPontoInsert.test.ts` | 10 | buildPontoInsert · grava location_* nulos quando geolocalização ausente · grava coords e accuracy quando geolocalização disponível · grava device_info nulo quando navigator ausente (SSR) … |
| `src/test/regressions/hardening-bypass-mocks.test.tsx` | 10 | useCareerProgress · não inventa dados quando o colaborador não tem trilha registrada · calcula progresso real a partir de requirements_status × requirements do degrau atual · rotas protegidas por papel … |
| `src/test/regressions/hardening-lote3-contracts.test.ts` | 10 | hardening lote 3 · realtime publica time_entries e training_reviews · public-api consulta profiles por id (profiles nao tem user_id) · public-api confere error nas consultas e responde 500 sem vazar detalhe … |
| `src/test/regressions/high-contrast-shortcut-restrictions.test.tsx` | 10 | Restrições do atalho Alt+Shift+H · ignora o atalho durante composição IME (isComposing=true) · ignora o atalho quando keyCode === 229 (IME legacy) · ignora o atalho enquanto compositionstart estiver ativo (IME em sibling field) … |
| `src/hooks/ponto/__tests__/useTimeConfiguration.test.tsx` | 9 | useTimeConfiguration — HK-024: erro de leitura não vira ausência de configuração · configuração carregada: devolve a linha do usuário e nenhum erro · configuração inexistente: row nulo e nenhum erro (comportamento segue como hoje) · falha de leitura: expõe o erro em vez de fingir que não há configuração … |
| `src/lib/__tests__/surveyDates.test.ts` | 9 | compareSurveyDates · retorna ok quando o round-trip preserva as datas · detecta shift em start_date (ex.: dia 22 virou dia 21) · detecta shift em ambos os campos … |
| `src/lib/ponto/__tests__/cltCompliance.test.ts` | 9 | analyzeCltCompliance · returns no violations when journey is compliant (8h + 1h break + >11h rest) · flags missing break when journey exceeds 6h · flags short break when below 60min for >6h journey … |
| `src/lib/ponto/__tests__/pontoGuard.test.ts` | 9 | evaluatePontoGuard · permite quando require_location=false, mesmo sem GPS · permite quando require_location=false e fora do perímetro · bloqueia com missing_location quando exige GPS mas não tem sinal … |
| `src/test/regressions/notificacoes-custom-range-time-bounds.test.ts` | 9 | matchesDateRange — recorte inclusivo no fuso local · inclui item criado às 00:00:00 do dia inicial · inclui item criado às 23:59:59.999 do dia final · exclui item criado às 23:59 do dia anterior ao from … |
| `src/test/regressions/notificacoes-invalid-url-params.test.tsx` | 9 | Notificacoes — params inválidos na URL caem no default · cat inválido (cat=hacker) → seleciona  · status inválido (status=banana) → unreadOnly=false e remove da URL · range inválido (range=lifetime) → dateRange= … |
| `src/test/regressions/pinned-dnd-fallback.test.tsx` | 9 | useDndFallbackDetection · activates fallback after 3 consecutive no-drop outcomes · resets failure counter on a successful drag · manual enable persists across hook re-mount … |
| `src/test/regressions/pinned-storage-compat.test.ts` | 9 | pinned storage compatibility · empty localStorage → items === [] · current key contains legacy raw array → loads, migrates to envelope, order preserved · legacy un-namespaced key → migrated to current key, legacy key removed … |
| `src/test/regressions/realtime-channel-status.test.ts` | 9 | getRealtimeChannelStatus — snapshot público de debug · retorna null para um canal que nunca existiu · snapshot inicial expõe attempts=0 e lastStatus=PENDING · após SUBSCRIBED, lastStatus reflete e attempts permanece 0 … |
| `src/components/layout/__tests__/GlobalSearch.keyboard-reorder.test.tsx` | 8 | GlobalSearch keyboard reorder · Alt+↓ moves the selected pinned item one position down · Alt+↑ moves the selected pinned item one position up · Alt+Home moves the last item to the top … |
| `src/hooks/__tests__/useRealtimeInstabilityToast.test.tsx` | 8 | useRealtimeInstabilityToast · não exibe toast com 3 ou menos erros consecutivos · exibe toast.warning ao ultrapassar 3 erros (4ª falha) · também conta TIMED_OUT como erro consecutivo … |
| `src/lib/__tests__/env.test.ts` | 8 | env.findMissingEnv · retorna vazio quando todas as variaveis obrigatorias estao presentes · aponta a URL ausente · aponta a chave ausente … |
| `src/lib/__tests__/logger.test.ts` | 8 | logger · respeita o nível  · nível  · nível  … |
| `src/lib/__tests__/storage-keys.compat.test.ts` | 8 | unwrapEnvelope compatibility · accepts current envelope as non-migrated · accepts older envelope (v < current) and flags migrated:true when data is valid · rejects newer envelope (v > current) without modifying storage … |
| `src/test/regressions/cron-failure-notifications.test.ts` | 8 | notify-cron-failures logic · monta o link da auditoria e o padrao de busca de duplicado · usa job-{id} no link e job#{id} no titulo quando jobname e nulo · escapa caracteres especiais do nome do job no link … |
| `src/test/regressions/dashboard-pinned-keyboard-reorder.test.tsx` | 8 | Dashboard PinnedShortcuts — reorder por teclado (Alt+Setas) · Alt+Seta para baixo no link move o card uma posição abaixo · Alt+Seta para cima no link move o card uma posição acima · Alt+Home move o card para o topo e Alt+End para o final … |
| `src/test/regressions/e2e-high-contrast-shortcut.test.tsx` | 8 | E2E: Alt+Shift+H em $name · alterna a classe .hc e persiste em localStorage (toggle ON → OFF) · NÃO dispara quando um <input> está em foco · NÃO dispara quando <textarea> ou contentEditable está em foco … |
| `src/test/regressions/pinned-undo.test.tsx` | 8 | usePinnedUndoStack · captura reordenação e desfaz restaurando ordem original · captura remoção e desfaz restaurando item na mesma posição · captura clear e desfaz restaurando todos os fixados … |
| `src/components/layout/AppSidebar.test.tsx` | 7 | AppSidebar · renderiza itens do rodapé disponíveis para qualquer usuário · oculta  · usa a traducao de t() como rotulo do item de menu … |
| `src/components/layout/__tests__/GlobalSearch.test.tsx` | 7 | GlobalSearch · opens via Ctrl+K shortcut · filters results when typing · navigates and records recent on selecting a result … |
| `src/components/pinned/__tests__/PinEmployeeButton.test.tsx` | 7 | PinEmployeeButton · renders with aria-label including employee name · does not render when employeeName is empty · does not render when employeeName is null … |
| `src/components/status/RealtimeTestChecklist.test.tsx` | 7 | RealtimeTestChecklist · sem canal inscrito, o passo de login fica aberto e sem selo · com canal PENDING ou CLOSED, o passo de login continua aberto · com 1 canal inscrito, o passo de login é marcado sozinho com selo do sistema … |
| `src/hooks/__tests__/useAuth.test.tsx` | 7 | useAuth · should initialize with loading state · carrega papeis e perfil com sucesso · hasRole so retorna true para os papeis carregados … |
| `src/hooks/__tests__/useNotifications.cooldown.test.ts` | 7 | createNotification cooldown · 1ª chamada dispara RPC · 2ª chamada idêntica dentro de 5s é bloqueada · 3ª chamada após 5s passa novamente … |
| `src/lib/ponto/__tests__/hoursBank.test.ts` | 7 | computeHoursBank · sem marcações, saldo é integralmente negativo pelos dias úteis · meta cumprida exatamente em todos os dias úteis zera saldo · horas extras em fim de semana contam como positivas … |
| `src/test/a11y/live-announcer.test.tsx` | 7 | LiveAnnouncer · announces polite messages into role=status · announces assertive messages into role=alert · useAnnounce is a no-op outside of provider (no throw) … |
| `src/test/regressions/architecture-guards.test.ts` | 7 | E029 — rota /demo/feedback-announce só em DEV · registra a rota sob um guard de import.meta.env.DEV · Guardas de arquitetura · não usa utilitários de cor hard-coded fora dos primitivos shadcn … |
| `src/test/regressions/clima-comments-no-pii.test.tsx` | 7 | E2E: CommentsTab (admin) não exibe PII do respondente · renderiza apenas texto livre — sem user_id, email ou nome em nenhum card · sanity-check: o detector de PII reconhece os padrões testados · contato foo@bar.com aqui … |
| `src/test/regressions/clima-pillars-tab.test.tsx` | 7 | PillarsTab (pontuação por pilar) · mostra estado vazio quando não há pesquisa ativa ou encerrada · mostra orientação quando a pesquisa não tem pilares vinculados · exibe pilares, faixas, mapa de calor e oferece plano só para fator crítico visível … |
| `src/test/regressions/clima-pulse-tab.test.tsx` | 7 | E2E: aba Pesquisa contínua · mostra estado vazio quando não existe pesquisa de pulso · lista as rodadas da série e respeita o k-anonimato no gráfico · dispara generatePulseOccurrence com a última ocorrência da série … |
| `src/test/regressions/dates-timezone-shift.test.ts` | 7 | com TZ=${tz} · parseLocalDate( · toLocalDateString preserva o dia ao serializar de volta · round-trip start_date → Date → string mantém  … |
| `src/test/regressions/header-tooltips.test.tsx` | 7 | AppHeader tooltips — tema e notificações · tooltip do tema aparece no hover com título  · tooltip do tema aparece ao receber foco via teclado · aria-label do botão de tema inclui  … |
| `src/test/regressions/monthly-summary-card.test.tsx` | 7 | E083 - cartao Resumo do mes (Clima) · so chama generate no clique, com monthly_summary e o periodo do seletor · mostra aviso de amostra insuficiente quando a resposta e sem_amostra · exibe o estado vazio de amostra insuficiente … |
| `src/test/regressions/realtime-suppressed-warns.test.ts` | 7 | createRealtimeChannel — throttle de warns suprimidos · primeiro CHANNEL_ERROR sempre loga (não há nada suprimido ainda) · warns dentro da janela de 60s não logam e incrementam o contador suprimido · ao expirar a janela de 60s, próximo warn inclui contagem de warns suprimidos … |
| `src/test/regressions/routes-splat-relative.test.tsx` | 7 | rotas splat derivadas de src/App.tsx · a lista de rotas /* nao esta vazia · splat aninhado: /%s/*  (v7_relativeSplatPath) · resolve paths relativos a partir do match efetivo na raiz do splat … |
| `src/test/regressions/survey-group-comparison.test.ts` | 7 | comparacao de grupos de pesquisa · expoe as quatro dimensoes suportadas pela RPC · tem rotulo em portugues para cada dimensao · nao repete dimensao e cobre exatamente as chaves dos rotulos … |
| `src/components/layout/__tests__/KeyboardShortcutsDialog.test.tsx` | 6 | KeyboardShortcutsProvider —  · opens the dialog when  · does NOT open the dialog when typing  · does NOT open the dialog when typing  … |
| `src/components/pinned/__tests__/pinnedReorderAnnounce.test.ts` | 6 | pinnedReorderAnnounce · announceReorderResult sem oldIndex anuncia apenas posição final · announceReorderResult com oldIndex inclui origem · announceReorderResult ignora oldIndex igual ao newIndex … |
| `src/hooks/__tests__/useEngagement.test.tsx` | 6 | useEngagementScores · permanece desabilitado sem surveyId · mapeia pilares e fatores do retorno da RPC · célula com score nulo ou sinalizada pelo servidor fica suprimida, mesmo com n suficiente … |
| `src/hooks/ponto/__tests__/usePonto.test.ts` | 6 | usePonto — erro ao registrar batida (HK-023) · emite aviso destrutivo e devolve falha quando o insert erra · devolve sucesso e atualiza a última batida quando o insert funciona · usePonto — erro ao carregar o histórico … |
| `src/test/regressions/analyze-hot-tables-card.test.tsx` | 6 | AnalyzeHotTablesCard — regression · renders succeeded badge and estimated next window when job ran recently · falls back to the cron schedule expression when there is no previous run · shows stale warning when last run is older than 8 days … |
| `src/test/regressions/dashboard-pinned-fallback-reorder.test.tsx` | 6 | Dashboard PinnedShortcuts — fallback de DnD · ativar fallback manual exibe banner no Dashboard · 3 falhas consecutivas de drag ativam fallback automaticamente · menu MoreVertical é renderizado em cada card e abre opções de reordenação … |
| `src/test/regressions/high-contrast-bootstrap.test.tsx` | 6 | Bootstrap de alto contraste em entrada direta de rota · aplica .hc em <html> ao entrar diretamente em %s quando localStorage= · NÃO aplica .hc quando localStorage= · NÃO aplica .hc quando não há valor salvo e prefers-contrast é normal … |
| `src/test/regressions/high-contrast-input-focus-block.test.tsx` | 6 | Alt+Shift+H bloqueado quando foco está em input/textarea · NÃO alterna .hc quando <input type= · NÃO alterna .hc quando <input type= · NÃO alterna .hc quando <textarea> está focado … |
| `src/test/regressions/mutations-announce.test.tsx` | 6 | mutations announce — regression · announces  · announces  · announces  … |
| `src/test/regressions/pages-with-app-layout.test.tsx` | 6 | Páginas renderizadas dentro do AppLayout (E062) · Ausências e Aprovações aparece dentro do AppLayout · Funcionalidades (feature flags) aparece dentro do AppLayout · ReportRunner: relatório não encontrado mantém o AppLayout … |
| `src/test/regressions/pinned-cross-tab-storage-sync.test.ts` | 6 | pinned cross-tab storage sync · aba B reflete reorder feito pela aba A · aba B vê o item desafixado pela aba A · aba B esvazia quando aba A limpa (newValue=null) … |
| `src/test/regressions/pinned-pagehide-flush.test.ts` | 6 | pinned pagehide flush · envia via fetch keepalive com Bearer do token quando há push pendente no pagehide · não envia quando a sessão ativa não tem access_token · é no-op quando não há sessão ativa … |
| `src/test/regressions/survey-question-types.test.ts` | 6 | etapa C - metadados das perguntas · le opcoes do formato legado (array puro) e do formato com metadados · deriva o slider com padrao 0-10 e respeita min/max/step informados · monta a matriz com colunas padrao quando so ha linhas … |
| `src/test/regressions/training-fire-alerts-confirm.test.tsx` | 6 | E063 - confirmacao ao reprocessar notificacoes de prazo · nao chama onFire ao clicar no botao e explica o efeito no dialogo · chama onFire uma unica vez ao confirmar · cancelar nao chama onFire … |
| `src/test/regressions/truncated-lists-notice.test.tsx` | 6 | E043 — avisar quando uma lista exibida foi cortada · CLT: com mais de 8 violações exibe o aviso de quantas ficaram de fora · CLT: com exatamente 8 violações a lista não está cortada · Alertas de compensação: ao atingir o teto de 200 linhas avisa que a lista está cortada … |
| `src/components/layout/global-search/__tests__/ResultsSection.pinned-indicator.test.tsx` | 5 | ResultsSection — pinned indicator · shows  · does not show badge when nothing is pinned · applies primary border highlight to pinned rows … |
| `src/hooks/__tests__/useCompensationAlertsByUser.test.ts` | 5 | useCompensationAlertsByUser · permanece disabled sem userId · mapeia linhas e total_count corretamente · propaga erro do supabase … |
| `src/hooks/__tests__/useNotifications.cooldown-flows.test.ts` | 5 | createNotification cooldown — fluxos reais · reação repetida em feedback (mesmo emoji) em rajada → 1 RPC · reação com emoji diferente após 1s → 2 RPCs · update de KR mesmo valor em rajada → 1 RPC; mudar valor → 2 RPCs … |
| `src/hooks/__tests__/useNotifications.feedback-dedupe.test.ts` | 5 | createNotification — dedupe em fluxo de feedback · 2 mensagens diferentes ao mesmo destinatário em rajada → 2 RPCs · 2 mensagens idênticas ao mesmo destinatário em rajada → 1 RPC + 1 toast · idênticas com silent:true (fluxo real do useFeedbacks) → 1 RPC, 0 toasts … |
| `src/hooks/__tests__/useSecurityAuditByActor.test.ts` | 5 | useSecurityAuditByActor · permanece disabled sem actorId · mapeia linhas e envia filtros opcionais · propaga erro do supabase … |
| `src/hooks/ponto/__tests__/usePonto-period.test.tsx` | 5 | usePonto — periodo integral do historico (E042/AP-020) · devolve as 360 marcacoes de 90 dias, sem teto de 200 · filtra por entry_at >= inicio da janela em vez de limitar linhas · pagina com range ate esgotar o periodo … |
| `src/lib/__tests__/dates-db-bridge.test.ts` | 5 | dateFromDb/dateToDb — TZ=${tz} · dateFromDb( · round-trip preserva a string YYYY-MM-DD · dateToDb usa componentes locais — Date(2026, 3, 22) →  … |
| `src/lib/ponto/__tests__/mirrorCanonical.test.ts` | 5 | mirrorCanonical · monta o mesmo texto canônico do código anterior · produz o mesmo hash SHA-256 do código anterior · zera o mês e omite campos extras das marcações … |
| `src/test/regressions/dashboard-pinned-keyboard-nav.test.tsx` | 5 | Dashboard PinnedShortcuts — navegação por teclado · Tab percorre link, alça de reordenar e demais controles do card · Enter no botão Desafixar remove o item do estado · Espaço no botão Desafixar remove o item do estado … |
| `src/test/regressions/dashboard-pinned-order-sync.test.tsx` | 5 | Dashboard PinnedShortcuts — ordem espelha o singleton (Cmd+K) · renderiza na ordem do hook após pins sequenciais (mais recente primeiro) · reordenar via API do hook reflete imediatamente no widget · unpin no widget remove o card e preserva ordem dos restantes … |
| `src/test/regressions/lgpd-privacy-tab.test.tsx` | 5 | aba Privacidade (LGPD) · exporta os dados chamando a edge function de exportação · só habilita a exclusão depois de digitar o e-mail do titular · exclui a conta, encerra a sessão e volta para o login … |
| `src/test/regressions/notificacoes-corrupted-storage.test.tsx` | 5 | Notificacoes — localStorage corrompido no intervalo personalizado · envelope JSON inválido → remove a entry e cai para defaults · datas com formato inválido → ignora e grava null · par De > Até persistido → limpa para null/null automaticamente … |
| `src/test/regressions/notificacoes-custom-range-invalid-block.test.tsx` | 5 | Notificacoes — intervalo personalizado inválido em runtime · exibe mensagem de erro persistente quando a URL traz De > Até · anuncia o erro para leitores de tela · não persiste from/to inválidos no localStorage (gravados como null) … |
| `src/test/regressions/notificacoes-custom-range-url-sync.test.tsx` | 5 | Notificacoes — sincronização URL ⇄ intervalo personalizado · range=custom + from + to válidos: os três params permanecem na URL · range=custom com De > Até: from/to são REMOVIDOS da URL (sem auto-swap) · clicar em  … |
| `src/test/regressions/notificacoes-default-filters-not-in-url.test.tsx` | 5 | Notificacoes — defaults não poluem a URL · ao montar com URL limpa, nenhum param default é adicionado · ao mudar para um valor não-default e voltar para default, o param é removido da URL · URL inicial trazendo defaults explícitos é normalizada (params removidos) … |
| `src/test/regressions/notificacoes-search-and-unread-persisted.test.tsx` | 5 | Notificacoes — persistência de busca + Apenas não lidas (URL & localStorage) · escreve q= e status=unread na URL e em localStorage ao alterar busca/switch · hidrata busca e switch a partir dos query params ao carregar a página · usa localStorage como fallback quando a URL não traz q nem status … |
| `src/test/regressions/opinion-channel-colaborador.test.tsx` | 5 | E018 — canal de opiniões aberto ao colaborador · colaborador vê o botão de enviar e não vê os controles de moderação · conteúdo da aba opiniões não depende mais do papel de administrador · administrador continua vendo os filtros de moderação … |
| `src/test/regressions/pinned-cross-device-sync.test.ts` | 5 | pinned cross-device sync · disparou replace_user_pinned após mutação local (debounced 500ms) · evento Realtime de outro device refaz fetch e propaga · migração: localStorage com itens + servidor vazio → push único + flag … |
| `src/test/regressions/ponto-geo-status-badge.test.tsx` | 5 | selo de geolocalização do Ponto (E033) · mostra  · mostra  · mostra  … |
| `src/test/regressions/profile-avatar-remove.test.tsx` | 5 | ProfileTab — remove a foto anterior ao trocar o avatar (E086) · chama remove com o caminho anterior quando ele está na pasta do usuário · sem foto anterior não chama remove · não remove avatar que não está na pasta do próprio usuário … |
| `src/components/layout/__tests__/GlobalSearch.first-pin-focus.test.tsx` | 4 | GlobalSearch — first-pin focus · focuses the first pin button when opened with focusTarget=first-pin · keeps focus on input when opened without focusTarget · falls back to input focus when focusTarget=first-pin but no results |
| `src/components/layout/global-search/__tests__/PinToggleButton.refocus.test.tsx` | 4 | PinToggleButton — refocus cmdk input · refocuses [cmdk-input] after click · restores caret/selection after refocus · does not throw when no [cmdk-input] is present |
| `src/hooks/__tests__/useCleanupRunLog.test.ts` | 4 | useCleanupRunLog · não chama RPC quando usuário não é admin · mapeia campos out_* do RPC para o formato do hook · propaga erro do RPC |
| `src/lib/__tests__/dates-roundtrip-day22.test.ts` | 4 | roundtrip dia 22 — TZ=${tz} · ${input} → ${expected} · formatLocalDateBR começa SEMPRE com  · CONTRA-EXEMPLO:  |
| `src/lib/ponto/__tests__/exportFileBase-local-date.test.ts` | 4 | exportFileBase — data local no nome do arquivo · usa o dia local do momento do clique, não o dia UTC · mantém o mesmo dia local para o relógio no começo da tarde · preserva o sufixo do intervalo escolhido |
| `src/pages/__tests__/AdminIntegracoes.test.tsx` | 4 | AdminIntegracoes · renderiza abas Tokens, Webhooks e Relatórios · alterna para aba Webhooks e mostra botão de novo webhook · alterna para aba Relatórios e mostra botão de novo relatório |
| `src/test/regressions/chart-ui-kit-wiring.test.tsx` | 4 | kit de gráficos religado · ChartContainer injeta as CSS vars de cor do config · FeedbackTrendChart usa o kit e mantém os rótulos das séries · OKRProgressChart usa o kit e mantém os rótulos das séries |
| `src/test/regressions/cleanup-comparison-runs-error.test.tsx` | 4 | E041 — falha na lista de execuções de limpeza não passa em silêncio · o hook expõe o erro quando só get_cleanup_job_runs falha · o erro da comparação tem precedência sobre o da lista · sem erro nas duas RPCs o hook não acusa nada |
| `src/test/regressions/clima-adesao-sem-base.test.tsx` | 4 | regressão: adesão sem base de pessoas · com totalProfiles 0 e 3 respondentes não mostra 100% · com totalProfiles 0 não inventa percentual com base nos respondentes · com base conhecida calcula e exibe o percentual real |
| `src/test/regressions/dashboard-cmdk-clear-all-sync.test.tsx` | 4 | Dashboard ↔ Cmd+K — limpar tudo via  · dois cliques em  · o estado interno do singleton é zerado e persiste como vazio em localStorage · clicar em  |
| `src/test/regressions/dashboard-cmdk-same-tab-reorder-sync.test.tsx` | 4 | Dashboard ↔ Cmd+K — sincronização imediata da ordem na mesma aba · clicar em  · dois cliques de  · reorder programático via API do hook propaga para Dashboard e Cmd+K simultaneamente |
| `src/test/regressions/dashboard-radar-axes.test.tsx` | 4 | Dashboard radar axes regression · renders without axis-identity invariant when competencies have data · renders without axis-identity invariant when competencies are empty (Dashboard guards radar with empty state) · renders without axis-identity invariant when only 1 competency is returned (PerformanceRadarChart fallback overlay) |
| `src/test/regressions/dashboard-realtime-debounce.test.tsx` | 4 | useDashboard realtime — agrupamento de invalidacoes (HK-032) · agrupa uma rajada de eventos numa unica invalidacao · um evento isolado invalida uma vez ao fim da janela · cancela a invalidacao pendente ao desmontar |
| `src/test/regressions/db-storage-card.test.tsx` | 4 | DbStorageCard — regression · shows empty state when no tables are returned · renders db size, top-10 percentage and per-table proportion · shows error message when RPC fails |
| `src/test/regressions/development-report-period.test.tsx` | 4 | Relatório de desenvolvimento — período aplicado na consulta · filtra matrículas e ações concluídas pela data no banco · não avisa de corte quando as listas cabem no limite · avisa quando uma consulta bate no teto de 1000 linhas |
| `src/test/regressions/evaluation-load-errors.test.tsx` | 4 | erros de carga em avaliação e relatório (E036) · relatório: falha em training_enrollments expõe error e não finge relatório zerado · formulário: falha em evaluation_ratings expõe error e zera o estado · lista: falha em evaluations dispara toast destrutivo em vez de lista vazia silenciosa |
| `src/test/regressions/holidays-load-errors.test.tsx` | 4 | E038 — feriados que falham ao carregar não passam em silêncio · o hook expõe a mensagem do PostgrestError · o hook não acusa erro quando a consulta funciona · o card mostra o aviso e não a lista vazia quando falha |
| `src/test/regressions/job-history-view.test.tsx` | 4 | JobHistoryView · renders timeline with all entries and computes succeeded percentage · Investigar button navigates to runs view with the runid · calls get_cron_job_history with the jobid and double minutes from URL |
| `src/test/regressions/load-errors-search-ranking-pdi.test.tsx` | 4 | erro de carga em busca, ranking e PDI · expõe falha da busca global em vez de indice vazio · expõe falha do ranking de aprendizagem · expõe falha do perfil no PDI por colaborador |
| `src/test/regressions/notificacoes-custom-range-persistence.test.tsx` | 4 | Notificacoes — persistência de range custom + datas ao alternar e recarregar · hidrata range=custom + from/to a partir da URL · preserva customFrom/To ao alternar custom → 90d → all → custom · usa localStorage como fallback ao recarregar sem URL params |
| `src/test/regressions/notifications-insert-aria-live.test.tsx` | 4 | notifications INSERT → aria-live assertivo · anuncia exatamente  · ignora INSERT sem título (não anuncia string vazia/parcial) · preserva caracteres especiais e acentos no anúncio |
| `src/test/regressions/one-on-one-agenda-outside-grid.test.tsx` | 4 | AgendaView · reunioes fora da grade · lista reuniao da noite e de sabado, e nao a de terca de manha · clicar no item abre a reuniao pelo mesmo handler da grade · nao renderiza a secao quando todas as reunioes estao na grade |
| `src/test/regressions/pdi-update-plan-status-announce.test.tsx` | 4 | PDI updatePlan — announces assertivos por status · status= · status= · status= |
| `src/test/regressions/pinned-reorder-persistence.test.tsx` | 4 | usePinnedSearches — reorder persiste ordem e restaura no reload · após reorder, localStorage reflete a nova ordem dentro do envelope · ao recarregar (re-import do módulo), a ordem persistida é restaurada no singleton · múltiplos reorders consecutivos: cada escrita reflete a ordem mais recente |
| `src/test/regressions/plano-carreira-datas-reais.test.tsx` | 4 | PlanoCarreira — datas reais na trilha (E046) · mostra a data de início real do nível atual em vez de  · mostra a previsão do próximo nível quando existir, e omite quando não existir · não exibe placeholder  |
| `src/test/regressions/rate-limit-summary-payload.test.tsx` | 4 | aba de limite de notificacoes: erro escondido e payload cru (E040) · tipos: falha no RPC expoe error em vez de virar filtro vazio · resumo: hourly_buckets nao-lista renderiza vazio sem lancar · resumo: card sem topRecipient e sem buckets nao quebra o render |
| `src/test/regressions/realtime-reconnect.test.ts` | 4 | createRealtimeChannel — backoff reconnect · reconnects with exponential backoff after CHANNEL_ERROR · SUBSCRIBED resets the attempts counter · unsubscribe cancels pending reconnect |
| `src/test/regressions/realtime-subscribed-logs.test.ts` | 4 | createRealtimeChannel — logs SUBSCRIBED / reconexão · primeira conexão: SUBSCRIBED loga sem sufixo de tentativas · reconexão: loga warn de CHANNEL_ERROR e depois SUBSCRIBED com contagem de tentativas · offline prolongado: várias falhas dentro da janela de throttle (60s) emitem apenas 1 warn |
| `src/test/regressions/slow-queries-card.test.tsx` | 4 | SlowQueriesCard — regression · renders empty state when pg_stat_statements returns no rows · highlights hot queries when total_ms ≥ 1000 or mean_ms ≥ 100 · shows error message when RPC returns an error |
| `src/components/layout/__tests__/RealtimeStatusDot.test.tsx` | 3 | RealtimeStatusDot (E030) · admin recebe link para /status com convite no rotulo acessivel · usuario sem papel admin ve o indicador sem link e sem convite |
| `src/hooks/__tests__/useHeadcount.test.tsx` | 3 | useHeadcountPorDepartamento · descarta departamento nulo e normaliza total nulo para zero · propaga erro da view |
| `src/lib/resilience.test.ts` | 3 | Circuit Breaker · should return result on success · should open after failures |
| `src/pages/__tests__/AusenciasWorkflow.test.tsx` | 3 | AusenciasWorkflow · renderiza título e abas de solicitação/aprovação · mostra formulário de nova solicitação por padrão |
| `src/test/regressions/a11y-aria-roles.test.tsx` | 3 | a11y: estrutura ARIA · ListSkeleton expõe role=status junto do aria-label · AgendaWeekGrid tem cabeçalho e linhas dentro do grid |
| `src/test/regressions/announce-noop-without-provider.test.tsx` | 3 | useAnnounce* — no-op fora do LiveAnnouncer · não lança exceção e não altera o DOM ao chamar os helpers sem provider · contraprova: dentro do <LiveAnnouncer> o anúncio chega ao role= |
| `src/test/regressions/audit-diagnostics-buttons.test.tsx` | 3 | E061 - botoes de diagnostico (auditoria) · nao exibe o botao de simular perfil inexistente no resumo de rate limit · clicar em Ver no historico de EXPLAIN abre a entrada uma unica vez |
| `src/test/regressions/audit-log-reload-and-reset.test.tsx` | 3 | AuditLogTab — reload + reset to page 1 on filter change · resets _offset to 0 when an audit filter changes after navigating pages · clicking Recarregar refetches with the same params |
| `src/test/regressions/breadcrumb-labels.test.tsx` | 3 | AppHeader breadcrumbs — rótulos das páginas · em %s mostra  · em %s mostra os níveis %j |
| `src/test/regressions/certificate-code-label.test.tsx` | 3 | certificado — rótulo e payload (E054 / D30) · mostra  · concluir progresso grava completed_at sem persistir cert:// |
| `src/test/regressions/clima-no-ref-warning.test.tsx` | 3 | regressão: /clima sem warning de refs em function components · não emite  · sanity-check: o detector reconhece o formato real do warning do React |
| `src/test/regressions/clima-survey-dates.test.tsx` | 3 | regressão: pesquisa de clima preserva datas iguais (dia 22) · toLocalDateString + parseLocalDate roundtrip mantém dia 22 sem shift de timezone · SurveyForm submete start_date e end_date no formato YYYY-MM-DD local |
| `src/test/regressions/cycle-form-no-scale.test.tsx` | 3 | CycleForm — escala de notas fixa (E055) · não expõe campos de nota mínima/máxima na configuração 360º · salva o ciclo mantendo a escala padrão de 1 a 5 |
| `src/test/regressions/dashboard-feature-flag-v2.test.tsx` | 3 | Dashboard feature flag new-dashboard-v2 · mantém o layout padrão com a flag desligada · move o headcount para depois do sentimento com a flag ligada |
| `src/test/regressions/dashboard-main-error.test.tsx` | 3 | Dashboard main error regression (HK-007) · exibe aviso com botão de retry quando as consultas principais falham · não exibe o aviso quando as consultas principais funcionam |
| `src/test/regressions/e2e-session-switch-notifications.test.tsx` | 3 | E2E session switch — anúncio aria-live por usuário · anuncia notificação para A, depois faz logout/login em B e anuncia para B · não vaza notificação de A para a sessão de B após troca de usuário |
| `src/test/regressions/high-contrast-toggle.test.tsx` | 3 | regression: high contrast toggle persists to DOM and localStorage · activates  · toggles  |
| `src/test/regressions/holidays-reload.test.tsx` | 3 | E039 — recarregar feriados usa as mesmas datas · monta com uma única consulta · excluir um feriado recarrega com as mesmas datas, sem hack na data |
| `src/test/regressions/notificacoes-url-precedence.test.tsx` | 3 | Notificacoes — URL params têm precedência sobre localStorage · aplica cat e status da URL em vez dos valores do localStorage · usa localStorage como fallback quando a URL não traz os params |
| `src/test/regressions/notifications-bell-unread-and-announce.test.tsx` | 3 | NotificationsBell — unreadCount + LiveAnnouncer + logs · atualiza badge unreadCount, anuncia texto correto e emite logs ao receber INSERT · incrementa badge para 2 e re-anuncia em segundo INSERT |
| `src/test/regressions/notifications-tab-disabled.test.tsx` | 3 | NotificationsTab (E056) · exibe o aviso de preferências indisponíveis · mantém os 4 controles desabilitados |
| `src/test/regressions/one-on-one-agenda-open.test.tsx` | 3 | 1:1 — clique na Agenda abre a reunião · reunião futura troca para a aba Próximas e rola até o cartão · reunião passada troca para a aba Histórico e rola até o cartão |
| `src/test/regressions/organization-settings-tab.test.tsx` | 3 | OrganizationTab — organização persistida (não é mais placeholder) · mostra o nome vindo do banco, não um valor hardcoded · salva via upsert na tabela organization_settings |
| `src/test/regressions/pdi-mutations-error-announce.test.tsx` | 3 | PDI mutations error announces — regression · announces  · announces  |
| `src/test/regressions/ponto-ai-insights-session.test.tsx` | 3 | E089 - última análise de IA do ponto reaproveitada na sessão · gera, desmonta e remonta sem nova chamada a ponto-insights · gerar novamente substitui o valor guardado |
| `src/test/regressions/radar-axes.test.tsx` | 3 | Radar axes regression · renders PerformanceRadarChart without axis-identity invariant · renders Avaliacao page without axis-identity invariant |
| `src/test/regressions/sonner-theme.test.tsx` | 3 | sonner Toaster acompanha o tema da aplicação (E053 / UI-005) · tema escuro escolhido com sistema em claro entrega theme  · tema claro escolhido com sistema em escuro entrega theme  |
| `src/test/regressions/training-due-date-no-shift.test.tsx` | 3 | TrainingCard due_date — TZ=${tz} · exibe ${c.expected} para due_date=${c.dueDate} sem shift · nunca exibe o dia anterior (shift -1) nem o próximo (shift +1) |
| `src/pages/__tests__/Organizacao.test.tsx` | 2 | Organizacao · renderiza abas de estrutura organizacional |
| `src/test/a11y/pages.test.tsx` | 2 | a11y: %s · não tem violações WCAG 2 A/AA |
| `src/test/regressions/announce-success-delay-param.test.tsx` | 2 | announceSuccess — delay tests · usa 120ms por padrão (vazio em ~80ms, presente após delay) |
| `src/test/regressions/cron-runs-window.test.tsx` | 2 | CronRunsTab — janela de execuções · permite escolher 24 h e recarrega os dados com _minutes=1440 |
| `src/test/regressions/no-raw-date-parsing.test.ts` | 2 | regressão: parsing bruto de campos de data · não usa new Date / Date.parse em colunas  |
| `src/test/regressions/notificacoes-search-and-unread-combined.test.tsx` | 2 | Notificacoes — busca e Switch  · aplica busca + unreadOnly nos contadores das tabs e na lista |
| `src/test/regressions/notifications-announce.test.tsx` | 2 | notifications announce — regression · announces  |
| `src/test/regressions/notifications-channel.test.tsx` | 2 | notifications realtime channels — regression · creates unique channel names when Bell + Notificacoes mount together |
| `src/test/regressions/pdi-announce-delay.test.tsx` | 2 | PDI announces — delay de 120ms (sucesso) · createAction: role= |
| `src/test/regressions/pdi-list-realtime.test.tsx` | 2 | usePDIList realtime — regression · re-fetches plans when realtime emits INSERT on pdi_plans |
| `src/test/regressions/pinned-limit-keyboard-announce.test.tsx` | 2 | Keyboard announce — Pinned limit · Enter no botão de fixar quando o limite está cheio anuncia  |
| `src/test/regressions/routes-navigation.test.tsx` | 2 | regressão: navegação entre rotas protegidas · percorre todas as rotas sem emitir warnings de Future Flag |
| `src/test/regressions/training-announce-delay.test.tsx` | 2 | Treinamento announces — delay de 120ms (sucesso) · enroll: role= |
| `src/test/rls/feature_flags.test.ts` | 1 | should not allow anonymous users to read flags |
| `supabase/functions/notify-training-deadlines/_probe.test.ts` | 1 | auth probe |
| `supabase/functions/notify-training-deadlines/index.test.ts` | 1 | notify-training-deadlines: D-3 cria exatamente 1 notificação para o aluno |

## L. Eventos de webhook tratados (contratos com sistemas externos)

_nenhum item encontrado_

## M. Efeitos colaterais (e-mail, SMS, cobrança, fila — não são idempotentes por padrão)

| Chamada | Arquivo |
|---|---|
| `notify_user` | `src/components/audit/RateLimitHitsTab.tsx` |
| `invoke(` | `src/components/configuracoes/DataPrivacyTab.tsx` |
| `invoke(` | `src/components/ponto/AiInsightsCard.tsx` |
| `notify` | `src/components/trainings/EnrollmentProgressDialog.tsx` |
| `notifyBeforeDays` | `src/components/trainings/EnrollmentProgressDialog.tsx` |
| `notify_before_days` | `src/components/trainings/EnrollmentProgressDialog.tsx` |
| `notify` | `src/components/trainings/TrainingForm.tsx` |
| `notifyBeforeDays` | `src/components/trainings/TrainingForm.tsx` |
| `notify_before_days` | `src/components/trainings/TrainingForm.tsx` |
| `notifyAssignee` | `src/hooks/useActionPlans.ts` |
| `notify` | `src/hooks/useClimate.ts` |
| `notify` | `src/hooks/useDndFallbackDetection.ts` |
| `invoke(` | `src/hooks/useEngagementInsights.ts` |
| `.add("ring-highlight"` | `src/hooks/useHighlightFromQuery.ts` |
| `notify_user` | `src/hooks/useNotifications.ts` |
| `notify` | `src/hooks/usePinnedUndoStack.ts` |
| `notify` | `src/hooks/useRealtimeStatus.ts` |
| `invoke(` | `src/hooks/useSentimentAnalysis.ts` |
| `notify` | `src/hooks/useTrainings.ts` |
| `notifyBeforeDays` | `src/hooks/useTrainings.ts` |
| `notify_before_days` | `src/hooks/useTrainings.ts` |
| `notifyError` | `src/hooks/atestados/useMedicalCertificates.ts` |
| `notifyHistory` | `src/hooks/pinned/history.ts` |
| `notify` | `src/hooks/pinned/store.ts` |
| `notifySync` | `src/hooks/pinned/store.ts` |
| `notify_user` | `src/hooks/ponto/useAbsences.ts` |
| `notifyError` | `src/hooks/ponto/useTimeAdjustments.ts` |
| `notify_user` | `src/hooks/ponto/useTimeAdjustments.ts` |
| `notify_before_days` | `src/integrations/supabase/types.ts` |
| `notify_sensitive_action_burst` | `src/integrations/supabase/types.ts` |
| `notify_user` | `src/integrations/supabase/types.ts` |
| `notify_user` | `src/pages/DemoFeedbackAnnounce.tsx` |
| `notify` | `src/pages/treinamentos-visao-geral/useFireAlerts.ts` |
| `notify` | `supabase/functions/notify-compensation-alerts/index.ts` |
| `notify_user` | `supabase/functions/notify-compensation-alerts/index.ts` |
| `notify` | `supabase/functions/notify-cron-failures/index.ts` |
| `notify_user` | `supabase/functions/notify-cron-failures/index.ts` |
| `notify` | `supabase/functions/notify-cron-failures/logic.ts` |
| `notify_user` | `supabase/functions/notify-cron-failures/logic.ts` |
| `notify` | `supabase/functions/notify-one-on-one-reminders/index.ts` |
| `notify_user` | `supabase/functions/notify-one-on-one-reminders/index.ts` |
| `sendNotification` | `supabase/functions/notify-one-on-one-reminders/index.ts` |
| `notify` | `supabase/functions/notify-sensitive-action-bursts/index.ts` |
| `notify_sensitive_action_burst` | `supabase/functions/notify-sensitive-action-bursts/index.ts` |
| `notify` | `supabase/functions/notify-training-deadlines/index.ts` |
| `notify_before_days` | `supabase/functions/notify-training-deadlines/index.ts` |
| `notify_user` | `supabase/functions/notify-training-deadlines/index.ts` |
| `sendNotification` | `supabase/functions/notify-training-deadlines/index.ts` |
| `notify_user` | `supabase/functions/ponto-reminders/index.ts` |
| `notify` | `supabase/functions/webhook-dispatch/index.ts` |
| `notify` | `supabase/migrations/20260418221041_c8294261-d295-4235-bfd7-fb38be6e099a.sql` |
| `notify_user` | `supabase/migrations/20260418221041_c8294261-d295-4235-bfd7-fb38be6e099a.sql` |
| `notify_user` | `supabase/migrations/20260419103942_244ea7cc-28bb-4aa8-bd83-e3c44c85a09d.sql` |
| `notify_user` | `supabase/migrations/20260419152028_57ff6691-5056-4ef4-b53a-b73eb96fd1b7.sql` |
| `notify_user` | `supabase/migrations/20260419181951_dd44088d-2bc0-4750-9a33-71a4365fe57c.sql` |
| `notify` | `supabase/migrations/20260420121757_74d3b6f7-8255-4699-bd22-716d01457072.sql` |
| `notify_user` | `supabase/migrations/20260420121757_74d3b6f7-8255-4699-bd22-716d01457072.sql` |
| `notify` | `supabase/migrations/20260420122220_398575e7-5812-4f8b-b58e-7418ce672b0c.sql` |
| `notify_user` | `supabase/migrations/20260420122220_398575e7-5812-4f8b-b58e-7418ce672b0c.sql` |
| `notify` | `supabase/migrations/20260420165507_0863590c-ef8e-47c8-b5dd-e7944da92106.sql` |
| `notify_user` | `supabase/migrations/20260420165507_0863590c-ef8e-47c8-b5dd-e7944da92106.sql` |
| `notify` | `supabase/migrations/20260420171630_31073fd4-014d-438b-870d-570dfaae4d74.sql` |
| `notify_user` | `supabase/migrations/20260420171630_31073fd4-014d-438b-870d-570dfaae4d74.sql` |
| `notify` | `supabase/migrations/20260421173634_6d6c2d63-0963-491a-b5dc-5d06f274e08c.sql` |
| `notify_user` | `supabase/migrations/20260421173634_6d6c2d63-0963-491a-b5dc-5d06f274e08c.sql` |
| `notify_user` | `supabase/migrations/20260421195018_416e7fb7-58ca-45b4-94ec-9aa698eb9847.sql` |
| `notify` | `supabase/migrations/20260422111634_14cf3e7e-d0b6-4591-95e9-be0289f1c2e5.sql` |
| `notify_sensitive_action_burst` | `supabase/migrations/20260422112706_ea82e5c3-d1ef-4f22-a755-8ee4757b4754.sql` |
| `notify_user` | `supabase/migrations/20260422112706_ea82e5c3-d1ef-4f22-a755-8ee4757b4754.sql` |
| `notify_sensitive_action_burst` | `supabase/migrations/20260422115051_d5b891a0-cbfe-49c3-a615-1d46f084ba34.sql` |
| `notify_user` | `supabase/migrations/20260422115051_d5b891a0-cbfe-49c3-a615-1d46f084ba34.sql` |
| `notify_sensitive_action_burst` | `supabase/migrations/20260422115830_f038fee7-8cf9-4da7-b2ee-3492b93fc579.sql` |
| `notify_user` | `supabase/migrations/20260422115830_f038fee7-8cf9-4da7-b2ee-3492b93fc579.sql` |
| `notify_before_days` | `supabase/migrations/20260507204650_c7cc2e8d-8ecd-450d-914b-ea9330c55eb9.sql` |
| `notify_sensitive_action_burst` | `supabase/migrations/20260514211523_b4eb5e7f-145b-483d-89d2-6f306139d09f.sql` |
| `notify_user` | `supabase/migrations/20260514211523_b4eb5e7f-145b-483d-89d2-6f306139d09f.sql` |
| `notify_user` | `supabase/migrations/20260514211540_38d93f60-1eab-41aa-92a5-0269e0aed4a7.sql` |
| `notify_sensitive_action_burst` | `supabase/migrations/20260514211556_0f53f326-9a44-443a-b2e3-9b5d0219dbf3.sql` |
| `notify_user` | `supabase/migrations/20260514211556_0f53f326-9a44-443a-b2e3-9b5d0219dbf3.sql` |
| `notify_user` | `supabase/migrations/20260712212130_edf841bf-3698-4fa3-bb01-bd17e6969057.sql` |
| `notify_user` | `supabase/migrations/20260712212310_f96efbd5-700c-48a3-bb65-fbab6d677f30.sql` |
| `notify_user` | `supabase/migrations/20260712212703_808a372f-e742-41e9-b7ef-a9451d849fbf.sql` |
| `notify_user` | `supabase/migrations/20260717114943_8932512b-64ff-4d18-b7d0-f6de7163768a.sql` |
| `notify` | `supabase/migrations/20270106110000_compensation_alerts_cron.sql` |
| `notify` | `supabase/migrations/20270106120000_notify_cron_failures_cron.sql` |

## N. Regras citadas em comentários do código

| Comentário | Arquivo |
|---|---|
| Os scripts de automacao (scripts/**/*.mjs, ~3.000 linhas) eram varridos sem nenhuma regra: | `eslint.config.js` |
| recharts-fixes.tsx itself MUST import the originals from 'recharts' to wrap them. | `eslint.config.js` |
| Canonical date helpers — implementação dos parsers. Isenta só a regra de | `eslint.config.js` |
| ficam isentos da regra de corte de data em UTC. | `eslint.config.js` |
| 700 kB: o chunk de charts (Recharts) fica proximo do limite antigo de 500 kB | `vite.config.ts` |
| * Este arquivo controla apenas estado local (seleção, sheets, busy) e wiring. | `src/components/audit/CleanupDiagnosticsView.tsx` |
| * Limite por minuto aplicado pela função SQL `public.notify_user` (migration 20260420171630_...sql). */ | `src/components/audit/RateLimitHitsTab.tsx` |
| * Estado + persistência: `./rate-limit-hits/useRateLimitFilters`. | `src/components/audit/RateLimitHitsTab.tsx` |
| UI modular: `./rate-limit-hits/*`. | `src/components/audit/RateLimitHitsTab.tsx` |
| * Estado + persistência dos filtros de "hits de rate limit". | `src/components/audit/rate-limit-hits/useRateLimitFilters.ts` |
| Enquanto os papeis do usuario atual nao chegaram, nao da para decidir permissao. | `src/components/auth/ProtectedRoute.tsx` |
| Falha de leitura nao e ausencia de permissao: avisar e oferecer nova tentativa. | `src/components/auth/ProtectedRoute.tsx` |
| "Invariant failed: Specifying a(n) angleAxisId requires a corresponding | `src/components/charts/recharts-fixes.tsx` |
| Click puro (sem drag) não navega — apenas evita propagar para o Link. | `src/components/dashboard/PinnedShortcuts.tsx` |
| anonimato e limite de pares. Mantido separado do `CycleForm` para preservar | `src/components/evaluation/CycleConfigFields.tsx` |
| o limite de tamanho de componente e permitir reuso em um futuro wizard. | `src/components/evaluation/CycleConfigFields.tsx` |
| * Extrai apenas os campos de configuração 360º de um ciclo existente. */ | `src/components/evaluation/CycleForm.tsx` |
| avaliador. Visível apenas para admin/gestor — a RPC rejeita demais perfis, | `src/components/evaluation/CycleProgressPanel.tsx` |
| /configuracoes. A regra de "/" continua valendo. | `src/components/layout/AppSidebar.tsx` |
| `./global-search/hooks/*` e `./global-search/*.tsx`. Aqui ficam apenas o | `src/components/layout/GlobalSearch.tsx` |
| Escape cancela apenas a confirmação local sem fechar o dialog. | `src/components/layout/global-search/PinnedSection.tsx` |
| * Cmd/Ctrl+Shift+P → chama `onManage`, mas SOMENTE quando o usuário atingiu o | `src/components/layout/global-search/hooks/useManagePinnedShortcut.ts` |
| limite de fixados. Fora do limite, o atalho fica dormente para não capturar | `src/components/layout/global-search/hooks/useManagePinnedShortcut.ts` |
| * Current count of pinned items, used to surface a warning when limit shrinks below it. */ | `src/components/pinned/PinnedLimitCard.tsx` |
| do colaborador (interjornada, intervalo mínimo, jornada máxima). | `src/components/ponto/CltComplianceCard.tsx` |
| não são necessários para o hash — o payload canônico usa apenas o | `src/components/ponto/MirrorVerifierCard.tsx` |
| Aqui apenas: derivação de estado com useMemo, persistência de filtros e | `src/components/ponto/PontoHistoryTable.tsx` |
| Conteúdo canônico para hash — somente campos ESTÁVEIS (identidade, | `src/components/ponto/SignedMirrorCard.tsx` |
| Passo conferido pelo sistema não pode ser desmarcado no clique | `src/components/status/RealtimeTestChecklist.tsx` |
| * Variante de badge por severidade — usa apenas tokens semânticos. */ | `src/components/succession/labels.ts` |
| * Controlled open state — required in edit mode (no trigger rendered then). */ | `src/components/trainings/TrainingForm.tsx` |
| um curso já com prazo vencido. O badge no card vai aparecer em | `src/components/trainings/TrainingForm.tsx` |
| A série vem agregada do banco (`YYYY-MM`); aqui apenas garantimos que os | `src/components/trainings/TrainingsAnalytics.tsx` |
| \|            \|               \| validation error. Errors | `src/hooks/useAnnounce.ts` |
| client-side validation that blocks the user's intent. | `src/hooks/useAnnounce.ts` |
| including the required regression tests (success + error + delay). | `src/hooks/useAnnounce.ts` |
| * Falha ao ler perfil ou papeis: nao confundir com "sem permissao". */ | `src/hooks/useAuth.tsx` |
| * Mesma regra de "PlanoCarreira": requisito marcado como `done` conta como concluído. */ | `src/hooks/useCareerProgress.ts` |
| e da amostragem rotativa — o cliente apenas dispara e reporta. | `src/hooks/useClimate.ts` |
| O RPC aplica k-anonimato (mínimo 3 respondentes) — células suprimidas | `src/hooks/useClimate.ts` |
| O RPC aplica k-anonimato (minimo 3 respondentes) â€” grupos abaixo do piso | `src/hooks/useClimate.ts` |
| * As três leituras são independentes e habilitadas apenas quando há usuário | `src/hooks/useCycleConfig.ts` |
| RLS, rede ou permissão devolvia `data: null` e o Dashboard exibia KPIs zerados | `src/hooks/useDashboard.ts` |
| k-anonimato (mínimo de 3 respostas por célula) no servidor. O cliente NUNCA | `src/hooks/useEngagement.ts` |
| * Tamanho mínimo de célula aplicado pelo servidor. */ | `src/hooks/useEngagement.ts` |
| * k-anonimato mínimo aplicado pelas RPCs (default da Etapa G). */ | `src/hooks/useEngagementInsights.ts` |
| Não solicita permissão automaticamente — chama `request()` ou `auto=true`. | `src/hooks/useGeolocation.ts` |
| Modifier guard: must be exactly Alt+Shift+H (no Ctrl/Meta). | `src/hooks/useHighContrastShortcut.ts` |
| A RPC valida o perfil no servidor; aqui apenas evitamos chamadas inúteis. | `src/hooks/usePeopleAnalytics.ts` |
| * Per-user configurable limit for pinned items in Cmd+K. | `src/hooks/usePinnedLimit.ts` |
| a camada de badge/toast não re-renderize a lista quando apenas o metadado | `src/hooks/usePinnedSearches.ts` |
| principal para evitar re-render da lista quando apenas o histórico muda. | `src/hooks/usePinnedSearches.ts` |
| Sem `factorId`, devolve a média geral; com `factorId`, apenas aquele fator. | `src/hooks/usePulseTrend.ts` |
| populate the "Tipo" filter in the Rate Limit Hits tab so the options stay | `src/hooks/useRateLimitHitTypes.ts` |
| * Throttling: para evitar spam, no máximo 1 toast inicial a cada | `src/hooks/useRealtimeInstabilityToast.ts` |
| já visível continuam permitidas (mesmo `id`); apenas a primeira exibição | `src/hooks/useRealtimeInstabilityToast.ts` |
| totais consideram TODOS os reconhecimentos da organização, e não apenas | `src/hooks/useRecognition.ts` |
| * Não modifica nada — apenas leitura para a tela de diagnóstico em | `src/hooks/useSurveyDateDiagnostics.ts` |
| apenas alguns números. | `src/hooks/useTrainings.ts` |
| * Mesmo limite do bucket: 5 MB. */ | `src/hooks/atestados/types.ts` |
| * Mesmo limite da coluna `dias_afastamento`. */ | `src/hooks/atestados/types.ts` |
| Sem registro: o arquivo órfão não pode ficar no bucket. | `src/hooks/atestados/useMedicalCertificates.ts` |
| * Hard storage cap (absolute maximum). O soft-limit voltado ao usuário é | `src/hooks/pinned/constants.ts` |
| configurável via `usePinnedLimit` (5–50). Esta constante protege apenas o | `src/hooks/pinned/constants.ts` |
| visual; este módulo apenas espelha as mudanças no servidor (RPC atômica | `src/hooks/pinned/serverSync.ts` |
| apenas piscamos o badge de erro — não descartamos dados bons. | `src/hooks/pinned/store.ts` |
| * Cria um novo feriado (somente admins conseguem via RLS). | `src/hooks/ponto/useHolidays.ts` |
| na área autorizada — a regra mais restritiva é exigir a localização. | `src/hooks/ponto/usePerimeterConfig.ts` |
| dos cards (no máximo 90 dias) e serve de piso quando `compensation_window_days` | `src/hooks/ponto/usePonto.ts` |
| Regra: percorre `entries` do MAIS RECENTE ao mais antigo e retorna o | `src/hooks/ponto/usePonto.ts` |
| * Regra mais restritiva aplicada quando a configuração existe mas não pôde ser | `src/hooks/ponto/useShiftConfig.ts` |
| apenas em duração/intervalo, que não concedem nada. | `src/hooks/ponto/useShiftConfig.ts` |
| Erro de leitura não é ausência de configuração: aplica a regra mais | `src/hooks/ponto/useShiftConfig.ts` |
| `time_entries` conforme papel — este hook apenas orquestra a busca e | `src/hooks/ponto/useTeamAttendance.ts` |
| Falha aqui não deve reverter a decisão do gestor — apenas logamos | `src/hooks/ponto/useTimeAdjustments.ts` |
| Falha de rede/RLS não pode ser confundida com "não existe configuração" | `src/hooks/ponto/useTimeConfiguration.ts` |
| aplique a regra mais restritiva, jamais o padrão permissivo. | `src/hooks/ponto/useTimeConfiguration.ts` |
| * VALIDAÇÃO ESTRITA (date-only): rejeita datas calendarialmente inválidas | `src/lib/dates.ts` |
| ciclos de avaliação) deve passar por essas duas funções pra garantir | `src/lib/dates.ts` |
| * Validacao das variaveis de ambiente obrigatorias na entrada do app. | `src/lib/env.ts` |
| A mensagem cita apenas o NOME da variavel, nunca o valor. | `src/lib/env.ts` |
| de ponto pode ter centenas de milhares de linhas, e o antigo `.limit(1000)` | `src/lib/reportQuery.ts` |
| ao prefixo `v_` garante que apenas views analíticas — nunca tabelas | `src/lib/reportQuery.ts` |
| algo fora da allowlist — o chamador deve tratar isso como erro de definição. | `src/lib/reportQuery.ts` |
| ").limit(1); | `src/lib/reportQuery.ts` |
| tipo desde a v7. O objeto é mantido apenas como registro do que está ativo | `src/lib/routerFutureFlags.ts` |
| Returns null when the data is unrecoverable (validation failed or version is | `src/lib/storage-keys.ts` |
| * Validação de integridade das datas de uma pesquisa de clima ao reabrir | `src/lib/surveyDates.ts` |
| para string via `toLocalDateString`. Esse round-trip DEVE ser idempotente: | `src/lib/surveyDates.ts` |
| * Regra: coordenadas ausentes viram `null` no banco (não NaN, não 0). O | `src/lib/ponto/buildPontoInsert.ts` |
| - Interjornada: mínimo de 11h contínuas entre o `check_out` de um dia | `src/lib/ponto/cltCompliance.ts` |
| - Intervalo intrajornada: jornadas > 6h exigem no mínimo 1h de pausa | `src/lib/ponto/cltCompliance.ts` |
| Considera somente dias com jornada encerrada (`check_out` presente) | `src/lib/ponto/cltCompliance.ts` |
| * Minutos que excedem o teto positivo (0 se dentro do limite). */ | `src/lib/ponto/compensation.ts` |
| * Minutos que excedem o teto negativo (0 se dentro do limite). */ | `src/lib/ponto/compensation.ts` |
| * Deadline sugerida a partir de "hoje" para zerar o saldo. */ | `src/lib/ponto/compensation.ts` |
| meses arredondados para cima, com mínimo de 6 meses — o primeiro dia da | `src/lib/ponto/compensation.ts` |
| janela (dia 1 do mês de início) é usado como piso. Assim, quem tem prazo de | `src/lib/ponto/compensation.ts` |
| * Pure function — não faz I/O, apenas matemática determinística sobre o | `src/lib/ponto/compensation.ts` |
| * Nada aqui toca DOM ou hooks — o componente React apenas orquestra. | `src/lib/ponto/history.ts` |
| apenas os fatos; a UI decide como comunicar. | `src/lib/ponto/hoursBank.ts` |
| um usuário parado na porta da sede não deve ser marcado como "fora" só | `src/lib/ponto/perimeter.ts` |
| geolocalização configurada em `time_configurations`. Regra pura, sem | `src/lib/ponto/pontoGuard.ts` |
| - Considera apenas eventos cujo `entry_at` cai no MESMO dia local de `now`. | `src/lib/ponto/workedMinutes.ts` |
| contam apenas o primeiro par). | `src/lib/ponto/workedMinutes.ts` |
| * Marca a montagem de um chart no contador do indicador. Renderiza apenas | `src/pages/Clima.tsx` |
| * Este arquivo apenas consome `useDashboard()` e distribui os dados para as | `src/pages/Dashboard.tsx` |
| último anúncio capturado para validação visual. | `src/pages/DemoFeedbackAnnounce.tsx` |
| Exporta o conjunto filtrado inteiro (não apenas a página visível). | `src/pages/ReportRunner.tsx` |
| implícito por não ter texto significativo) — SR lê apenas o parágrafo. | `src/pages/dashboard/DashboardHeader.tsx` |
| * Lê os filtros do localStorage com validação estrita. Se algum campo estiver | `src/pages/notificacoes/persistence.ts` |
| - Validação do intervalo personalizado (De > Até); | `src/pages/notificacoes/useNotificacoesFilters.ts` |
| * O componente de página consome apenas valores derivados + setters — nada | `src/pages/notificacoes/useNotificacoesFilters.ts` |
| O certificado carrega jsPDF apenas quando ha um treinamento selecionado. | `src/pages/treinamentos/TreinamentosDialogs.tsx` |
| A IA apenas redige a explicação e prioriza as recomendações. | `supabase/functions/engagement-insights/index.ts` |
| Mesmo algoritmo de toLocalDateString (@/lib/dates): edge function não pode importar alias "@/". | `supabase/functions/engagement-insights/index.ts` |
| Somente a service_role (chave exata) ou o segredo de cron autorizam a execucao. | `supabase/functions/notify-sensitive-action-bursts/index.ts` |
| Sends training deadline notifications at D-7, D-3, D-1, D+0, D+7. | `supabase/functions/notify-training-deadlines/index.ts` |
| Compacta amostra para no máximo 60 dias | `supabase/functions/ponto-insights/index.ts` |
| nao pode ficar preso em pending para sempre. | `supabase/functions/webhook-dispatch/index.ts` |
| (apenas admins) | `supabase/migrations/20260419104353_55daeea4-24c6-41f8-8472-fe0118ff3c43.sql` |
| INTO _cfg FROM public.nine_box_configs WHERE is_default ORDER BY created_at LIMIT 1; | `supabase/migrations/20260726160634_a1f973d6-86f4-4f41-ae30-b8825109f5ef.sql` |
