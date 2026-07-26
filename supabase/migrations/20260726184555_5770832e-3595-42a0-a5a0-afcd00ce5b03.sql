CREATE INDEX IF NOT EXISTS idx_feedbacks_created_at ON public.feedbacks USING btree (created_at DESC);

CREATE OR REPLACE FUNCTION public.get_feedback_metrics()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH bounds AS (
    SELECT date_trunc('month', now()) AS month_start
  ), m AS (
    SELECT f.type, f.from_id, f.to_id
    FROM public.feedbacks f, bounds b
    WHERE f.created_at >= b.month_start
  )
  SELECT jsonb_build_object(
    'month_count', (SELECT count(*) FROM m),
    'sent_by_me', (SELECT count(*) FROM m WHERE from_id = auth.uid()),
    'received_by_me', (SELECT count(*) FROM m WHERE to_id = auth.uid()),
    'praise_count', (SELECT count(*) FROM m WHERE type = 'praise'),
    'praise_pct', COALESCE((
      SELECT round(100.0 * count(*) FILTER (WHERE type = 'praise') / NULLIF(count(*), 0))
      FROM m
    ), 0)
  );
$$;

REVOKE ALL ON FUNCTION public.get_feedback_metrics() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_feedback_metrics() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_feedback_metrics() TO service_role;