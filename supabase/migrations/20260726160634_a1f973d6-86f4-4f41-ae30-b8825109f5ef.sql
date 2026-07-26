-- =========================================================
-- Etapa 2 — Nine Box
-- =========================================================

CREATE TABLE public.nine_box_configs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  is_default boolean NOT NULL DEFAULT false,
  perf_axis_label text NOT NULL DEFAULT 'Desempenho',
  pot_axis_label text NOT NULL DEFAULT 'Potencial',
  perf_low_max numeric(5,2) NOT NULL DEFAULT 2.99,
  perf_mid_max numeric(5,2) NOT NULL DEFAULT 3.99,
  pot_low_max numeric(5,2) NOT NULL DEFAULT 2.99,
  pot_mid_max numeric(5,2) NOT NULL DEFAULT 3.99,
  quadrant_labels jsonb NOT NULL DEFAULT '{
    "1_1":"Risco","2_1":"Eficaz","3_1":"Alta performance",
    "1_2":"Questionável","2_2":"Mantenedor","3_2":"Forte performance",
    "1_3":"Enigma","2_3":"Crescimento","3_3":"Estrela"
  }'::jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT nine_box_perf_ranges_check CHECK (perf_low_max < perf_mid_max),
  CONSTRAINT nine_box_pot_ranges_check CHECK (pot_low_max < pot_mid_max)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.nine_box_configs TO authenticated;
GRANT ALL ON public.nine_box_configs TO service_role;
ALTER TABLE public.nine_box_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "nine_box_configs_select_auth" ON public.nine_box_configs
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "nine_box_configs_admin_write" ON public.nine_box_configs
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE UNIQUE INDEX uniq_nine_box_default ON public.nine_box_configs (is_default) WHERE is_default;

CREATE TRIGGER trg_nine_box_configs_updated_at
  BEFORE UPDATE ON public.nine_box_configs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Posicionamentos definidos pelo comitê
CREATE TABLE public.nine_box_placements (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  cycle_id uuid NOT NULL REFERENCES public.evaluation_cycles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  config_id uuid REFERENCES public.nine_box_configs(id) ON DELETE SET NULL,
  perf_box smallint NOT NULL CHECK (perf_box BETWEEN 1 AND 3),
  pot_box smallint NOT NULL CHECK (pot_box BETWEEN 1 AND 3),
  perf_score numeric(5,2),
  pot_score numeric(5,2),
  notes text,
  placed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cycle_id, user_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.nine_box_placements TO authenticated;
GRANT ALL ON public.nine_box_placements TO service_role;
ALTER TABLE public.nine_box_placements ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_nine_box_placements_cycle ON public.nine_box_placements (cycle_id);
CREATE INDEX idx_nine_box_placements_user ON public.nine_box_placements (user_id);

CREATE POLICY "nine_box_placements_admin_all" ON public.nine_box_placements
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "nine_box_placements_manager_select" ON public.nine_box_placements
  FOR SELECT TO authenticated
  USING (public.is_manager_of(auth.uid(), user_id) OR user_id = auth.uid());

CREATE POLICY "nine_box_placements_manager_insert" ON public.nine_box_placements
  FOR INSERT TO authenticated
  WITH CHECK (public.is_manager_of(auth.uid(), user_id) AND placed_by = auth.uid());

CREATE POLICY "nine_box_placements_manager_update" ON public.nine_box_placements
  FOR UPDATE TO authenticated
  USING (public.is_manager_of(auth.uid(), user_id))
  WITH CHECK (public.is_manager_of(auth.uid(), user_id));

CREATE TRIGGER trg_nine_box_placements_updated_at
  BEFORE UPDATE ON public.nine_box_placements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.nine_box_configs (name, is_default)
VALUES ('Padrão RH360', true);

-- =========================================================
-- RPC: matriz consolidada do ciclo
-- =========================================================
CREATE OR REPLACE FUNCTION public.get_nine_box_matrix(_cycle_id uuid, _config_id uuid DEFAULT NULL)
RETURNS TABLE(
  out_user_id uuid,
  out_full_name text,
  out_department text,
  out_job_title text,
  out_avatar_url text,
  out_perf_score numeric,
  out_pot_score numeric,
  out_suggested_perf_box smallint,
  out_suggested_pot_box smallint,
  out_final_perf_box smallint,
  out_final_pot_box smallint,
  out_notes text,
  out_placed_by uuid,
  out_config_id uuid
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _cfg public.nine_box_configs%ROWTYPE;
  _is_admin boolean;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  _is_admin := public.has_role(auth.uid(), 'admin'::app_role);

  IF _config_id IS NULL THEN
    SELECT * INTO _cfg FROM public.nine_box_configs WHERE is_default ORDER BY created_at LIMIT 1;
  ELSE
    SELECT * INTO _cfg FROM public.nine_box_configs WHERE id = _config_id;
  END IF;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'configuração do nine box não encontrada';
  END IF;

  RETURN QUERY
  WITH scores AS (
    SELECT s.out_evaluee_id AS uid, s.out_final_score AS score
    FROM public.get_weighted_scores(_cycle_id) s
  ),
  base AS (
    SELECT
      p.id,
      p.full_name,
      p.department,
      p.job_title,
      p.avatar_url,
      sc.score AS perf,
      pl.perf_box, pl.pot_box, pl.perf_score AS pl_perf, pl.pot_score AS pl_pot,
      pl.notes, pl.placed_by
    FROM public.profiles p
    LEFT JOIN scores sc ON sc.uid = p.id
    LEFT JOIN public.nine_box_placements pl ON pl.user_id = p.id AND pl.cycle_id = _cycle_id
    WHERE _is_admin
       OR p.id = auth.uid()
       OR public.is_manager_of(auth.uid(), p.id)
  )
  SELECT
    b.id,
    b.full_name,
    b.department,
    b.job_title,
    b.avatar_url,
    COALESCE(b.pl_perf, b.perf)::numeric,
    b.pl_pot::numeric,
    CASE
      WHEN COALESCE(b.pl_perf, b.perf) IS NULL THEN NULL
      WHEN COALESCE(b.pl_perf, b.perf) <= _cfg.perf_low_max THEN 1::smallint
      WHEN COALESCE(b.pl_perf, b.perf) <= _cfg.perf_mid_max THEN 2::smallint
      ELSE 3::smallint
    END,
    CASE
      WHEN b.pl_pot IS NULL THEN NULL
      WHEN b.pl_pot <= _cfg.pot_low_max THEN 1::smallint
      WHEN b.pl_pot <= _cfg.pot_mid_max THEN 2::smallint
      ELSE 3::smallint
    END,
    b.perf_box,
    b.pot_box,
    b.notes,
    b.placed_by,
    _cfg.id
  FROM base b
  ORDER BY b.full_name;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_nine_box_matrix(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_nine_box_matrix(uuid, uuid) TO authenticated, service_role;