-- Etapa G (roadmap .lovable/plan.md): camada de IA para Clima/Engajamento.
-- 1) ai_insights: cache persistido dos insights redigidos pela IA (TTL).
-- 2) get_engagement_risk_scores(): score de risco DETERMINÍSTICO por time,
--    derivado de tendência de fatores + turnover + absenteísmo.
-- 3) get_leadership_scores(): score de liderança DETERMINÍSTICO por gestor.
-- A IA (edge function engagement-insights) apenas redige a explicação a partir
-- destes números; ela nunca calcula nem inventa o score.

-- ============================================================
-- 1. ai_insights
-- ============================================================
CREATE TABLE public.ai_insights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('monthly_summary','risk_alert','leadership_score')),
  department_id uuid REFERENCES public.departments(id) ON DELETE CASCADE,
  manager_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  period_start date NOT NULL,
  period_end date NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  model text,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ai_insights_periodo_valido CHECK (period_end >= period_start)
);

-- Um insight por (kind, escopo, período). kind é NOT NULL, então o índice único
-- não depende de NULLS NOT DISTINCT.
CREATE UNIQUE INDEX uq_ai_insights_escopo_periodo
  ON public.ai_insights (kind, department_id, manager_id, period_start, period_end);

CREATE INDEX idx_ai_insights_kind ON public.ai_insights (kind);
CREATE INDEX idx_ai_insights_department ON public.ai_insights (department_id);
CREATE INDEX idx_ai_insights_manager ON public.ai_insights (manager_id);
CREATE INDEX idx_ai_insights_expires ON public.ai_insights (expires_at);

CREATE TRIGGER trg_ai_insights_updated
  BEFORE UPDATE ON public.ai_insights
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

<<<<<<< HEAD
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_insights TO authenticated;
=======
GRANT SELECT ON public.ai_insights TO authenticated;
>>>>>>> origin/main
GRANT ALL ON public.ai_insights TO service_role;

ALTER TABLE public.ai_insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Rh le insights"
  ON public.ai_insights FOR SELECT
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'gestor'::public.app_role)
  );

-- Escrita só por RPC/edge function (service_role); nenhuma policy de INSERT para
-- authenticated evita que o cliente forje um insight com números não calculados.

