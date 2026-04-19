-- 1. Public-facing view of profiles WITHOUT email
CREATE OR REPLACE VIEW public.public_profiles
WITH (security_invoker = on) AS
SELECT
  id,
  full_name,
  job_title,
  department,
  avatar_url,
  manager_id,
  created_at,
  updated_at
FROM public.profiles;

GRANT SELECT ON public.public_profiles TO authenticated;

-- 2. Tighten SELECT on profiles (remove broad "related" policy)
DROP POLICY IF EXISTS "Users can view related profiles" ON public.profiles;

-- Self-access
CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- Direct manager only (no transitive chain, no feedback/1:1/eval pairs)
CREATE POLICY "Managers can view direct reports"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_manager_of(auth.uid(), id));

-- (Existing "Admins can view all profiles" and update policies are preserved)