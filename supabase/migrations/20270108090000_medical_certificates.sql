-- E481: atestados/afastamentos do colaborador no People_Hub_V2 (equivalente portado do My Place).
-- Fluxo: colaborador envia (com imagem/PDF) -> pendente; DP/gestor do autor decide manualmente; nao ha efeito no ponto/folha.

-- E481: checagens de permissao inline. As policies rodam com o papel da sessao
-- (authenticated) e has_role/is_manager_of foram revogadas de authenticated por
-- 20260723153721_0470eb19, entao depender delas deixaria estas policies sem efeito.
DROP FUNCTION IF EXISTS public.is_medical_certificate_reviewer(uuid);
CREATE FUNCTION public.is_medical_certificate_reviewer(_viewer uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $fn$
  SELECT _viewer IS NOT NULL AND (
    EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = _viewer AND ur.role = 'admin')
  );
$fn$;

REVOKE EXECUTE ON FUNCTION public.is_medical_certificate_reviewer(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_medical_certificate_reviewer(uuid) TO authenticated, service_role;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('atestados', 'atestados', false, 5242880, ARRAY['image/jpeg','image/png','image/webp','application/pdf'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "atestados_insert_own" ON storage.objects;
CREATE POLICY "atestados_insert_own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'atestados' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "atestados_select_own_or_reviewer" ON storage.objects;
CREATE POLICY "atestados_select_own_or_reviewer" ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'atestados'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_medical_certificate_reviewer(auth.uid())
      OR EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = (storage.foldername(name))[1]::uuid AND p.manager_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "atestados_update_own" ON storage.objects;
CREATE POLICY "atestados_update_own" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'atestados' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'atestados' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "atestados_delete_own_or_admin" ON storage.objects;
CREATE POLICY "atestados_delete_own_or_admin" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'atestados' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_medical_certificate_reviewer(auth.uid())));

CREATE TABLE IF NOT EXISTS public.medical_certificates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('medico','odontologico','acompanhamento','maternidade','paternidade','luto','casamento','outros')),
  data_inicial DATE NOT NULL,
  dias_afastamento INTEGER NOT NULL CHECK (dias_afastamento BETWEEN 1 AND 365),
  cid TEXT CHECK (cid IS NULL OR length(cid) <= 10),
  medico_nome TEXT,
  medico_crm TEXT,
  anexo_path TEXT,
  observacao TEXT,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','validado','recusado','cancelado')),
  observacao_rh TEXT,
  validador_id UUID REFERENCES public.profiles(id),
  validado_em TIMESTAMPTZ,
  idempotency_key UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS medical_certificates_user_idempotency_idx
  ON public.medical_certificates (user_id, idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS medical_certificates_user_date_idx ON public.medical_certificates (user_id, data_inicial DESC);
CREATE INDEX IF NOT EXISTS medical_certificates_pending_idx ON public.medical_certificates (status) WHERE status = 'pendente';

ALTER TABLE public.medical_certificates ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.medical_certificates TO authenticated;
GRANT ALL ON public.medical_certificates TO service_role;

DROP POLICY IF EXISTS "medical_certificates_select" ON public.medical_certificates;
CREATE POLICY "medical_certificates_select" ON public.medical_certificates FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_medical_certificate_reviewer(auth.uid()) OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = medical_certificates.user_id AND p.manager_id = auth.uid()));

DROP POLICY IF EXISTS "medical_certificates_insert_own" ON public.medical_certificates;
CREATE POLICY "medical_certificates_insert_own" ON public.medical_certificates FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND status = 'pendente');

DROP POLICY IF EXISTS "medical_certificates_update" ON public.medical_certificates;
CREATE POLICY "medical_certificates_update" ON public.medical_certificates FOR UPDATE TO authenticated
  USING ((user_id = auth.uid() AND status = 'pendente') OR public.is_medical_certificate_reviewer(auth.uid()) OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = medical_certificates.user_id AND p.manager_id = auth.uid()))
  WITH CHECK ((user_id = auth.uid() AND status IN ('pendente','cancelado')) OR public.is_medical_certificate_reviewer(auth.uid()) OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = medical_certificates.user_id AND p.manager_id = auth.uid()));

