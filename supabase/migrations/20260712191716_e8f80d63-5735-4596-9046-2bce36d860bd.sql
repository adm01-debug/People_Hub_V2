
-- Etapa 7: índices de performance
CREATE INDEX IF NOT EXISTS idx_time_entries_user_entry_at
  ON public.time_entries (user_id, entry_at DESC);

CREATE INDEX IF NOT EXISTS idx_time_entries_entry_at
  ON public.time_entries (entry_at DESC);

CREATE INDEX IF NOT EXISTS idx_time_adjustments_user_requested_at
  ON public.time_adjustments (user_id, requested_at DESC);

CREATE INDEX IF NOT EXISTS idx_time_adjustments_status_requested_at
  ON public.time_adjustments (status, requested_at DESC);

CREATE INDEX IF NOT EXISTS idx_time_adjustments_time_entry_id
  ON public.time_adjustments (time_entry_id);

CREATE INDEX IF NOT EXISTS idx_profiles_manager_id
  ON public.profiles (manager_id);

-- Etapa 8: substituir checagem de admin via raw_app_meta_data por has_role
DROP POLICY IF EXISTS "Managers can view their team entries" ON public.time_entries;
CREATE POLICY "Managers can view their team entries"
  ON public.time_entries FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = time_entries.user_id AND p.manager_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'gestor')
  );

DROP POLICY IF EXISTS "Managers can view and review adjustments" ON public.time_adjustments;
CREATE POLICY "Managers can view and review adjustments"
  ON public.time_adjustments FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = time_adjustments.user_id AND p.manager_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'gestor')
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = time_adjustments.user_id AND p.manager_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'gestor')
  );
