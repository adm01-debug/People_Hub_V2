-- Substitui a UPDATE policy de profiles para impedir self-assignment de manager_id.
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can update own profile (no manager change)"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    -- não pode mudar o próprio manager_id (apenas admin pode, via outra policy)
    AND manager_id IS NOT DISTINCT FROM (SELECT manager_id FROM public.profiles WHERE id = auth.uid())
  );

COMMENT ON POLICY "Users can update own profile (no manager change)" ON public.profiles IS
  'Usuário pode editar campos do próprio perfil EXCETO manager_id. Mudanças de manager_id são privilégio exclusivo de admin (policy "Admins can update any profile") para evitar privilege escalation via is_manager_of.';