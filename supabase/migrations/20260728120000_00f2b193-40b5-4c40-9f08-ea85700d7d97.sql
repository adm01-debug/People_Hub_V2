-- Realtime: publica time_entries e training_reviews na publication supabase_realtime.
-- Os hooks usePonto.ts (:82) e useTrainings.ts (:169) assinam essas tabelas, mas elas
-- nunca foram adicionadas a publication -> SUBSCRIBED sem nenhum evento.
DO $$
DECLARE
  t text;
  tables text[] := ARRAY['time_entries', 'training_reviews'];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
               WHERE n.nspname = 'public' AND c.relname = t AND c.relkind = 'r') THEN
      IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
      ) THEN
        EXECUTE format('ALTER TABLE public.%I REPLICA IDENTITY FULL', t);
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
      END IF;
    END IF;
  END LOOP;
END $$;
