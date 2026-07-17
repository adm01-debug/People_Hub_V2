
-- ETAPA 4: Turnos e Escalas
CREATE TABLE public.work_shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  break_minutes INTEGER NOT NULL DEFAULT 60 CHECK (break_minutes >= 0),
  tolerance_minutes INTEGER NOT NULL DEFAULT 10 CHECK (tolerance_minutes >= 0),
  days_of_week INTEGER[] NOT NULL DEFAULT ARRAY[1,2,3,4,5],
  color TEXT NOT NULL DEFAULT '#3b82f6',
  is_night_shift BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.work_shifts TO authenticated;
GRANT ALL ON public.work_shifts TO service_role;
ALTER TABLE public.work_shifts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "shifts read all" ON public.work_shifts FOR SELECT TO authenticated USING (true);
CREATE POLICY "shifts write admin" ON public.work_shifts FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_work_shifts_updated_at BEFORE UPDATE ON public.work_shifts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.employee_work_shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  shift_id UUID NOT NULL REFERENCES public.work_shifts(id) ON DELETE RESTRICT,
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  effective_to DATE,
  assigned_by UUID,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (effective_to IS NULL OR effective_to >= effective_from)
);
CREATE INDEX idx_ews_user_range ON public.employee_work_shifts(user_id, effective_from, effective_to);
CREATE INDEX idx_ews_shift ON public.employee_work_shifts(shift_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.employee_work_shifts TO authenticated;
GRANT ALL ON public.employee_work_shifts TO service_role;
ALTER TABLE public.employee_work_shifts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ews read self manager admin" ON public.employee_work_shifts FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), user_id));
CREATE POLICY "ews write admin" ON public.employee_work_shifts FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_ews_updated_at BEFORE UPDATE ON public.employee_work_shifts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.get_current_shift(_user_id UUID, _on_date DATE DEFAULT CURRENT_DATE)
RETURNS TABLE (
  shift_id UUID, name TEXT, code TEXT,
  start_time TIME, end_time TIME,
  break_minutes INTEGER, tolerance_minutes INTEGER,
  days_of_week INTEGER[], is_night_shift BOOLEAN
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id, s.name, s.code, s.start_time, s.end_time,
         s.break_minutes, s.tolerance_minutes, s.days_of_week, s.is_night_shift
    FROM public.employee_work_shifts ews
    JOIN public.work_shifts s ON s.id = ews.shift_id
    WHERE ews.user_id = _user_id
      AND ews.effective_from <= _on_date
      AND (ews.effective_to IS NULL OR ews.effective_to >= _on_date)
      AND s.is_active
    ORDER BY ews.effective_from DESC
    LIMIT 1;
$$;
GRANT EXECUTE ON FUNCTION public.get_current_shift TO authenticated;

-- Seeds padrão
INSERT INTO public.work_shifts (name, code, start_time, end_time, break_minutes, days_of_week)
VALUES
  ('Comercial (8h-17h)', 'COM_8_17', '08:00', '17:00', 60, ARRAY[1,2,3,4,5]),
  ('Manhã (7h-13h)', 'MANHA', '07:00', '13:00', 0, ARRAY[1,2,3,4,5]),
  ('Tarde (13h-19h)', 'TARDE', '13:00', '19:00', 0, ARRAY[1,2,3,4,5]),
  ('Noturno (22h-6h)', 'NOTURNO', '22:00', '06:00', 60, ARRAY[1,2,3,4,5])
ON CONFLICT (code) DO NOTHING;
UPDATE public.work_shifts SET is_night_shift = TRUE WHERE code = 'NOTURNO';
