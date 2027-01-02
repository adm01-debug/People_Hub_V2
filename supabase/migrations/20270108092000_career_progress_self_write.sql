-- E506: permite ao próprio colaborador registrar e marcar os requisitos do seu progresso de carreira.
-- A leitura continua limitada pela policy existente (auth.uid() = user_id). Sem DELETE: anon e authenticated perdem o DELETE.
-- O default privilege do Supabase concede ALL a anon/authenticated em tabelas novas; por isso o REVOKE abaixo é explícito.

ALTER TABLE public.user_career_progress ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.user_career_progress FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.user_career_progress TO authenticated;

CREATE POLICY "Users can insert their own career progress"
  ON public.user_career_progress
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own career progress"
  ON public.user_career_progress
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