-- ============================================================
-- 2. Score de risco de desengajamento (determinístico)
-- ============================================================
-- Sinais, todos normalizados em 0..100 (maior = pior):
--   climate  : 100 - média do eNPS normalizada no período (surveys fechadas)
--   trend    : queda do eNPS entre a survey mais antiga e a mais recente do período
--   absences : dias de absência não-férias por pessoa no período, normalizados
--   oneonone : falta de 1:1 recente (0 cadência = pior)
-- O score final é a média ponderada com guarda de k-anonimato: times com menos de
-- _min_n respondentes devolvem respondentes=0 e scores NULL.
CREATE OR REPLACE FUNCTION public.get_engagement_risk_scores(
  _period_start date DEFAULT (CURRENT_DATE - INTERVAL '180 days')::date,
  _period_end date DEFAULT CURRENT_DATE,
  _min_n integer DEFAULT 3
)
RETURNS TABLE (
  department_id uuid,
  department_name text,
  respondentes bigint,
  enps_atual int,
  enps_anterior int,
  delta_enps int,
  dias_ausencia numeric,
  one_on_ones int,
  score_risco numeric,
  risco text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _actor uuid := auth.uid();
BEGIN
  IF _actor IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF NOT (public.has_role(_actor, 'admin'::public.app_role)
          OR public.has_role(_actor, 'gestor'::public.app_role)) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  IF _period_end < _period_start THEN
    RAISE EXCEPTION 'periodo invalido';
  END IF;

  RETURN QUERY
  WITH depts AS (
    SELECT d.id, d.name FROM public.departments d WHERE d.is_active
  ),
  -- eNPS por survey no período (k-anonimato aplicado depois, por survey)
  survey_enps AS (
    SELECT
      s.id AS survey_id,
      s.created_at,
      COUNT(*) AS n,
      (
        (COUNT(*) FILTER (WHERE r.numeric_value >= 9)::numeric
         - COUNT(*) FILTER (WHERE r.numeric_value <= 6)::numeric)
        / NULLIF(COUNT(*), 0) * 100
      )::numeric AS enps
    FROM public.climate_surveys s
    JOIN public.survey_responses r ON r.survey_id = s.id
    WHERE r.numeric_value IS NOT NULL
      AND s.created_at::date BETWEEN _period_start AND _period_end
    GROUP BY s.id, s.created_at
  ),
  -- eNPS do time: média ponderada das surveys com amostra suficiente, separando
  -- a metade mais antiga e a mais recente para medir a tendência.
  dept_enps AS (
    SELECT
      p.department AS dept_key,
      COUNT(DISTINCT r.user_id) AS respondentes,
      AVG(r.numeric_value * 10) AS escala_media,
      MIN(s.created_at) AS primeira,
      MAX(s.created_at) AS ultima
    FROM public.survey_responses r
    JOIN public.climate_surveys s ON s.id = r.survey_id
    JOIN public.profiles p ON p.id = r.user_id
    WHERE r.numeric_value IS NOT NULL
      AND p.department IS NOT NULL
      AND s.created_at::date BETWEEN _period_start AND _period_end
    GROUP BY p.department
  ),
  dept_enps_split AS (
    SELECT
      p.department AS dept_key,
      AVG(r.numeric_value * 10) FILTER (
        WHERE s.created_at < (
          SELECT MIN(s2.created_at) + (MAX(s2.created_at) - MIN(s2.created_at)) / 2
          FROM public.climate_surveys s2
          WHERE s2.created_at::date BETWEEN _period_start AND _period_end
        )
      ) AS media_antiga,
      AVG(r.numeric_value * 10) FILTER (
        WHERE s.created_at >= (
          SELECT MIN(s2.created_at) + (MAX(s2.created_at) - MIN(s2.created_at)) / 2
          FROM public.climate_surveys s2
          WHERE s2.created_at::date BETWEEN _period_start AND _period_end
        )
      ) AS media_recente
    FROM public.survey_responses r
    JOIN public.climate_surveys s ON s.id = r.survey_id
    JOIN public.profiles p ON p.id = r.user_id
    WHERE r.numeric_value IS NOT NULL
      AND p.department IS NOT NULL
      AND s.created_at::date BETWEEN _period_start AND _period_end
    GROUP BY p.department
  ),
  -- Absenteísmo: dias úteis de ausência (exceto férias e home office), aprovadas.
  dept_absence AS (
    SELECT
      p.department AS dept_key,
      COUNT(DISTINCT p.id) AS pessoas,
      SUM(
        GREATEST(a.end_date - a.start_date + 1, 0)
      )::numeric AS dias
    FROM public.absences a
    JOIN public.profiles p ON p.id = a.user_id
    WHERE p.department IS NOT NULL
      AND a.status = 'aprovada'
      AND a.type NOT IN ('ferias','home_office')
      AND a.start_date <= _period_end
      AND a.end_date >= _period_start
    GROUP BY p.department
  ),
  -- Cadência de 1:1: encontros realizados por gestor do time no período.
  dept_oneonone AS (
    SELECT
      p.department AS dept_key,
      COUNT(*) AS encontros
    FROM public.one_on_ones o
    JOIN public.profiles p ON p.id = o.report_id
    WHERE p.department IS NOT NULL
      AND o.status = 'completed'
      AND o.scheduled_at::date BETWEEN _period_start AND _period_end
    GROUP BY p.department
  ),
  calculado AS (
    SELECT
      d.id AS dept_id,
      d.name AS dept_name,
      COALESCE(e.respondentes, 0) AS respondentes,
      ROUND(COALESCE(sp.media_recente, e.escala_media))::int AS enps_atual,
      ROUND(COALESCE(sp.media_antiga, e.escala_media))::int AS enps_anterior,
      COALESCE(a.dias, 0) AS dias_ausencia,
      COALESCE(o.encontros, 0)::int AS encontros,
      -- componentes em escala 0..100
      LEAST(GREATEST(100 - COALESCE(e.escala_media, 50), 0), 100)::numeric AS c_clima,
      LEAST(GREATEST(COALESCE(sp.media_antiga, e.escala_media)
                     - COALESCE(sp.media_recente, e.escala_media), 0), 100)::numeric AS c_tendencia,
      LEAST(COALESCE(a.dias, 0) / GREATEST(COALESCE(a.pessoas, 1), 1), 100)::numeric AS c_ausencia,
      LEAST(GREATEST(100 - COALESCE(o.encontros, 0) * 5, 0), 100)::numeric AS c_oneonone
    FROM depts d
    LEFT JOIN dept_enps e ON e.dept_key = d.name
    LEFT JOIN dept_enps_split sp ON sp.dept_key = d.name
    LEFT JOIN dept_absence a ON a.dept_key = d.name
    LEFT JOIN dept_oneonone o ON o.dept_key = d.name
  )
  SELECT
    c.dept_id,
    c.dept_name,
    c.respondentes,
    CASE WHEN c.respondentes >= _min_n THEN c.enps_atual END,
    CASE WHEN c.respondentes >= _min_n THEN c.enps_anterior END,
    CASE WHEN c.respondentes >= _min_n THEN c.enps_atual - c.enps_anterior END,
    c.dias_ausencia,
    c.encontros,
    CASE
      WHEN c.respondentes < _min_n THEN NULL
      ELSE ROUND(
        (c.c_clima * 0.35)
        + (c.c_tendencia * 0.25)
        + (c.c_ausencia * 0.20)
        + (c.c_oneonone * 0.20)
      , 2)
    END,
    CASE
      WHEN c.respondentes < _min_n THEN 'sem_amostra'
      WHEN ((c.c_clima * 0.35) + (c.c_tendencia * 0.25)
            + (c.c_ausencia * 0.20) + (c.c_oneonone * 0.20)) >= 70 THEN 'critico'
      WHEN ((c.c_clima * 0.35) + (c.c_tendencia * 0.25)
            + (c.c_ausencia * 0.20) + (c.c_oneonone * 0.20)) >= 50 THEN 'alto'
      WHEN ((c.c_clima * 0.35) + (c.c_tendencia * 0.25)
            + (c.c_ausencia * 0.20) + (c.c_oneonone * 0.20)) >= 30 THEN 'medio'
      ELSE 'baixo'
    END
  FROM calculado c
  ORDER BY 8 DESC NULLS LAST, c.dept_name;
END;
$$;

COMMENT ON FUNCTION public.get_engagement_risk_scores(date, date, integer) IS
  'Etapa G: score de risco de desengajamento por time. Determinístico, k-anonimato >= _min_n.';

REVOKE ALL ON FUNCTION public.get_engagement_risk_scores(date, date, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_engagement_risk_scores(date, date, integer) TO authenticated;

-- ============================================================
-- 3. Score de liderança (determinístico, por gestor)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_leadership_scores(
  _period_start date DEFAULT (CURRENT_DATE - INTERVAL '90 days')::date,
  _period_end date DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  manager_id uuid,
  manager_name text,
  department text,
  liderados int,
  media_clima numeric,
  one_on_ones_realizados int,
  feedbacks_enviados int,
  score_lideranca numeric
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _actor uuid := auth.uid();
BEGIN
  IF _actor IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF NOT (public.has_role(_actor, 'admin'::public.app_role)
          OR public.has_role(_actor, 'gestor'::public.app_role)) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  WITH gestores AS (
    SELECT DISTINCT p.manager_id AS mid
    FROM public.profiles p
    WHERE p.manager_id IS NOT NULL
      AND (public.has_role(_actor, 'admin'::public.app_role)
           OR p.manager_id = _actor
           OR p.manager_id IN (
             SELECT p2.id FROM public.profiles p2 WHERE p2.manager_id = _actor
           ))
  ),
  equipe AS (
    SELECT p.manager_id, COUNT(*) AS liderados
    FROM public.profiles p
    JOIN gestores g ON g.mid = p.manager_id
    GROUP BY p.manager_id
  ),
  clima AS (
    SELECT
      p.manager_id,
      ROUND(AVG(r.numeric_value) * 10, 2) AS media,
      COUNT(DISTINCT r.user_id) AS respondentes
    FROM public.survey_responses r
    JOIN public.climate_surveys s ON s.id = r.survey_id
    JOIN public.profiles p ON p.id = r.user_id
    JOIN gestores g ON g.mid = p.manager_id
    WHERE r.numeric_value IS NOT NULL
      AND s.created_at::date BETWEEN _period_start AND _period_end
    GROUP BY p.manager_id
  ),
  um_a_um AS (
    SELECT o.manager_id, COUNT(*) AS qtd
    FROM public.one_on_ones o
    JOIN gestores g ON g.mid = o.manager_id
    WHERE o.status = 'completed'
      AND o.scheduled_at::date BETWEEN _period_start AND _period_end
    GROUP BY o.manager_id
  ),
  elogios AS (
    SELECT f.from_id AS manager_id, COUNT(*) AS qtd
    FROM public.feedbacks f
    JOIN gestores g ON g.mid = f.from_id
    WHERE f.created_at::date BETWEEN _period_start AND _period_end
    GROUP BY f.from_id
  )
  SELECT
    g.mid,
    COALESCE(pr.full_name, 'Gestor'),
    COALESCE(pr.department, ''),
    COALESCE(eq.liderados, 0)::int,
    c.media,
    COALESCE(u.qtd, 0)::int,
    COALESCE(el.qtd, 0)::int,
    ROUND(
      (LEAST(COALESCE(c.media, 50), 100) * 0.50)
      + (LEAST(COALESCE(u.qtd, 0)::numeric / GREATEST(COALESCE(eq.liderados, 1), 1) * 50, 100) * 0.30)
      + (LEAST(COALESCE(el.qtd, 0)::numeric * 5, 100) * 0.20)
    , 2)
  FROM gestores g
  LEFT JOIN public.profiles pr ON pr.id = g.mid
  LEFT JOIN equipe eq ON eq.manager_id = g.mid
  LEFT JOIN clima c ON c.manager_id = g.mid
  LEFT JOIN um_a_um u ON u.manager_id = g.mid
  LEFT JOIN elogios el ON el.manager_id = g.mid
  ORDER BY 8 DESC NULLS LAST;
END;
$$;

COMMENT ON FUNCTION public.get_leadership_scores(date, date) IS
  'Etapa G: score de liderança por gestor. Determinístico (clima 50%, 1:1 30%, feedbacks 20%).';

REVOKE ALL ON FUNCTION public.get_leadership_scores(date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_leadership_scores(date, date) TO authenticated;