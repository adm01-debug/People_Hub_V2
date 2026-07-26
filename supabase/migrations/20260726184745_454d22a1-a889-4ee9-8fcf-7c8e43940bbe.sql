ALTER TABLE public.absences
  ADD CONSTRAINT absences_user_id_profiles_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_absences_status_created
  ON public.absences USING btree (status, created_at DESC);