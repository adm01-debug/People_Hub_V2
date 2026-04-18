-- Allow authenticated users to insert notifications for any user (needed for cross-user notification triggers)
DROP POLICY IF EXISTS "Users insert own notifications" ON public.notifications;

CREATE POLICY "Authenticated can insert notifications"
ON public.notifications
FOR INSERT
TO authenticated
WITH CHECK (true);