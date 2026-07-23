
-- Trigger functions e jobs internos — não devem ser expostos como RPC ao usuário final.
REVOKE EXECUTE ON FUNCTION public.check_absence_overlap() FROM authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.sync_asset_status() FROM authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.check_cleanup_staleness() FROM authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.enqueue_webhook(text, jsonb) FROM authenticated, PUBLIC;
