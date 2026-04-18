-- Ensure full row data is sent on UPDATE/DELETE realtime events
ALTER TABLE public.one_on_ones REPLICA IDENTITY FULL;
ALTER TABLE public.one_on_one_topics REPLICA IDENTITY FULL;
ALTER TABLE public.one_on_one_actions REPLICA IDENTITY FULL;
ALTER TABLE public.pdi_plans REPLICA IDENTITY FULL;
ALTER TABLE public.pdi_actions REPLICA IDENTITY FULL;
ALTER TABLE public.objectives REPLICA IDENTITY FULL;
ALTER TABLE public.key_results REPLICA IDENTITY FULL;
ALTER TABLE public.key_result_updates REPLICA IDENTITY FULL;
ALTER TABLE public.evaluations REPLICA IDENTITY FULL;
ALTER TABLE public.evaluation_ratings REPLICA IDENTITY FULL;
ALTER TABLE public.notifications REPLICA IDENTITY FULL;
ALTER TABLE public.trainings REPLICA IDENTITY FULL;
ALTER TABLE public.training_enrollments REPLICA IDENTITY FULL;
ALTER TABLE public.climate_surveys REPLICA IDENTITY FULL;
ALTER TABLE public.survey_questions REPLICA IDENTITY FULL;
ALTER TABLE public.survey_responses REPLICA IDENTITY FULL;

-- Add tables to supabase_realtime publication (idempotent via DO block)
DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'one_on_ones','one_on_one_topics','one_on_one_actions',
    'pdi_plans','pdi_actions',
    'objectives','key_results','key_result_updates',
    'evaluations','evaluation_ratings',
    'notifications',
    'trainings','training_enrollments',
    'climate_surveys','survey_questions','survey_responses'
  ];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;