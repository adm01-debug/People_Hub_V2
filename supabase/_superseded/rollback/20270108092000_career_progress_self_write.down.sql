-- Desfazer E506 (user_career_progress: escrita do próprio colaborador).
DROP POLICY IF EXISTS "Users can update their own career progress" ON public.user_career_progress;
DROP POLICY IF EXISTS "Users can insert their own career progress" ON public.user_career_progress;
REVOKE INSERT, UPDATE ON public.user_career_progress FROM authenticated;
GRANT DELETE ON public.user_career_progress TO anon, authenticated;
