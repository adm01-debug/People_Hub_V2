-- Helper: detect the cleanup jobid by name pattern, picking the one with most recent activity.
CREATE OR REPLACE FUNCTION public._cleanup_job_id()
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, cron, pg_catalog
AS $$
  SELECT j.jobid
  FROM cron.job j
  WHERE j.jobname ILIKE '%cleanup%rate%limit%'
  ORDER BY (
    SELECT MAX(d.start_time) FROM cron.job_run_details d WHERE d.jobid = j.jobid
  ) DESC NULLS LAST
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public._cleanup_job_id() FROM public;
GRANT EXECUTE ON FUNCTION public._cleanup_job_id() TO authenticated;

-- Helper: detect the index creation time. Falls back to NULL if not found.
CREATE OR REPLACE FUNCTION public._cleanup_index_created_at()
RETURNS timestamptz
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
  -- Use the first run AFTER the migration date that created idx_nrl_window_start.
  -- The migration timestamp is fixed: 2026-04-21 19:29:00 UTC.
  SELECT '2026-04-21 19:29:00+00'::timestamptz
  WHERE EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename = 'notification_rate_limits'
      AND indexname = 'idx_nrl_window_start'
  );
$$;

REVOKE ALL ON FUNCTION public._cleanup_index_created_at() FROM public;
GRANT EXECUTE ON FUNCTION public._cleanup_index_created_at() TO authenticated;

