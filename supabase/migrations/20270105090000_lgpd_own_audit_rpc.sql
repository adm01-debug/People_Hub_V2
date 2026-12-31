-- Auditoria do exercício de direitos do titular (LGPD).
-- log_security_event() tem EXECUTE revogado de `authenticated` (20260723153721),
-- então o titular precisa de um RPC próprio, restrito à própria linha.

CREATE OR REPLACE FUNCTION public.log_own_security_event(
  _action text,
  _target_table text DEFAULT NULL,
  _target_id uuid DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF _action IS NULL OR length(trim(_action)) = 0 THEN
    RAISE EXCEPTION 'Invalid action';
  END IF;

  INSERT INTO public.security_audit_log (
    actor_id, actor_email, action, target_table, target_id, target_user_id
  ) VALUES (
    _uid, auth.email(), _action, _target_table, _target_id, _uid
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.log_own_security_event(text, text, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.log_own_security_event(text, text, uuid) TO authenticated;
