-- Tabela de favoritos por usuário
CREATE TABLE public.user_pinned_searches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('profile','objective','feedback','training','command')),
  item_id text NOT NULL,
  label text NOT NULL,
  sublabel text,
  path text NOT NULL,
  position integer NOT NULL CHECK (position >= 0 AND position < 10),
  pinned_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, kind, item_id)
);

CREATE INDEX idx_user_pinned_searches_user_position
  ON public.user_pinned_searches (user_id, position);

ALTER TABLE public.user_pinned_searches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own pinned"
  ON public.user_pinned_searches FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users insert own pinned"
  ON public.user_pinned_searches FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users update own pinned"
  ON public.user_pinned_searches FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users delete own pinned"
  ON public.user_pinned_searches FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Trigger para updated_at (reaproveita função existente do projeto)
CREATE TRIGGER trg_user_pinned_searches_updated_at
  BEFORE UPDATE ON public.user_pinned_searches
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- RPC atômica: substitui toda a lista de fixados do usuário
CREATE OR REPLACE FUNCTION public.replace_user_pinned(_items jsonb)
RETURNS SETOF public.user_pinned_searches
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _len int;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  IF _items IS NULL OR jsonb_typeof(_items) <> 'array' THEN
    RAISE EXCEPTION 'items must be a jsonb array';
  END IF;

  _len := jsonb_array_length(_items);
  IF _len > 10 THEN
    RAISE EXCEPTION 'too many pinned items (max 10, got %)', _len;
  END IF;

  DELETE FROM public.user_pinned_searches WHERE user_id = _uid;

  IF _len > 0 THEN
    INSERT INTO public.user_pinned_searches
      (user_id, kind, item_id, label, sublabel, path, position, pinned_at)
    SELECT
      _uid,
      (elem->>'kind')::text,
      (elem->>'item_id')::text,
      (elem->>'label')::text,
      NULLIF(elem->>'sublabel',''),
      (elem->>'path')::text,
      (ord - 1)::int,
      COALESCE((elem->>'pinned_at')::timestamptz, now())
    FROM jsonb_array_elements(_items) WITH ORDINALITY AS t(elem, ord);
  END IF;

  RETURN QUERY
    SELECT * FROM public.user_pinned_searches
    WHERE user_id = _uid
    ORDER BY position ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.replace_user_pinned(jsonb) FROM public;
GRANT EXECUTE ON FUNCTION public.replace_user_pinned(jsonb) TO authenticated;

-- Habilitar Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_pinned_searches;
ALTER TABLE public.user_pinned_searches REPLICA IDENTITY FULL;