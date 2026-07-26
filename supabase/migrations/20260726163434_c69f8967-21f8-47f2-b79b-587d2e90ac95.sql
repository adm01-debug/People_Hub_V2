CREATE OR REPLACE FUNCTION public.get_people_analytics(p_days integer DEFAULT 90)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_since timestamptz := now() - make_interval(days => GREATEST(COALESCE(p_days, 90), 1));
  v_result jsonb;
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin'::app_role)
          OR public.has_role(auth.uid(), 'gestor'::app_role)) THEN
    RAISE EXCEPTION 'Acesso negado: requer perfil de administrador ou gestor';
  END IF;

  SELECT jsonb_build_object(
    'generated_at', now(),
    'period_days', GREATEST(COALESCE(p_days, 90), 1),
    'headcount', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'departamento', h.departamento,
        'total', h.total_colaboradores
      ) ORDER BY h.total_colaboradores DESC)
      FROM public.v_headcount_por_departamento h
    ), '[]'::jsonb),
    'okrs', COALESCE((
      SELECT jsonb_build_object(
        'total', count(*),
        'progresso_medio', ROUND(AVG(COALESCE(o.progresso_medio_krs, o.progresso_objetivo, 0))::numeric, 1),
        'concluidos', count(*) FILTER (WHERE COALESCE(o.progresso_medio_krs, 0) >= 100)
      )
      FROM public.v_okr_progresso o
    ), '{}'::jsonb),
    'avaliacoes', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'ciclo', a.ciclo,
        'total', a.total_avaliacoes,
        'submetidas', a.submetidas,
        'conclusao_pct', a.percentual_conclusao,
        'score_medio', a.score_medio
      ) ORDER BY a.start_date DESC NULLS LAST)
      FROM public.v_avaliacoes_por_ciclo a
    ), '[]'::jsonb),
    'clima', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'pesquisa', c.pesquisa,
        'participacao_pct', c.taxa_participacao,
        'media', c.media_numerica
      ) ORDER BY c.start_date DESC NULLS LAST)
      FROM public.v_clima_por_pesquisa c
    ), '[]'::jsonb),
    'treinamentos', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'departamento', t.departamento,
        'matriculas', t.total_matriculas,
        'concluidos', t.concluidos,
        'taxa_conclusao_pct', t.taxa_conclusao_pct
      ) ORDER BY t.total_matriculas DESC)
      FROM public.v_treinamentos_conclusao_por_area t
    ), '[]'::jsonb),
    'pdi', COALESCE((
      SELECT jsonb_build_object(
        'total_planos', count(*),
        'progresso_medio', ROUND(AVG(COALESCE(p.progresso_calculado, 0))::numeric, 1),
        'acoes_atrasadas', COALESCE(SUM(p.acoes_atrasadas), 0)
      )
      FROM public.v_pdi_progresso p
    ), '{}'::jsonb),
    'nine_box', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'perf_box', n.perf_box,
        'pot_box', n.pot_box,
        'total', n.total
      ))
      FROM (
        SELECT perf_box, pot_box, count(*)::int AS total
        FROM public.nine_box_placements
        GROUP BY perf_box, pot_box
      ) n
    ), '[]'::jsonb),
    'reconhecimentos', COALESCE((
      SELECT jsonb_build_object(
        'total_periodo', count(*),
        'pontos_periodo', COALESCE(SUM(r.points), 0),
        'colaboradores_reconhecidos', count(DISTINCT r.receiver_id)
      )
      FROM public.recognitions r
      WHERE r.created_at >= v_since
    ), '{}'::jsonb)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_people_analytics(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_people_analytics(integer) TO authenticated;