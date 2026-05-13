-- Add version column to PDI tables
ALTER TABLE public.pdi_plans ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE public.pdi_actions ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1;

-- Triggers for versioning
DROP TRIGGER IF EXISTS tr_pdi_plans_version ON public.pdi_plans;
CREATE TRIGGER tr_pdi_plans_version
  BEFORE UPDATE ON public.pdi_plans
  FOR EACH ROW
  EXECUTE FUNCTION public.increment_version();

DROP TRIGGER IF EXISTS tr_pdi_actions_version ON public.pdi_actions;
CREATE TRIGGER tr_pdi_actions_version
  BEFORE UPDATE ON public.pdi_actions
  FOR EACH ROW
  EXECUTE FUNCTION public.increment_version();
