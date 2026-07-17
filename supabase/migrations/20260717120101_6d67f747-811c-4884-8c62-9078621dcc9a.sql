
-- 1. career_paths / career_steps: restringir SELECT a authenticated
DROP POLICY IF EXISTS "Everyone can view career paths" ON public.career_paths;
CREATE POLICY "Authenticated can view career paths" ON public.career_paths
  FOR SELECT TO authenticated USING (true);
REVOKE SELECT ON public.career_paths FROM anon;

DROP POLICY IF EXISTS "Everyone can view career steps" ON public.career_steps;
CREATE POLICY "Authenticated can view career steps" ON public.career_steps
  FOR SELECT TO authenticated USING (true);
REVOKE SELECT ON public.career_steps FROM anon;

-- 2. time_configurations: restringir SELECT a authenticated + admin via has_role
DROP POLICY IF EXISTS "Everyone can view configurations" ON public.time_configurations;
CREATE POLICY "Authenticated can view time configurations" ON public.time_configurations
  FOR SELECT TO authenticated USING (true);
REVOKE SELECT ON public.time_configurations FROM anon;

DROP POLICY IF EXISTS "Admins can manage configurations" ON public.time_configurations;
CREATE POLICY "Admins can manage time configurations" ON public.time_configurations
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- 3. notification_rate_limits: INSERT só para o próprio user_id
DROP POLICY IF EXISTS "System can insert rate limits" ON public.notification_rate_limits;
CREATE POLICY "Users can insert own rate limits" ON public.notification_rate_limits
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Service role can manage rate limits" ON public.notification_rate_limits
  FOR ALL TO service_role USING (true) WITH CHECK (true);
