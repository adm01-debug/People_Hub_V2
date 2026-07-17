
-- ETAPA 3: Gestão de Ausências — Workflow multi-nível + dias fracionados + trigger de saldo

-- 1) Tabela leave_request_days: dias fracionados de cada ausência
CREATE TABLE public.leave_request_days (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  absence_id UUID NOT NULL REFERENCES public.absences(id) ON DELETE CASCADE,
  work_date DATE NOT NULL,
  duration NUMERIC(3,2) NOT NULL DEFAULT 1.0 CHECK (duration IN (0.25, 0.5, 0.75, 1.0)),
  period TEXT NOT NULL DEFAULT 'full' CHECK (period IN ('full','morning','afternoon')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (absence_id, work_date)
);
CREATE INDEX idx_lrd_absence ON public.leave_request_days(absence_id);
CREATE INDEX idx_lrd_date ON public.leave_request_days(work_date);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leave_request_days TO authenticated;
GRANT ALL ON public.leave_request_days TO service_role;
ALTER TABLE public.leave_request_days ENABLE ROW LEVEL SECURITY;
CREATE POLICY "lrd read via absence" ON public.leave_request_days FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.absences a WHERE a.id = absence_id
    AND (a.user_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), a.user_id))));
CREATE POLICY "lrd write via absence owner or admin" ON public.leave_request_days FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.absences a WHERE a.id = absence_id
    AND ((a.user_id = auth.uid() AND a.status = 'pendente') OR has_role(auth.uid(),'admin'))))
  WITH CHECK (EXISTS (SELECT 1 FROM public.absences a WHERE a.id = absence_id
    AND ((a.user_id = auth.uid() AND a.status = 'pendente') OR has_role(auth.uid(),'admin'))));
CREATE TRIGGER trg_lrd_updated_at BEFORE UPDATE ON public.leave_request_days
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2) Tabela leave_approvals: cadeia multi-nível
CREATE TABLE public.leave_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  absence_id UUID NOT NULL REFERENCES public.absences(id) ON DELETE CASCADE,
  level INTEGER NOT NULL CHECK (level >= 1 AND level <= 5),
  approver_id UUID,
  approver_role TEXT NOT NULL CHECK (approver_role IN ('manager','hr','admin','director')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','skipped')),
  decided_at TIMESTAMPTZ,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (absence_id, level)
);
CREATE INDEX idx_la_absence ON public.leave_approvals(absence_id, level);
CREATE INDEX idx_la_approver ON public.leave_approvals(approver_id, status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leave_approvals TO authenticated;
GRANT ALL ON public.leave_approvals TO service_role;
ALTER TABLE public.leave_approvals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "la read stakeholders" ON public.leave_approvals FOR SELECT TO authenticated
  USING (approver_id = auth.uid() OR has_role(auth.uid(),'admin')
    OR EXISTS (SELECT 1 FROM public.absences a WHERE a.id = absence_id
      AND (a.user_id = auth.uid() OR is_manager_of(auth.uid(), a.user_id))));
CREATE POLICY "la update approver or admin" ON public.leave_approvals FOR UPDATE TO authenticated
  USING (approver_id = auth.uid() OR has_role(auth.uid(),'admin'))
  WITH CHECK (approver_id = auth.uid() OR has_role(auth.uid(),'admin'));
CREATE POLICY "la insert admin or system" ON public.leave_approvals FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_la_updated_at BEFORE UPDATE ON public.leave_approvals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3) Função para verificar saldo disponível
CREATE OR REPLACE FUNCTION public.leave_balance_remaining(_user_id UUID, _leave_type_id UUID, _year INTEGER)
RETURNS NUMERIC LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(
    (SELECT entitled_days + carried_over_days FROM public.leave_entitlements
      WHERE user_id = _user_id AND leave_type_id = _leave_type_id AND period_year = _year), 0)
    - COALESCE(
    (SELECT SUM(d.duration) FROM public.absences a
      JOIN public.leave_request_days d ON d.absence_id = a.id
      WHERE a.user_id = _user_id AND a.leave_type_id = _leave_type_id
        AND a.status = 'aprovada' AND EXTRACT(YEAR FROM d.work_date)::int = _year), 0);
