
CREATE TABLE public.api_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  token_prefix TEXT NOT NULL UNIQUE,
  token_hash TEXT NOT NULL UNIQUE,
  scopes TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  created_by UUID NOT NULL,
  last_used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  revoked_at TIMESTAMPTZ,
  revoked_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_api_tokens_hash ON public.api_tokens(token_hash) WHERE is_active;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.api_tokens TO authenticated;
GRANT ALL ON public.api_tokens TO service_role;
ALTER TABLE public.api_tokens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "api_tokens admin only" ON public.api_tokens FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_api_tokens_updated_at BEFORE UPDATE ON public.api_tokens FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Cria token (retorna o valor cru apenas uma vez)
CREATE OR REPLACE FUNCTION public.create_api_token(_name TEXT, _scopes TEXT[] DEFAULT ARRAY[]::TEXT[], _expires_at TIMESTAMPTZ DEFAULT NULL)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _raw TEXT; _prefix TEXT; _hash TEXT; _id UUID;
BEGIN
  IF NOT has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Somente admin'; END IF;
  _raw := 'rh360_' || encode(gen_random_bytes(32), 'hex');
  _prefix := substring(_raw FROM 1 FOR 14);
  _hash := encode(digest(_raw, 'sha256'), 'hex');
  INSERT INTO public.api_tokens(name, token_prefix, token_hash, scopes, created_by, expires_at)
  VALUES (_name, _prefix, _hash, _scopes, auth.uid(), _expires_at) RETURNING id INTO _id;
  RETURN jsonb_build_object('id', _id, 'token', _raw, 'prefix', _prefix,
    'warning', 'Guarde este token — não será exibido novamente.');
END; $$;
GRANT EXECUTE ON FUNCTION public.create_api_token TO authenticated;

-- Verifica token (usado por edge functions)
CREATE OR REPLACE FUNCTION public.verify_api_token(_token TEXT)
RETURNS TABLE(token_id UUID, owner_id UUID, scopes TEXT[]) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _hash TEXT := encode(digest(_token, 'sha256'), 'hex');
BEGIN
  UPDATE public.api_tokens SET last_used_at = now()
    WHERE token_hash = _hash AND is_active
      AND (expires_at IS NULL OR expires_at > now()) AND revoked_at IS NULL;
  RETURN QUERY
    SELECT t.id, t.created_by, t.scopes FROM public.api_tokens t
    WHERE t.token_hash = _hash AND t.is_active
      AND (t.expires_at IS NULL OR t.expires_at > now()) AND t.revoked_at IS NULL;
END; $$;
GRANT EXECUTE ON FUNCTION public.verify_api_token TO service_role;

-- Webhook subscriptions
CREATE TABLE public.webhook_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  target_url TEXT NOT NULL,
  events TEXT[] NOT NULL,
  secret TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  headers JSONB NOT NULL DEFAULT '{}'::JSONB,
  max_retries INTEGER NOT NULL DEFAULT 3,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_wh_sub_active ON public.webhook_subscriptions(is_active) WHERE is_active;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.webhook_subscriptions TO authenticated;
GRANT ALL ON public.webhook_subscriptions TO service_role;
ALTER TABLE public.webhook_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wh_sub admin only" ON public.webhook_subscriptions FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_wh_sub_updated_at BEFORE UPDATE ON public.webhook_subscriptions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.webhook_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.webhook_subscriptions(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','delivered','failed','abandoned')),
  attempt_count INTEGER NOT NULL DEFAULT 0,
  last_response_code INTEGER,
  last_response_body TEXT,
  next_retry_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_wh_del_sub ON public.webhook_deliveries(subscription_id, created_at DESC);
CREATE INDEX idx_wh_del_pending ON public.webhook_deliveries(status, next_retry_at) WHERE status IN ('pending','failed');
GRANT SELECT, INSERT, UPDATE ON public.webhook_deliveries TO authenticated;
GRANT ALL ON public.webhook_deliveries TO service_role;
ALTER TABLE public.webhook_deliveries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wh_del admin only" ON public.webhook_deliveries FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_wh_del_updated_at BEFORE UPDATE ON public.webhook_deliveries FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.api_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_id UUID REFERENCES public.api_tokens(id) ON DELETE SET NULL,
  method TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  status_code INTEGER,
  ip_address TEXT,
  user_agent TEXT,
  duration_ms INTEGER,
  request_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_api_audit_token ON public.api_audit_log(token_id, created_at DESC);
GRANT SELECT, INSERT ON public.api_audit_log TO authenticated;
GRANT ALL ON public.api_audit_log TO service_role;
ALTER TABLE public.api_audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "api_audit admin read" ON public.api_audit_log FOR SELECT TO authenticated
  USING (has_role(auth.uid(),'admin'));
CREATE POLICY "api_audit insert svc" ON public.api_audit_log FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(),'admin'));

-- Função para enfileirar webhook (utilizada por triggers futuras)
CREATE OR REPLACE FUNCTION public.enqueue_webhook(_event_type TEXT, _payload JSONB)
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _count INTEGER := 0; _sub RECORD;
BEGIN
  FOR _sub IN SELECT id FROM public.webhook_subscriptions
    WHERE is_active AND _event_type = ANY(events) LOOP
    INSERT INTO public.webhook_deliveries(subscription_id, event_type, payload, next_retry_at)
    VALUES (_sub.id, _event_type, _payload, now());
    _count := _count + 1;
  END LOOP;
  RETURN _count;
END; $$;
GRANT EXECUTE ON FUNCTION public.enqueue_webhook TO service_role;
