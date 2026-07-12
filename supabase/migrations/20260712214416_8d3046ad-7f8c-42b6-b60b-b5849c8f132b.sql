CREATE OR REPLACE FUNCTION public.get_compensation_alerts_by_user(
  _user_id uuid,
  _severity text DEFAULT NULL,
  _limit int DEFAULT 50,
  _offset int DEFAULT 0
)
RETURNS TABLE (
  out_id uuid,
  out_created_at timestamptz,
  out_severity text,
  out_balance_min int,
  out_over_cap_min int,
  out_under_cap_min int,
  out_notified boolean,
  out_notes text,
  out_total_count bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  WITH filtered AS (
    SELECT c.*
    FROM public.compensation_alert_log c
    WHERE c.user_id = _user_id
      AND (_severity IS NULL OR c.severity = _severity)
  ),
  counted AS (SELECT count(*)::bigint AS total FROM filtered)
  SELECT
    f.id,
    f.created_at,
    f.severity,
    f.balance_min,
    f.over_cap_min,
    f.under_cap_min,
    f.notified,
    f.notes,
    (SELECT total FROM counted)
  FROM filtered f
  ORDER BY f.created_at DESC
  LIMIT GREATEST(_limit, 1)
  OFFSET GREATEST(_offset, 0);
END;
$$;

REVOKE ALL ON FUNCTION public.get_compensation_alerts_by_user(uuid, text, int, int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_compensation_alerts_by_user(uuid, text, int, int) TO authenticated;