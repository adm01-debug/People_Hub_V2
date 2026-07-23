
-- Funções auxiliares internas — usadas apenas por RLS policies/triggers (SECURITY DEFINER),
-- não devem ser chamáveis diretamente por usuários finais.
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_manager_of(uuid, uuid) FROM authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_profile_related(uuid) FROM authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_my_manager_id() FROM authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.log_security_event(text, text, uuid, uuid, jsonb, jsonb) FROM authenticated, PUBLIC;