$$;
GRANT EXECUTE ON FUNCTION public.leave_balance_remaining TO authenticated;

-- 4) Trigger: detectar sobreposição de ausências aprovadas/pendentes
CREATE OR REPLACE FUNCTION public.check_absence_overlap()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IN ('pendente','aprovada') THEN
    IF EXISTS (
      SELECT 1 FROM public.absences a
      WHERE a.user_id = NEW.user_id
        AND a.id <> NEW.id
        AND a.status IN ('pendente','aprovada')
        AND daterange(a.start_date, a.end_date, '[]') && daterange(NEW.start_date, NEW.end_date, '[]')
    ) THEN
      RAISE EXCEPTION 'Já existe ausência ativa nesse intervalo (sobreposição não permitida)';
    END IF;
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_absences_overlap ON public.absences;
CREATE TRIGGER trg_absences_overlap BEFORE INSERT OR UPDATE OF start_date, end_date, status
  ON public.absences FOR EACH ROW EXECUTE FUNCTION public.check_absence_overlap();

-- 5) RPC submit_leave_request: cria absence + days + approval chain + notifica
CREATE OR REPLACE FUNCTION public.submit_leave_request(
  _leave_type_id UUID,
  _start_date DATE,
  _end_date DATE,
  _reason TEXT DEFAULT NULL,
  _half_day_start BOOLEAN DEFAULT FALSE,
  _half_day_end BOOLEAN DEFAULT FALSE
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _absence_id UUID;
  _uid UUID := auth.uid();
  _lt RECORD;
  _d DATE;
  _dur NUMERIC(3,2);
  _period TEXT;
  _mgr UUID;
  _total NUMERIC := 0;
  _balance NUMERIC;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Não autenticado'; END IF;
  SELECT * INTO _lt FROM public.leave_types WHERE id = _leave_type_id AND is_active;
  IF NOT FOUND THEN RAISE EXCEPTION 'Tipo de ausência inválido'; END IF;
  IF _end_date < _start_date THEN RAISE EXCEPTION 'Data final anterior à inicial'; END IF;

  -- criar absence base
  INSERT INTO public.absences(user_id, type, leave_type_id, start_date, end_date, reason, status)
  VALUES (_uid, COALESCE(_lt.code,'outro'), _leave_type_id, _start_date, _end_date, _reason,
          CASE WHEN _lt.requires_approval THEN 'pendente' ELSE 'aprovada' END)
  RETURNING id INTO _absence_id;

  -- inserir dias (ignora fim-de-semana simples: Sáb=6, Dom=0)
  _d := _start_date;
  WHILE _d <= _end_date LOOP
    IF EXTRACT(DOW FROM _d) NOT IN (0,6) THEN
      _dur := 1.0; _period := 'full';
      IF _d = _start_date AND _half_day_start THEN _dur := 0.5; _period := 'afternoon'; END IF;
      IF _d = _end_date AND _half_day_end THEN _dur := 0.5; _period := 'morning'; END IF;
      INSERT INTO public.leave_request_days(absence_id, work_date, duration, period)
      VALUES (_absence_id, _d, _dur, _period);
      _total := _total + _dur;
    END IF;
    _d := _d + 1;
  END LOOP;

  -- validar saldo se tipo pago com direito anual > 0
  IF _lt.default_annual_days > 0 THEN
    _balance := public.leave_balance_remaining(_uid, _leave_type_id, EXTRACT(YEAR FROM _start_date)::int);
    IF _balance < _total THEN
      RAISE EXCEPTION 'Saldo insuficiente: disponível % dia(s), solicitado %', _balance, _total;
    END IF;
  END IF;

  -- cadeia de aprovação (se necessário)
  IF _lt.requires_approval THEN
    -- Nível 1: manager direto (se existir)
    SELECT manager_id INTO _mgr FROM public.profiles WHERE user_id = _uid;
    IF _mgr IS NOT NULL THEN
      INSERT INTO public.leave_approvals(absence_id, level, approver_id, approver_role, status)
      VALUES (_absence_id, 1, _mgr, 'manager', 'pending');
      PERFORM public.notify_user(_mgr, 'leave_request', 'Nova solicitação de ausência',
        'Você tem uma solicitação de ausência para aprovar.', jsonb_build_object('absence_id', _absence_id));
    ELSE
      -- fallback: sem manager, admin decide
      INSERT INTO public.leave_approvals(absence_id, level, approver_id, approver_role, status)
      VALUES (_absence_id, 1, NULL, 'admin', 'pending');
    END IF;
  END IF;

  RETURN _absence_id;
END; $$;
GRANT EXECUTE ON FUNCTION public.submit_leave_request TO authenticated;

-- 6) RPC decide_leave_approval: aprova/rejeita um nível
CREATE OR REPLACE FUNCTION public.decide_leave_approval(
  _approval_id UUID,
  _decision TEXT,
  _comment TEXT DEFAULT NULL
) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid UUID := auth.uid();
  _appr RECORD;
  _next_level INTEGER;
  _absence RECORD;