-- Aggregated comparison: before vs after the index marker.
CREATE OR REPLACE FUNCTION public.compare_cleanup_duration_around_index(
  _window_days int DEFAULT 30,
  _index_created_at timestamptz DEFAULT NULL
)
RETURNS TABLE (
  out_index_created_at timestamptz,
  out_window_days int,
  out_jobid bigint,
  out_jobname text,
  out_before_from timestamptz,
  out_before_to timestamptz,
  out_after_from timestamptz,
  out_after_to timestamptz,
  out_before_n int,
  out_before_avg_s numeric,
  out_before_p95_s numeric,
  out_before_max_s numeric,
  out_after_n int,
  out_after_avg_s numeric,
  out_after_p95_s numeric,
  out_after_max_s numeric,
  out_delta_avg_pct numeric,
  out_delta_p95_pct numeric,
  out_verdict text,
  out_verdict_reason text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, cron, pg_catalog
AS $$
DECLARE
  _marker timestamptz;
  _jobid bigint;
  _jobname text;
  _before_from timestamptz;
  _before_to timestamptz;
  _after_from timestamptz;
  _after_to timestamptz;
  _before_n int := 0; _before_avg numeric; _before_p95 numeric; _before_max numeric;
  _after_n int := 0;  _after_avg numeric;  _after_p95 numeric;  _after_max numeric;
  _delta_avg numeric; _delta_p95 numeric;
  _verdict text; _reason text;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'admin only';
  END IF;

  _marker := COALESCE(_index_created_at, public._cleanup_index_created_at());
  _jobid := public._cleanup_job_id();
  SELECT jobname INTO _jobname FROM cron.job WHERE jobid = _jobid;

  IF _marker IS NULL THEN
    out_index_created_at := NULL;
    out_window_days := _window_days;
    out_jobid := _jobid;
    out_jobname := _jobname;
    out_verdict := 'no_marker';
    out_verdict_reason := 'Índice idx_nrl_window_start não foi encontrado em notification_rate_limits.';
    RETURN NEXT;
    RETURN;
  END IF;

  _before_from := _marker - make_interval(days => _window_days);
  _before_to   := _marker;
  _after_from  := _marker;
  _after_to    := _marker + make_interval(days => _window_days);

  IF _jobid IS NOT NULL THEN
    SELECT
      COUNT(*),
      AVG(EXTRACT(EPOCH FROM (end_time - start_time))),
      percentile_cont(0.95) WITHIN GROUP (ORDER BY EXTRACT(EPOCH FROM (end_time - start_time))),
      MAX(EXTRACT(EPOCH FROM (end_time - start_time)))
    INTO _before_n, _before_avg, _before_p95, _before_max
    FROM cron.job_run_details
    WHERE jobid = _jobid
      AND end_time IS NOT NULL
      AND start_time >= _before_from
      AND start_time <  _before_to;

    SELECT
      COUNT(*),
      AVG(EXTRACT(EPOCH FROM (end_time - start_time))),
      percentile_cont(0.95) WITHIN GROUP (ORDER BY EXTRACT(EPOCH FROM (end_time - start_time))),
      MAX(EXTRACT(EPOCH FROM (end_time - start_time)))
    INTO _after_n, _after_avg, _after_p95, _after_max
    FROM cron.job_run_details
    WHERE jobid = _jobid
      AND end_time IS NOT NULL
      AND start_time >= _after_from
      AND start_time <  _after_to;
  END IF;

  IF _before_avg IS NOT NULL AND _before_avg > 0 AND _after_avg IS NOT NULL THEN
    _delta_avg := ROUND(((_before_avg - _after_avg) / _before_avg) * 100, 1);
  END IF;
  IF _before_p95 IS NOT NULL AND _before_p95 > 0 AND _after_p95 IS NOT NULL THEN
    _delta_p95 := ROUND(((_before_p95 - _after_p95) / _before_p95) * 100, 1);
  END IF;

  -- Verdict logic
  IF _jobid IS NULL THEN
    _verdict := 'no_job';
    _reason := 'Nenhum job de cron com nome contendo "cleanup rate limit" foi encontrado em cron.job.';
  ELSIF _before_n < 5 AND _after_n < 5 THEN
    _verdict := 'insufficient';
    _reason := format(
      'Amostras pequenas dos dois lados (antes=%s, depois=%s). Mínimo recomendado: 5 execuções por janela. Aumente _window_days ou aguarde mais execuções do cron.',
      _before_n, _after_n
    );
  ELSIF _before_n < 5 THEN
    _verdict := 'insufficient';
    _reason := format(
      'Amostra "antes" pequena (%s execuções). O índice pode ter sido criado quase junto com o job — sem baseline suficiente para comparar.',
      _before_n
    );
  ELSIF _after_n < 5 THEN
    _verdict := 'insufficient';
    _reason := format(
      'Amostra "depois" pequena (%s execuções). Aguarde mais execuções do cron após %s.',
      _after_n, to_char(_marker AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI"Z"')
    );
  ELSIF _delta_avg IS NULL THEN
    _verdict := 'inconclusive';
    _reason := 'Não foi possível calcular o delta (média antes era zero ou nula).';
  ELSIF _delta_avg >= 30 THEN
    _verdict := 'improvement';
    _reason := format('Redução de %s%% na média de duração com amostra suficiente (antes=%s, depois=%s).', _delta_avg, _before_n, _after_n);
  ELSIF _delta_avg <= -10 THEN
    _verdict := 'regression';
    _reason := format('Aumento de %s%% na média de duração — investigar.', ABS(_delta_avg));
  ELSE
    _verdict := 'no_change';
    _reason := format('Variação de %s%% na média — dentro da margem de ruído.', _delta_avg);
  END IF;

  out_index_created_at := _marker;
  out_window_days := _window_days;
  out_jobid := _jobid;
  out_jobname := _jobname;
  out_before_from := _before_from;
  out_before_to := _before_to;
  out_after_from := _after_from;
  out_after_to := _after_to;
  out_before_n := COALESCE(_before_n, 0);
  out_before_avg_s := _before_avg;
  out_before_p95_s := _before_p95;
  out_before_max_s := _before_max;
  out_after_n := COALESCE(_after_n, 0);
  out_after_avg_s := _after_avg;
  out_after_p95_s := _after_p95;
  out_after_max_s := _after_max;
  out_delta_avg_pct := _delta_avg;
  out_delta_p95_pct := _delta_p95;
  out_verdict := _verdict;
  out_verdict_reason := _reason;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION public.compare_cleanup_duration_around_index(int, timestamptz) FROM public;
GRANT EXECUTE ON FUNCTION public.compare_cleanup_duration_around_index(int, timestamptz) TO authenticated;

-- Raw run list for the cleanup job within the comparison window.
CREATE OR REPLACE FUNCTION public.get_cleanup_job_runs(
  _window_days int DEFAULT 30,
  _index_created_at timestamptz DEFAULT NULL
)
RETURNS TABLE (
  out_runid bigint,
  out_start_time timestamptz,
  out_end_time timestamptz,
  out_duration_s numeric,
  out_status text,
  out_phase text,
  out_return_message text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, cron, pg_catalog
AS $$
DECLARE
  _marker timestamptz;
  _jobid bigint;
  _from timestamptz;
  _to timestamptz;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'admin only';
  END IF;

  _marker := COALESCE(_index_created_at, public._cleanup_index_created_at());
  _jobid := public._cleanup_job_id();
  IF _jobid IS NULL OR _marker IS NULL THEN
    RETURN;
  END IF;

  _from := _marker - make_interval(days => _window_days);
  _to   := _marker + make_interval(days => _window_days);

  RETURN QUERY
  SELECT
    d.runid,
    d.start_time,
    d.end_time,
    CASE WHEN d.end_time IS NULL THEN NULL
         ELSE ROUND(EXTRACT(EPOCH FROM (d.end_time - d.start_time))::numeric, 3)
    END AS duration_s,
    d.status::text,
    CASE
      WHEN d.start_time <  _marker THEN 'before'
      ELSE 'after'
    END AS phase,
    d.return_message
  FROM cron.job_run_details d
  WHERE d.jobid = _jobid
    AND d.start_time >= _from
    AND d.start_time <  _to
  ORDER BY d.start_time DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_cleanup_job_runs(int, timestamptz) FROM public;
GRANT EXECUTE ON FUNCTION public.get_cleanup_job_runs(int, timestamptz) TO authenticated;