DROP POLICY IF EXISTS "medical_certificates_delete_own_pending" ON public.medical_certificates;
CREATE POLICY "medical_certificates_delete_own_pending" ON public.medical_certificates FOR DELETE TO authenticated
  USING (user_id = auth.uid() AND status = 'pendente');

DROP TRIGGER IF EXISTS medical_certificates_touch_updated_at ON public.medical_certificates;
CREATE TRIGGER medical_certificates_touch_updated_at BEFORE UPDATE ON public.medical_certificates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public._notify_medical_certificate_reviewers()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  _manager uuid;
  _name text;
BEGIN
  SELECT p.full_name, p.manager_id INTO _name, _manager FROM public.profiles p WHERE p.id = NEW.user_id;
  _name := COALESCE(NULLIF(btrim(_name), ''), 'Um colaborador');
  IF _manager IS NOT NULL AND _manager <> NEW.user_id THEN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (_manager, 'system', 'Novo atestado',
      left(_name || ' enviou um atestado de ' || NEW.dias_afastamento || ' dia(s).', 2000), '/atestados');
  END IF;
  INSERT INTO public.notifications (user_id, type, title, message, link)
  SELECT ur.user_id, 'system', 'Novo atestado',
    left(_name || ' enviou um atestado de ' || NEW.dias_afastamento || ' dia(s).', 2000), '/atestados'
  FROM public.user_roles ur
  WHERE ur.role = 'admin' AND ur.user_id <> NEW.user_id
    AND (_manager IS NULL OR ur.user_id <> _manager);
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS medical_certificates_notify_reviewers ON public.medical_certificates;
CREATE TRIGGER medical_certificates_notify_reviewers AFTER INSERT ON public.medical_certificates
  FOR EACH ROW EXECUTE FUNCTION public._notify_medical_certificate_reviewers();

CREATE OR REPLACE FUNCTION public._notify_medical_certificate_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'pendente' THEN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (
      NEW.user_id,
      'system',
      CASE NEW.status
        WHEN 'validado' THEN 'Atestado validado'
        WHEN 'recusado' THEN 'Atestado recusado'
        ELSE 'Atestado cancelado'
      END,
      CASE NEW.status
        WHEN 'validado' THEN 'Seu atestado foi validado pelo DP.'
        WHEN 'recusado' THEN COALESCE(NULLIF(btrim(NEW.observacao_rh), ''), 'Seu atestado foi recusado pelo DP.')
        ELSE 'Seu atestado foi cancelado.'
      END,
      '/atestados'
    );
  END IF;
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS medical_certificates_notify_status ON public.medical_certificates;
CREATE TRIGGER medical_certificates_notify_status AFTER UPDATE ON public.medical_certificates
  FOR EACH ROW EXECUTE FUNCTION public._notify_medical_certificate_status();

