-- ============================================================
-- Etapa B — Pesquisas de Pulso: cadência recorrente + amostragem rotativa
-- ============================================================

ALTER TABLE public.climate_surveys
  ADD COLUMN IF NOT EXISTS parent_survey_id uuid REFERENCES public.climate_surveys(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS sample_percent smallint NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS auto_recur boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS occurrence_number integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS last_generated_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'climate_surveys_sample_percent_check'
  ) THEN
    ALTER TABLE public.climate_surveys
      ADD CONSTRAINT climate_surveys_sample_percent_check
      CHECK (sample_percent BETWEEN 1 AND 100);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_climate_surveys_parent ON public.climate_surveys(parent_survey_id);
CREATE INDEX IF NOT EXISTS idx_climate_surveys_auto_recur
  ON public.climate_surveys(auto_recur, status) WHERE auto_recur;

-- ------------------------------------------------------------
-- generate_pulse_occurrence: clona a pesquisa de pulso para a
-- próxima janela da cadência e sorteia a amostra rotativa.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.generate_pulse_occurrence(
  _survey_id uuid,
  _force boolean DEFAULT false
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  src            public.climate_surveys%ROWTYPE;
  v_root         uuid;
  v_span         integer;
  v_step         interval;
  v_start        date;
  v_end          date;
  v_new_id       uuid;
  v_occ          integer;
  v_audience     integer;
  v_take         integer;
  v_is_admin     boolean;
BEGIN
  -- Autorização: admin autenticado OU chamada interna sem sessão (cron/service_role).
  v_is_admin := auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin'::app_role);
  IF NOT v_is_admin THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  SELECT * INTO src FROM public.climate_surveys WHERE id = _survey_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'survey % not found', _survey_id;
  END IF;
  IF src.survey_kind <> 'pulse' THEN
    RAISE EXCEPTION 'survey % is not a pulse survey', _survey_id;
  END IF;
  IF src.recurrence = 'none' THEN
    RAISE EXCEPTION 'survey % has no recurrence configured', _survey_id;
  END IF;

  v_root := COALESCE(src.parent_survey_id, src.id);

  v_step := CASE src.recurrence
              WHEN 'weekly'   THEN interval '7 days'
              WHEN 'biweekly' THEN interval '14 days'
              WHEN 'monthly'  THEN interval '1 month'
            END;

  -- Janela: mantém a mesma duração da ocorrência de origem.
  v_span  := GREATEST(0, src.end_date - src.start_date);
  v_start := (src.start_date + v_step)::date;
  v_end   := (v_start + v_span)::date;

  -- Idempotência: não recria uma ocorrência já existente para a mesma janela.
  IF NOT _force AND EXISTS (
    SELECT 1 FROM public.climate_surveys c
    WHERE COALESCE(c.parent_survey_id, c.id) = v_root
      AND c.start_date = v_start
  ) THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(MAX(c.occurrence_number), 0) + 1 INTO v_occ
  FROM public.climate_surveys c
  WHERE COALESCE(c.parent_survey_id, c.id) = v_root;

  INSERT INTO public.climate_surveys (
    name, description, start_date, end_date, status, is_anonymous,
    survey_kind, recurrence, created_by, parent_survey_id,
    sample_percent, auto_recur, occurrence_number
  ) VALUES (
    src.name, src.description, v_start, v_end, 'active', src.is_anonymous,
    'pulse', src.recurrence, src.created_by, v_root,
    src.sample_percent, src.auto_recur, v_occ
  )
  RETURNING id INTO v_new_id;

  -- Clona as perguntas preservando ordem, tipo, opções e vínculo com o fator.
  INSERT INTO public.survey_questions (survey_id, text, type, position, options, dimension, factor_id)
  SELECT v_new_id, q.text, q.type, q.position, q.options, q.dimension, q.factor_id
  FROM public.survey_questions q
  WHERE q.survey_id = src.id
  ORDER BY q.position;

  -- --------------------------------------------------------
  -- Amostragem rotativa: prioriza quem foi menos convidado nas
  -- ocorrências anteriores da série e desempata aleatoriamente.
  -- --------------------------------------------------------
  SELECT count(*) INTO v_audience FROM public.profiles;
  v_take := GREATEST(1, CEIL(v_audience * src.sample_percent / 100.0)::int);

  INSERT INTO public.survey_participants (survey_id, user_id)
  SELECT v_new_id, p.id
  FROM public.profiles p
  LEFT JOIN LATERAL (
    SELECT count(*) AS invites
    FROM public.survey_participants sp
    JOIN public.climate_surveys c ON c.id = sp.survey_id
    WHERE sp.user_id = p.id
      AND COALESCE(c.parent_survey_id, c.id) = v_root
  ) h ON true
  ORDER BY COALESCE(h.invites, 0) ASC, random()
  LIMIT v_take
  ON CONFLICT (survey_id, user_id) DO NOTHING;

  UPDATE public.climate_surveys
     SET last_generated_at = now()
   WHERE id = src.id;

  RETURN v_new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.generate_pulse_occurrence(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.generate_pulse_occurrence(uuid, boolean) TO authenticated, service_role;

-- ------------------------------------------------------------
-- generate_due_pulse_occurrences: varre séries com auto_recur e
-- gera a próxima ocorrência das que já venceram a janela.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.generate_due_pulse_occurrences()
RETURNS TABLE (source_survey_id uuid, new_survey_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r      record;
  v_new  uuid;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  FOR r IN
    -- Última ocorrência de cada série ativa com recorrência automática.
    SELECT DISTINCT ON (COALESCE(c.parent_survey_id, c.id)) c.id, c.end_date
    FROM public.climate_surveys c
    WHERE c.survey_kind = 'pulse'
      AND c.auto_recur
      AND c.recurrence <> 'none'
    ORDER BY COALESCE(c.parent_survey_id, c.id), c.occurrence_number DESC
  LOOP
    IF r.end_date < CURRENT_DATE THEN
      v_new := public.generate_pulse_occurrence(r.id, false);
      IF v_new IS NOT NULL THEN
        source_survey_id := r.id;
        new_survey_id := v_new;
        RETURN NEXT;
      END IF;
    END IF;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.generate_due_pulse_occurrences() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.generate_due_pulse_occurrences() TO authenticated, service_role;