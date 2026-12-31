-- Reconcede EXECUTE as RPCs de diagnostico que o frontend chama e que foram
-- revogadas em 14/05/2026 sem nenhuma reconcessao posterior.
--
-- Causa raiz: o lote de 2026-05-14 (migrations 20260514211503, 20260514211523,
-- 20260514211540 e 20260514211556) revogou EXECUTE de um bloco enorme de funcoes
-- "internas". Quatro dessas funcoes, porem, sao chamadas por hooks do frontend:
--
--   get_cron_job_history(bigint, integer)                  -> src/hooks/useCronJobHistory.ts:32
--   get_cleanup_recent_runs(integer)                       -> src/hooks/useCleanupRecentRuns.ts:28
--   get_cleanup_run_log(integer)                           -> src/hooks/useCleanupRunLog.ts:30
--                                                             src/hooks/useCleanupDiagnostics.ts:81
--   update_security_alert_settings(text,int,int,int)       -> src/hooks/useSecurityAlertSettings.ts:68
--
-- Nenhuma migration posterior reconcedeu (verificado por grep em supabase/migrations/*.sql).
-- Resultado em runtime: "permission denied for function get_cleanup_run_log" etc.
--
-- Nao ha escalada de privilegio: as quatro sao SECURITY DEFINER e checam
-- public.has_role(auth.uid(), 'admin') internamente (20260421190023:19,
-- 20260421194143:21-22, 20260421192901:328, 20260422115051:227-229).
-- Um usuario nao-admin continua recebendo "admin only" / "not authorized".

GRANT EXECUTE ON FUNCTION public.get_cron_job_history(bigint, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_cleanup_recent_runs(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_cleanup_run_log(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_security_alert_settings(text, integer, integer, integer) TO authenticated;
