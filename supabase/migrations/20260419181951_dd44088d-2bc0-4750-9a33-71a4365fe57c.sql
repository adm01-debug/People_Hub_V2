CREATE POLICY "No direct insert; use notify_user RPC"
ON public.notifications
FOR INSERT
TO authenticated
WITH CHECK (false);