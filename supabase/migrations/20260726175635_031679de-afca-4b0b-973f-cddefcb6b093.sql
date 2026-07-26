CREATE OR REPLACE FUNCTION public.get_recognition_metrics(_limit integer DEFAULT 10, _days integer DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _lim integer := LEAST(GREATEST(COALESCE(_limit, 10), 1), 50);
  _from timestamptz := CASE WHEN _days IS NULL OR _days <= 0 THEN NULL ELSE now() - make_interval(days => _days) END;
  _leaderboard jsonb;
  _stats jsonb;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501';
  END IF;

  SELECT COALESCE(jsonb_agg(t ORDER BY t.points DESC, t.received DESC), '[]'::jsonb)
    INTO _leaderboard
  FROM (
    SELECT r.receiver_id AS "userId",
           COALESCE(p.full_name, '—') AS name,
           COUNT(*)::int AS received,
           COALESCE(SUM(r.points), 0)::int AS points
    FROM public.recognitions r
    LEFT JOIN public.profiles p ON p.id = r.receiver_id
    WHERE (_from IS NULL OR r.created_at >= _from)
    GROUP BY r.receiver_id, p.full_name
    ORDER BY points DESC, received DESC
    LIMIT _lim
  ) t;

  SELECT jsonb_build_object(
    'total', COUNT(*)::int,
    'received', COUNT(*) FILTER (WHERE r.receiver_id = _uid)::int,
    'sent', COUNT(*) FILTER (WHERE r.sender_id = _uid)::int,
    'points', COALESCE(SUM(r.points) FILTER (WHERE r.receiver_id = _uid), 0)::int
  ) INTO _stats
  FROM public.recognitions r
  WHERE (_from IS NULL OR r.created_at >= _from);

  RETURN jsonb_build_object('leaderboard', _leaderboard, 'stats', _stats);
END;
$$;

REVOKE ALL ON FUNCTION public.get_recognition_metrics(integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_recognition_metrics(integer, integer) TO authenticated, service_role;

CREATE INDEX IF NOT EXISTS idx_recognitions_receiver_created ON public.recognitions (receiver_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_recognitions_sender_created ON public.recognitions (sender_id, created_at DESC);