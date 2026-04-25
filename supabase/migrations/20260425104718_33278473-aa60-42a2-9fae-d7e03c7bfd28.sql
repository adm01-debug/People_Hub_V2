-- Permite que admins vejam todas as notificações e gestores vejam as de seus liderados.
-- A policy "View own notifications" já existente continua valendo para o usuário comum.

CREATE POLICY "Admins and managers view notifications"
ON public.notifications
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR is_manager_of(auth.uid(), user_id)
);