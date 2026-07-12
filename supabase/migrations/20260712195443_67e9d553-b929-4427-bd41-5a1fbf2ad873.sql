
CREATE TABLE public.absences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('ferias','atestado','licenca','folga','home_office','outro')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','aprovada','rejeitada','cancelada')),
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);

GRANT SELECT, INSERT, UPDATE ON public.absences TO authenticated;
GRANT ALL ON public.absences TO service_role;

ALTER TABLE public.absences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own absences or managers see their team"
  ON public.absences FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR public.is_manager_of(auth.uid(), user_id)
  );

CREATE POLICY "Users can request their own absences"
  ON public.absences FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND status = 'pendente');

CREATE POLICY "Owner can cancel or managers/admins can review"
  ON public.absences FOR UPDATE TO authenticated
  USING (
    (user_id = auth.uid() AND status IN ('pendente'))
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR public.is_manager_of(auth.uid(), user_id)
  )
  WITH CHECK (
    (user_id = auth.uid() AND status IN ('pendente','cancelada'))
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR public.is_manager_of(auth.uid(), user_id)
  );

CREATE INDEX idx_absences_user_date ON public.absences(user_id, start_date);
CREATE INDEX idx_absences_status ON public.absences(status);

CREATE TRIGGER absences_touch_updated_at
  BEFORE UPDATE ON public.absences
  FOR EACH ROW EXECUTE FUNCTION public._touch_alert_settings();