CREATE OR REPLACE FUNCTION public.submit_medical_certificate(
  _tipo text,
  _data_inicial date,
  _dias_afastamento integer,
  _cid text DEFAULT NULL,
  _medico_nome text DEFAULT NULL,
  _medico_crm text DEFAULT NULL,
  _observacao text DEFAULT NULL,
  _anexo_path text DEFAULT NULL,
  _idempotency_key uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  _uid uuid := auth.uid();
  _id uuid;
  _cid text := NULLIF(upper(btrim(COALESCE(_cid, ''))), '');
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;
  IF _tipo IS NULL OR NOT (_tipo = ANY (ARRAY['medico','odontologico','acompanhamento','maternidade','paternidade','luto','casamento','outros'])) THEN
    RAISE EXCEPTION 'Tipo de atestado inválido';
  END IF;
  IF _data_inicial IS NULL THEN
    RAISE EXCEPTION 'Informe a data inicial do atestado';
  END IF;
  IF _dias_afastamento IS NULL OR _dias_afastamento < 1 OR _dias_afastamento > 365 THEN
    RAISE EXCEPTION 'Informe ao menos 1 dia (máximo 365)';
  END IF;
  IF _cid IS NOT NULL AND length(_cid) > 10 THEN
    RAISE EXCEPTION 'CID deve ter no máximo 10 caracteres';
  END IF;
  IF _anexo_path IS NOT NULL THEN
    IF split_part(_anexo_path, '/', 1) <> _uid::text OR NOT EXISTS (
      SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'atestados' AND o.name = _anexo_path
    ) THEN
      RAISE EXCEPTION 'Anexo inválido ou não encontrado';
    END IF;
  END IF;
  IF _idempotency_key IS NOT NULL THEN
    SELECT mc.id INTO _id FROM public.medical_certificates mc
    WHERE mc.user_id = _uid AND mc.idempotency_key = _idempotency_key;
    IF _id IS NOT NULL THEN
      RETURN _id;
    END IF;
  END IF;
  INSERT INTO public.medical_certificates (
    user_id, tipo, data_inicial, dias_afastamento, cid, medico_nome, medico_crm, observacao, anexo_path, idempotency_key
  ) VALUES (
    _uid, _tipo, _data_inicial, _dias_afastamento, _cid,
    NULLIF(btrim(COALESCE(_medico_nome, '')), ''), NULLIF(btrim(COALESCE(_medico_crm, '')), ''),
    NULLIF(btrim(COALESCE(_observacao, '')), ''), _anexo_path, _idempotency_key
  )
  ON CONFLICT (user_id, idempotency_key) WHERE idempotency_key IS NOT NULL DO NOTHING
  RETURNING id INTO _id;
  IF _id IS NULL THEN
    SELECT mc.id INTO _id FROM public.medical_certificates mc
    WHERE mc.user_id = _uid AND mc.idempotency_key = _idempotency_key;
  END IF;
  RETURN _id;
END;
$fn$;

CREATE OR REPLACE FUNCTION public.decide_medical_certificate(
  _id uuid,
  _decision text,
  _note text DEFAULT NULL
)
RETURNS public.medical_certificates
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  _uid uuid := auth.uid();
  _row public.medical_certificates;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;
  IF _decision NOT IN ('validado', 'recusado') THEN
    RAISE EXCEPTION 'Decisão inválida';
  END IF;
  SELECT * INTO _row FROM public.medical_certificates WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Atestado não encontrado';
  END IF;
  IF NOT (public.is_medical_certificate_reviewer(_uid) OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = _row.user_id AND p.manager_id = _uid)) THEN
    RAISE EXCEPTION 'Sem permissão para decidir este atestado';
  END IF;
  IF _row.status <> 'pendente' THEN
    RAISE EXCEPTION 'Este atestado já foi decidido (%)', _row.status;
  END IF;
  UPDATE public.medical_certificates
  SET status = _decision, observacao_rh = NULLIF(btrim(COALESCE(_note, '')), ''), validador_id = _uid, validado_em = now()
  WHERE id = _id
  RETURNING * INTO _row;
  RETURN _row;
END;
$fn$;

CREATE OR REPLACE FUNCTION public.cancel_medical_certificate(_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  _uid uuid := auth.uid();
  _row public.medical_certificates;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;
  SELECT * INTO _row FROM public.medical_certificates WHERE id = _id FOR UPDATE;
  IF NOT FOUND OR _row.user_id <> _uid THEN
    RAISE EXCEPTION 'Atestado não encontrado';
  END IF;
  IF _row.status <> 'pendente' THEN
    RAISE EXCEPTION 'Atestado já decidido não pode ser cancelado';
  END IF;
  UPDATE public.medical_certificates SET status = 'cancelado' WHERE id = _id;
END;
$fn$;

REVOKE ALL ON FUNCTION public.submit_medical_certificate(text, date, integer, text, text, text, text, text, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.submit_medical_certificate(text, date, integer, text, text, text, text, text, uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.decide_medical_certificate(uuid, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.decide_medical_certificate(uuid, text, text) TO authenticated;
REVOKE ALL ON FUNCTION public.cancel_medical_certificate(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cancel_medical_certificate(uuid) TO authenticated;
