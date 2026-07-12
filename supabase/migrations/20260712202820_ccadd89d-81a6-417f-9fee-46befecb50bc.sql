
ALTER TABLE public.time_configurations
  ADD COLUMN IF NOT EXISTS compensation_window_days integer NOT NULL DEFAULT 180,
  ADD COLUMN IF NOT EXISTS max_positive_balance_hours integer NOT NULL DEFAULT 40,
  ADD COLUMN IF NOT EXISTS max_negative_balance_hours integer NOT NULL DEFAULT 20;

COMMENT ON COLUMN public.time_configurations.compensation_window_days IS 'Prazo máximo (dias) para compensação do banco de horas. Padrão CLT: 180 dias (acordo individual) ou até 6 meses.';
COMMENT ON COLUMN public.time_configurations.max_positive_balance_hours IS 'Teto de horas positivas acumuláveis no banco.';
COMMENT ON COLUMN public.time_configurations.max_negative_balance_hours IS 'Teto de horas negativas (débito) permitidas no banco.';
