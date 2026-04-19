CREATE OR REPLACE FUNCTION public.get_survey_text_responses(
  _survey_id uuid,
  _search text DEFAULT NULL,
  _limit int DEFAULT 20,
  _offset int DEFAULT 0
)
RETURNS TABLE(
  question_text text,
  comment text,
  created_at timestamptz,
  total_count bigint
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _actor uuid := auth.uid();
  _norm_search text;
BEGIN
  IF _actor IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF NOT public.has_role(_actor, 'admin'::app_role) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  _norm_search := NULLIF(trim(coalesce(_search, '')), '');

  RETURN QUERY
  SELECT
    q.text AS question_text,
    r.text_value AS comment,
    r.created_at,
    COUNT(*) OVER() AS total_count
  FROM public.survey_responses r
  JOIN public.survey_questions q ON q.id = r.question_id
  WHERE r.survey_id = _survey_id
    AND q.type = 'text'
    AND r.text_value IS NOT NULL
    AND length(trim(r.text_value)) > 0
    AND (_norm_search IS NULL OR r.text_value ILIKE '%' || _norm_search || '%')
  ORDER BY r.created_at DESC
  LIMIT GREATEST(_limit, 1)
  OFFSET GREATEST(_offset, 0);
END;
$$;

REVOKE ALL ON FUNCTION public.get_survey_text_responses(uuid, text, int, int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_survey_text_responses(uuid, text, int, int) TO authenticated;