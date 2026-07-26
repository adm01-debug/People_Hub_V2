-- ============================================================
-- Etapa 1 — Avaliação 360º configurável
-- ============================================================

-- 1) Configuração do ciclo -----------------------------------
ALTER TABLE public.evaluation_cycles
  ADD COLUMN IF NOT EXISTS cycle_kind text NOT NULL DEFAULT '360',
  ADD COLUMN IF NOT EXISTS scale_min integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS scale_max integer NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS weight_self numeric(5,2) NOT NULL DEFAULT 20,
  ADD COLUMN IF NOT EXISTS weight_manager numeric(5,2) NOT NULL DEFAULT 40,
  ADD COLUMN IF NOT EXISTS weight_peer numeric(5,2) NOT NULL DEFAULT 25,
  ADD COLUMN IF NOT EXISTS weight_subordinate numeric(5,2) NOT NULL DEFAULT 15,
  ADD COLUMN IF NOT EXISTS anonymous_peer boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS anonymous_subordinate boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS max_peers integer NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS submission_deadline date;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'evaluation_cycles_kind_check'
  ) THEN
    ALTER TABLE public.evaluation_cycles
      ADD CONSTRAINT evaluation_cycles_kind_check
      CHECK (cycle_kind IN ('90', '180', '360'));
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'evaluation_cycles_scale_check'
  ) THEN
    ALTER TABLE public.evaluation_cycles
      ADD CONSTRAINT evaluation_cycles_scale_check
      CHECK (scale_max > scale_min AND scale_min >= 0 AND scale_max <= 10);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'evaluation_cycles_maxpeers_check'
  ) THEN
    ALTER TABLE public.evaluation_cycles
      ADD CONSTRAINT evaluation_cycles_maxpeers_check
      CHECK (max_peers BETWEEN 0 AND 20);
  END IF;
END $$;

-- 2) Competências: ativo / ordem -----------------------------
ALTER TABLE public.competencies
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS position integer NOT NULL DEFAULT 0;

-- 3) Competências por ciclo com peso -------------------------
CREATE TABLE IF NOT EXISTS public.cycle_competencies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cycle_id uuid NOT NULL REFERENCES public.evaluation_cycles(id) ON DELETE CASCADE,
  competency_id uuid NOT NULL REFERENCES public.competencies(id) ON DELETE CASCADE,
  weight numeric(5,2) NOT NULL DEFAULT 1,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cycle_id, competency_id),
  CONSTRAINT cycle_competencies_weight_check CHECK (weight > 0 AND weight <= 100)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.cycle_competencies TO authenticated;
GRANT ALL ON public.cycle_competencies TO service_role;

ALTER TABLE public.cycle_competencies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "View cycle competencies" ON public.cycle_competencies;
CREATE POLICY "View cycle competencies" ON public.cycle_competencies
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Admins manage cycle competencies" ON public.cycle_competencies;
CREATE POLICY "Admins manage cycle competencies" ON public.cycle_competencies
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX IF NOT EXISTS idx_cycle_competencies_cycle
  ON public.cycle_competencies(cycle_id, position);

DROP TRIGGER IF EXISTS trg_cycle_competencies_updated ON public.cycle_competencies;
CREATE TRIGGER trg_cycle_competencies_updated
  BEFORE UPDATE ON public.cycle_competencies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4) Anonimato por avaliação ---------------------------------
ALTER TABLE public.evaluations
  ADD COLUMN IF NOT EXISTS is_anonymous boolean NOT NULL DEFAULT false;

