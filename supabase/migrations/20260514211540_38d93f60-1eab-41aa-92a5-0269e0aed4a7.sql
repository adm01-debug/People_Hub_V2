-- Revogar acesso de usuários autenticados comuns para funções puramente administrativas
REVOKE EXECUTE ON FUNCTION public.get_security_audit_log(integer, integer, text, text, text, text, text, timestamp with time zone, timestamp with time zone) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_security_audit_log(integer, integer) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_rate_limit_hits(integer, integer, text, timestamp with time zone, text, text, text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_cron_job_history(bigint, integer) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_cron_failures_recent(integer) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.cleanup_notification_rate_limits(integer, integer, boolean) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.update_security_alert_settings(text, integer, integer, integer) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_cleanup_run_log(integer) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_cleanup_recent_runs(integer) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_cron_run_details(integer) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_cron_jobs_status() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.run_cleanup_rate_limits_logged() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_rate_limit_hits_summary() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.explain_cleanup_rate_limits(text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_cleanup_job_runs(integer, timestamp with time zone) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.compare_cleanup_duration_around_index(integer, timestamp with time zone) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_cleanup_explain_log(integer) FROM authenticated;

-- Criar um papel ou usar a função has_role para controle fino dentro das funções seria o ideal,
-- mas por agora removemos o EXECUTE público para garantir que apenas o sistema ou chamadas autenticadas 
-- com privilégios de owner (que ignoram REVOKE para si mesmos) possam executar via Edge Functions/Backend.
-- Para o frontend chamar, ele precisaria de um GRANT específico que faremos baseado no papel 'admin'.

-- Nota: Funções como get_climate_metrics e get_survey_text_responses devem ser restritas 
-- apenas a quem tem permissão de ver os resultados das pesquisas.
REVOKE EXECUTE ON FUNCTION public.get_climate_metrics(uuid) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_survey_text_responses(uuid, text, integer, integer) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_survey_keyword_cloud(uuid, integer) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_climate_enps_history() FROM authenticated;

-- Manter acesso para autenticados em funções de uso geral:
-- get_my_email, has_role, is_profile_related, is_manager_of, replace_user_pinned, log_security_event, notify_user
