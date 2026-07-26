-- =========================================================
-- Etapa 3 — Calibração de notas (sessões de comitê)
-- =========================================================

CREATE TABLE public.calibration_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cycle_id uuid NOT NULL REFERENCES public.evaluation_cycles(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  scheduled_at timestamptz,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','in_progress','closed')),
  facilitator_id uuid NOT NULL,
  department text,
  notes text,
  closed_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.calibration_sessions TO authenticated;
GRANT ALL ON public.calibration_sessions TO service_role;

CREATE TABLE public.calibration_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.calibration_sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('facilitator','member','observer')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, user_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.calibration_participants TO authenticated;
GRANT ALL ON public.calibration_participants TO service_role;

CREATE TABLE public.calibration_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.calibration_sessions(id) ON DELETE CASCADE,
  evaluee_id uuid NOT NULL,
  original_score numeric(5,2),
  calibrated_score numeric(5,2),
  original_perf_box smallint CHECK (original_perf_box BETWEEN 1 AND 3),
  original_pot_box smallint CHECK (original_pot_box BETWEEN 1 AND 3),
  calibrated_perf_box smallint CHECK (calibrated_perf_box BETWEEN 1 AND 3),
  calibrated_pot_box smallint CHECK (calibrated_pot_box BETWEEN 1 AND 3),
  rationale text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','discussed','approved')),
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, evaluee_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.calibration_items TO authenticated;
GRANT ALL ON public.calibration_items TO service_role;

CREATE INDEX idx_calib_sessions_cycle ON public.calibration_sessions(cycle_id);
CREATE INDEX idx_calib_sessions_facilitator ON public.calibration_sessions(facilitator_id);
CREATE INDEX idx_calib_participants_session ON public.calibration_participants(session_id);
CREATE INDEX idx_calib_participants_user ON public.calibration_participants(user_id);
CREATE INDEX idx_calib_items_session ON public.calibration_items(session_id);
CREATE INDEX idx_calib_items_evaluee ON public.calibration_items(evaluee_id);

-- Helper: participação no comitê (evita recursão em RLS)
CREATE OR REPLACE FUNCTION public.is_calibration_participant(_session_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.calibration_participants p
    WHERE p.session_id = _session_id AND p.user_id = _user_id
  ) OR EXISTS (
    SELECT 1 FROM public.calibration_sessions s
    WHERE s.id = _session_id AND s.facilitator_id = _user_id
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_calibration_participant(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_calibration_participant(uuid, uuid) TO authenticated, service_role;

-- Helper: sessão encerrada
CREATE OR REPLACE FUNCTION public.is_calibration_session_closed(_session_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.calibration_sessions s
    WHERE s.id = _session_id AND s.status = 'closed'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_calibration_session_closed(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_calibration_session_closed(uuid) TO authenticated, service_role;

-- ===== RLS =====
ALTER TABLE public.calibration_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "calib_sessions_select" ON public.calibration_sessions
FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR facilitator_id = auth.uid()
  OR public.is_calibration_participant(id, auth.uid())
);

CREATE POLICY "calib_sessions_insert" ON public.calibration_sessions
FOR INSERT TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR (public.has_role(auth.uid(), 'gestor'::app_role) AND facilitator_id = auth.uid())
);

CREATE POLICY "calib_sessions_update" ON public.calibration_sessions
FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role) OR facilitator_id = auth.uid())
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role) OR facilitator_id = auth.uid());

CREATE POLICY "calib_sessions_delete" ON public.calibration_sessions
FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role) OR facilitator_id = auth.uid());

ALTER TABLE public.calibration_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "calib_participants_select" ON public.calibration_participants
FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR user_id = auth.uid()
  OR public.is_calibration_participant(session_id, auth.uid())
);

CREATE POLICY "calib_participants_write" ON public.calibration_participants
FOR ALL TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (SELECT 1 FROM public.calibration_sessions s WHERE s.id = session_id AND s.facilitator_id = auth.uid())
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (SELECT 1 FROM public.calibration_sessions s WHERE s.id = session_id AND s.facilitator_id = auth.uid())
);

ALTER TABLE public.calibration_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "calib_items_select" ON public.calibration_items
FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR public.is_calibration_participant(session_id, auth.uid())
  OR (evaluee_id = auth.uid() AND public.is_calibration_session_closed(session_id))
);

CREATE POLICY "calib_items_write" ON public.calibration_items
FOR ALL TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR public.is_calibration_participant(session_id, auth.uid())
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR public.is_calibration_participant(session_id, auth.uid())
);

-- ===== updated_at triggers =====
CREATE TRIGGER trg_calib_sessions_updated_at
BEFORE UPDATE ON public.calibration_sessions
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_calib_participants_updated_at
BEFORE UPDATE ON public.calibration_participants
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_calib_items_updated_at
BEFORE UPDATE ON public.calibration_items
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