BEGIN
  IF _decision NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'Decisão inválida'; END IF;
  SELECT * INTO _appr FROM public.leave_approvals WHERE id = _approval_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Aprovação não encontrada'; END IF;
  IF _appr.status <> 'pending' THEN RAISE EXCEPTION 'Aprovação já decidida'; END IF;
  IF _appr.approver_id IS NOT NULL AND _appr.approver_id <> _uid AND NOT has_role(_uid,'admin') THEN
    RAISE EXCEPTION 'Sem permissão para decidir esta aprovação';
  END IF;

  UPDATE public.leave_approvals
    SET status = _decision, decided_at = now(), comment = _comment,
        approver_id = COALESCE(approver_id, _uid)
    WHERE id = _approval_id;

  SELECT * INTO _absence FROM public.absences WHERE id = _appr.absence_id;

  IF _decision = 'rejected' THEN
    UPDATE public.absences SET status = 'rejeitada', reviewed_by = _uid, reviewed_at = now()
      WHERE id = _appr.absence_id;
    PERFORM public.notify_user(_absence.user_id, 'leave_rejected', 'Ausência rejeitada',
      'Sua solicitação de ausência foi rejeitada.', jsonb_build_object('absence_id', _absence.id));
  ELSE
    -- ver se há próximo nível pendente
    SELECT MIN(level) INTO _next_level FROM public.leave_approvals
      WHERE absence_id = _appr.absence_id AND status = 'pending';
    IF _next_level IS NULL THEN
      -- todas aprovadas
      UPDATE public.absences SET status = 'aprovada', reviewed_by = _uid, reviewed_at = now()
        WHERE id = _appr.absence_id;
      PERFORM public.notify_user(_absence.user_id, 'leave_approved', 'Ausência aprovada',
        'Sua solicitação de ausência foi aprovada.', jsonb_build_object('absence_id', _absence.id));
    END IF;
  END IF;
END; $$;
GRANT EXECUTE ON FUNCTION public.decide_leave_approval TO authenticated;

-- 7) RPC cancel_leave_request: dono cancela
CREATE OR REPLACE FUNCTION public.cancel_leave_request(_absence_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _a RECORD;
BEGIN
  SELECT * INTO _a FROM public.absences WHERE id = _absence_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ausência não encontrada'; END IF;
  IF _a.user_id <> auth.uid() AND NOT has_role(auth.uid(),'admin') THEN
    RAISE EXCEPTION 'Sem permissão para cancelar';
  END IF;
  IF _a.status NOT IN ('pendente','aprovada') THEN
    RAISE EXCEPTION 'Ausência não cancelável no status atual';
  END IF;
  UPDATE public.absences SET status = 'cancelada' WHERE id = _absence_id;
  UPDATE public.leave_approvals SET status = 'skipped'
    WHERE absence_id = _absence_id AND status = 'pending';
END; $$;
GRANT EXECUTE ON FUNCTION public.cancel_leave_request TO authenticated;
