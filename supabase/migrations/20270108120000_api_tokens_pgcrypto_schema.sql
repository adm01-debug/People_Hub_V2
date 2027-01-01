-- E081 (DB-010): qualifica extensão nas chamadas pgcrypto das funções de token de API.
-- Causa (E080): no Supabase a extensão pgcrypto fica no schema `extensions`, fora do
-- `search_path = public` das funções; sem qualificação, verify_api_token e create_api_token
-- falham com "function digest/gen_random_bytes does not exist" e a API pública responde 401.
-- Mesmas assinaturas, corpo, SECURITY DEFINER e search_path; CREATE OR REPLACE preserva grants.
BEGIN;

CREATE OR REPLACE FUNCTION public.create_api_token(_name TEXT, _scopes TEXT[] DEFAULT ARRAY[]::TEXT[], _expires_at TIMESTAMPTZ DEFAULT NULL)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _raw TEXT; _prefix TEXT; _hash TEXT; _id UUID;
BEGIN
  IF NOT has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Somente admin'; END IF;
  _raw := 'rh360_' || encode(extensions.gen_random_bytes(32), 'hex');
  _prefix := substring(_raw FROM 1 FOR 14);
  _hash := encode(extensions.digest(_raw, 'sha256'), 'hex');
  INSERT INTO public.api_tokens(name, token_prefix, token_hash, scopes, created_by, expires_at)
  VALUES (_name, _prefix, _hash, _scopes, auth.uid(), _expires_at) RETURNING id INTO _id;
  RETURN jsonb_build_object('id', _id, 'token', _raw, 'prefix', _prefix,
    'warning', 'Guarde este token — não será exibido novamente.');
END; $$;

CREATE OR REPLACE FUNCTION public.verify_api_token(_token TEXT)
RETURNS TABLE(token_id UUID, owner_id UUID, scopes TEXT[]) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _hash TEXT := encode(extensions.digest(_token, 'sha256'), 'hex');
BEGIN
  UPDATE public.api_tokens SET last_used_at = now()
    WHERE token_hash = _hash AND is_active
      AND (expires_at IS NULL OR expires_at > now()) AND revoked_at IS NULL;
  RETURN QUERY
    SELECT t.id, t.created_by, t.scopes FROM public.api_tokens t
    WHERE t.token_hash = _hash AND t.is_active
      AND (t.expires_at IS NULL OR t.expires_at > now()) AND t.revoked_at IS NULL;
END; $$;

COMMIT;