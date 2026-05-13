-- Add version column to critical tables
ALTER TABLE public.objectives ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE public.key_results ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE public.evaluations ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1;

-- Function to increment version
CREATE OR REPLACE FUNCTION public.increment_version()
RETURNS TRIGGER AS $$
BEGIN
  NEW.version = OLD.version + 1;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for versioning
DROP TRIGGER IF EXISTS tr_objectives_version ON public.objectives;
CREATE TRIGGER tr_objectives_version
  BEFORE UPDATE ON public.objectives
  FOR EACH ROW
  EXECUTE FUNCTION public.increment_version();

DROP TRIGGER IF EXISTS tr_key_results_version ON public.key_results;
CREATE TRIGGER tr_key_results_version
  BEFORE UPDATE ON public.key_results
  FOR EACH ROW
  EXECUTE FUNCTION public.increment_version();

DROP TRIGGER IF EXISTS tr_evaluations_version ON public.evaluations;
CREATE TRIGGER tr_evaluations_version
  BEFORE UPDATE ON public.evaluations
  FOR EACH ROW
  EXECUTE FUNCTION public.increment_version();
