
-- Revoga EXECUTE de PUBLIC (anon) em funções SECURITY DEFINER sensíveis.
-- Todas essas funções já são chamadas apenas por usuários autenticados no frontend.
REVOKE EXECUTE ON FUNCTION public.cancel_leave_request(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.check_absence_overlap() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.check_cleanup_staleness() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_api_token(text, text[], timestamp with time zone) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.decide_leave_approval(uuid, text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.enqueue_webhook(text, jsonb) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_current_shift(uuid, date) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.leave_balance_remaining(uuid, uuid, integer) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.resend_compensation_alert(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.start_employee_onboarding(uuid, uuid, date, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.submit_leave_request(uuid, date, date, text, boolean, boolean) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.sync_asset_status() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.verify_api_token(text) FROM PUBLIC;

-- Garante EXECUTE apenas para authenticated nas funções RPC (as de trigger não precisam).
GRANT EXECUTE ON FUNCTION public.cancel_leave_request(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_api_token(text, text[], timestamp with time zone) TO authenticated;
GRANT EXECUTE ON FUNCTION public.decide_leave_approval(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_current_shift(uuid, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.leave_balance_remaining(uuid, uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.resend_compensation_alert(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_employee_onboarding(uuid, uuid, date, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_leave_request(uuid, date, date, text, boolean, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_api_token(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_webhook(text, jsonb) TO service_role;

-- Restringe diagnósticos administrativos a service_role (chamados só por rotas admin autenticadas + edge/cron).
REVOKE EXECUTE ON FUNCTION public.analyze_hot_tables() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_db_connections_stats() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_db_storage_stats(integer) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_slow_queries(integer) FROM authenticated;