-- 5) Geração da matriz de avaliadores ------------------------
CREATE OR REPLACE FUNCTION public.generate_cycle_assignments(_cycle_id uuid)
RETURNS TABLE(out_created integer, out_skipped integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _cycle public.evaluation_cycles%ROWTYPE;
  _created integer := 0;
  _skipped integer := 0;
  _evaluee record;
  _peer record;
  _sub record;
  _peer_count integer;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO _cycle FROM public.evaluation_cycles WHERE id = _cycle_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ciclo não encontrado';
  END IF;
  IF _cycle.status = 'closed' THEN
    RAISE EXCEPTION 'ciclo encerrado — não é possível gerar avaliações';
  END IF;

  FOR _evaluee IN SELECT id, manager_id, department FROM public.profiles LOOP
    -- Autoavaliação (todos os tipos de ciclo)
    INSERT INTO public.evaluations (cycle_id, evaluator_id, evaluee_id, type, is_anonymous)
    VALUES (_cycle_id, _evaluee.id, _evaluee.id, 'self', false)
    ON CONFLICT (cycle_id, evaluator_id, evaluee_id, type) DO NOTHING;
    IF FOUND THEN _created := _created + 1; ELSE _skipped := _skipped + 1; END IF;

    -- Gestor
    IF _evaluee.manager_id IS NOT NULL THEN
      INSERT INTO public.evaluations (cycle_id, evaluator_id, evaluee_id, type, is_anonymous)
      VALUES (_cycle_id, _evaluee.manager_id, _evaluee.id, 'manager', false)
      ON CONFLICT (cycle_id, evaluator_id, evaluee_id, type) DO NOTHING;
      IF FOUND THEN _created := _created + 1; ELSE _skipped := _skipped + 1; END IF;
    END IF;

    -- Pares (180 e 360): mesmo gestor OU mesmo departamento
    IF _cycle.cycle_kind IN ('180', '360') AND _cycle.max_peers > 0 THEN
      _peer_count := 0;
      FOR _peer IN
        SELECT p.id FROM public.profiles p
        WHERE p.id <> _evaluee.id
          AND (
            (_evaluee.manager_id IS NOT NULL AND p.manager_id = _evaluee.manager_id)
            OR (_evaluee.department IS NOT NULL AND p.department = _evaluee.department)
          )
        ORDER BY p.full_name
        LIMIT _cycle.max_peers
      LOOP
        INSERT INTO public.evaluations (cycle_id, evaluator_id, evaluee_id, type, is_anonymous)
        VALUES (_cycle_id, _peer.id, _evaluee.id, 'peer', _cycle.anonymous_peer)
        ON CONFLICT (cycle_id, evaluator_id, evaluee_id, type) DO NOTHING;
        IF FOUND THEN _created := _created + 1; ELSE _skipped := _skipped + 1; END IF;
        _peer_count := _peer_count + 1;
      END LOOP;
    END IF;

    -- Liderados (360)
    IF _cycle.cycle_kind = '360' THEN
      FOR _sub IN SELECT p.id FROM public.profiles p WHERE p.manager_id = _evaluee.id LOOP
        INSERT INTO public.evaluations (cycle_id, evaluator_id, evaluee_id, type, is_anonymous)
        VALUES (_cycle_id, _sub.id, _evaluee.id, 'subordinate', _cycle.anonymous_subordinate)
        ON CONFLICT (cycle_id, evaluator_id, evaluee_id, type) DO NOTHING;
        IF FOUND THEN _created := _created + 1; ELSE _skipped := _skipped + 1; END IF;
      END LOOP;
    END IF;
  END LOOP;

  out_created := _created;
  out_skipped := _skipped;
  RETURN NEXT;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.generate_cycle_assignments(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.generate_cycle_assignments(uuid) TO authenticated;

-- 6) Progresso do ciclo --------------------------------------
CREATE OR REPLACE FUNCTION public.get_cycle_progress(_cycle_id uuid)
RETURNS TABLE(
  out_type text,
  out_total bigint,
  out_submitted bigint,
  out_in_progress bigint,
  out_pending bigint,
  out_completion_pct numeric
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF NOT (public.has_role(auth.uid(), 'admin'::app_role)
          OR public.has_role(auth.uid(), 'gestor'::app_role)) THEN
    RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    e.type::text,
    COUNT(*)::bigint,
    COUNT(*) FILTER (WHERE e.status = 'submitted')::bigint,
    COUNT(*) FILTER (WHERE e.status = 'in_progress')::bigint,
    COUNT(*) FILTER (WHERE e.status = 'pending')::bigint,
    ROUND((COUNT(*) FILTER (WHERE e.status = 'submitted')::numeric
           / NULLIF(COUNT(*), 0)) * 100, 1)
  FROM public.evaluations e
  WHERE e.cycle_id = _cycle_id
  GROUP BY e.type
  ORDER BY e.type;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.get_cycle_progress(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_cycle_progress(uuid) TO authenticated;

-- 7) Nota consolidada ponderada ------------------------------
CREATE OR REPLACE FUNCTION public.get_weighted_scores(_cycle_id uuid)
RETURNS TABLE(
  out_evaluee_id uuid,
  out_evaluee_name text,
  out_department text,
  out_score_self numeric,
  out_score_manager numeric,
  out_score_peer numeric,
  out_score_subordinate numeric,
  out_final_score numeric,
  out_evaluations_submitted integer
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _c public.evaluation_cycles%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  SELECT * INTO _c FROM public.evaluation_cycles WHERE id = _cycle_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ciclo não encontrado';
  END IF;

  RETURN QUERY
  WITH rated AS (
    -- média ponderada das competências por avaliação
    SELECT
      e.id,
      e.evaluee_id,
      e.type,
      SUM(r.rating * COALESCE(cc.weight, 1)) / NULLIF(SUM(COALESCE(cc.weight, 1)), 0) AS score
    FROM public.evaluations e
    JOIN public.evaluation_ratings r ON r.evaluation_id = e.id
    LEFT JOIN public.cycle_competencies cc
      ON cc.cycle_id = e.cycle_id AND cc.competency_id = r.competency_id
    WHERE e.cycle_id = _cycle_id AND e.status = 'submitted'
    GROUP BY e.id, e.evaluee_id, e.type
  ),
  per_type AS (
    SELECT evaluee_id, type, AVG(score) AS score, COUNT(*)::int AS n
    FROM rated GROUP BY evaluee_id, type
  ),
  agg AS (
    SELECT
      pt.evaluee_id,
      MAX(pt.score) FILTER (WHERE pt.type = 'self') AS s_self,
      MAX(pt.score) FILTER (WHERE pt.type = 'manager') AS s_manager,
      MAX(pt.score) FILTER (WHERE pt.type = 'peer') AS s_peer,
      MAX(pt.score) FILTER (WHERE pt.type = 'subordinate') AS s_sub,
      SUM(pt.n)::int AS n_total
    FROM per_type pt GROUP BY pt.evaluee_id
  )
  SELECT
    a.evaluee_id,
    p.full_name,
    p.department,
    ROUND(a.s_self, 2),
    ROUND(a.s_manager, 2),
    ROUND(a.s_peer, 2),
    ROUND(a.s_sub, 2),
    ROUND(
      (COALESCE(a.s_self, 0) * CASE WHEN a.s_self IS NULL THEN 0 ELSE _c.weight_self END
       + COALESCE(a.s_manager, 0) * CASE WHEN a.s_manager IS NULL THEN 0 ELSE _c.weight_manager END
       + COALESCE(a.s_peer, 0) * CASE WHEN a.s_peer IS NULL THEN 0 ELSE _c.weight_peer END
       + COALESCE(a.s_sub, 0) * CASE WHEN a.s_sub IS NULL THEN 0 ELSE _c.weight_subordinate END)
      / NULLIF(
          (CASE WHEN a.s_self IS NULL THEN 0 ELSE _c.weight_self END
           + CASE WHEN a.s_manager IS NULL THEN 0 ELSE _c.weight_manager END
           + CASE WHEN a.s_peer IS NULL THEN 0 ELSE _c.weight_peer END
           + CASE WHEN a.s_sub IS NULL THEN 0 ELSE _c.weight_subordinate END), 0),
      2),
    a.n_total
  FROM agg a
  JOIN public.profiles p ON p.id = a.evaluee_id
  WHERE public.has_role(auth.uid(), 'admin'::app_role)
     OR public.is_manager_of(auth.uid(), a.evaluee_id)
     OR a.evaluee_id = auth.uid()
  ORDER BY 8 DESC NULLS LAST;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.get_weighted_scores(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_weighted_scores(uuid) TO authenticated;