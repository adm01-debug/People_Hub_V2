CREATE OR REPLACE FUNCTION public.notify_user(
  _user_id uuid,
  _type text,
  _title text,
  _message text DEFAULT NULL,
  _link text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _actor uuid := auth.uid();
  _allowed boolean := false;
  _new_id uuid;
BEGIN
  IF _actor IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  IF length(coalesce(_title,'')) = 0 OR length(_title) > 200 THEN
    RAISE EXCEPTION 'invalid title';
  END IF;
  IF _message IS NOT NULL AND length(_message) > 2000 THEN
    RAISE EXCEPTION 'invalid message';
  END IF;
  IF _link IS NOT NULL AND length(_link) > 500 THEN
    RAISE EXCEPTION 'invalid link';
  END IF;
  IF _type NOT IN ('feedback','evaluation','one_on_one','training','objective','pdi','climate','system') THEN
    RAISE EXCEPTION 'invalid type';
  END IF;

  -- Self always allowed
  IF _user_id = _actor THEN
    _allowed := true;
  -- Admins always allowed
  ELSIF public.has_role(_actor, 'admin'::app_role) THEN
    _allowed := true;
  -- Manager → direct report
  ELSIF public.is_manager_of(_actor, _user_id) THEN
    _allowed := true;
  -- Feedback author → recipient
  ELSIF _type = 'feedback' AND EXISTS (
    SELECT 1 FROM public.feedbacks
    WHERE from_id = _actor AND to_id = _user_id
  ) THEN
    _allowed := true;
  -- Evaluator → evaluee
  ELSIF _type = 'evaluation' AND EXISTS (
    SELECT 1 FROM public.evaluations
    WHERE evaluator_id = _actor AND evaluee_id = _user_id
  ) THEN
    _allowed := true;
  END IF;

  IF NOT _allowed THEN
    RAISE EXCEPTION 'not authorized to notify this user';
  END IF;

  INSERT INTO public.notifications (user_id, type, title, message, link)
  VALUES (_user_id, _type, _title, _message, _link)
  RETURNING id INTO _new_id;

  RETURN _new_id;
END;
$$;