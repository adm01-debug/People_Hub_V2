CREATE TABLE public.notification_rate_limits (
  user_id uuid NOT NULL,
  window_start timestamptz NOT NULL,
  count int NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, window_start)
);

ALTER TABLE public.notification_rate_limits ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_notif_rl_cleanup
  ON public.notification_rate_limits (window_start);

CREATE OR REPLACE FUNCTION public.notify_user(
  _user_id uuid, _type text, _title text,
  _message text DEFAULT NULL, _link text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _actor uuid := auth.uid();
  _allowed boolean := false;
  _new_id uuid;
  _dup_id uuid;
  _window timestamptz := date_trunc('minute', now());
  _current_count int;
  _max_per_window constant int := 20;
BEGIN
  IF _actor IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;

  IF length(coalesce(_title,'')) = 0 OR length(_title) > 200 THEN RAISE EXCEPTION 'invalid title'; END IF;
  IF _message IS NOT NULL AND length(_message) > 2000 THEN RAISE EXCEPTION 'invalid message'; END IF;
  IF _link IS NOT NULL AND length(_link) > 500 THEN RAISE EXCEPTION 'invalid link'; END IF;
  IF _type NOT IN ('feedback','evaluation','one_on_one','training','objective','pdi','climate','system')
    THEN RAISE EXCEPTION 'invalid type'; END IF;

  IF _user_id = _actor THEN _allowed := true;
  ELSIF public.has_role(_actor, 'admin'::app_role) THEN _allowed := true;
  ELSIF public.is_manager_of(_actor, _user_id) THEN _allowed := true;
  ELSIF _type = 'feedback' AND EXISTS (
    SELECT 1 FROM public.feedbacks WHERE from_id = _actor AND to_id = _user_id
  ) THEN _allowed := true;
  ELSIF _type = 'evaluation' AND EXISTS (
    SELECT 1 FROM public.evaluations WHERE evaluator_id = _actor AND evaluee_id = _user_id
  ) THEN _allowed := true;
  END IF;

  IF NOT _allowed THEN RAISE EXCEPTION 'not authorized to notify this user'; END IF;

  INSERT INTO public.notification_rate_limits (user_id, window_start, count)
  VALUES (_user_id, _window, 1)
  ON CONFLICT (user_id, window_start)
    DO UPDATE SET count = public.notification_rate_limits.count + 1
  RETURNING count INTO _current_count;

  IF _current_count > _max_per_window THEN
    RETURN NULL;
  END IF;

  SELECT id INTO _dup_id
  FROM public.notifications
  WHERE user_id = _user_id
    AND type = _type
    AND title = _title
    AND created_at > now() - interval '60 seconds'
  LIMIT 1;

  IF _dup_id IS NOT NULL THEN
    RETURN NULL;
  END IF;

  INSERT INTO public.notifications (user_id, type, title, message, link)
  VALUES (_user_id, _type, _title, _message, _link)
  RETURNING id INTO _new_id;

  RETURN _new_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.cleanup_notification_rate_limits()
RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$
  DELETE FROM public.notification_rate_limits
  WHERE window_start < now() - interval '10 minutes';
$$;