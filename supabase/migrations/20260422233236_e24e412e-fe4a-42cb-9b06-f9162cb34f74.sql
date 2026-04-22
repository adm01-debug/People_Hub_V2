ALTER TABLE public.one_on_ones
  ADD COLUMN IF NOT EXISTS confirmed_at timestamptz NULL;

CREATE INDEX IF NOT EXISTS idx_one_on_ones_scheduled_at
  ON public.one_on_ones (scheduled_at);