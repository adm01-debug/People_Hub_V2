-- Restore the broad related-profiles read policy (needed for embedded FK joins to return name/avatar)
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Managers can view direct reports" ON public.profiles;

CREATE POLICY "Users can view related profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_profile_related(id));

-- Column-level protection: revoke email access from authenticated; grant only to admins via service role / RPC
REVOKE SELECT (email) ON public.profiles FROM authenticated;
REVOKE SELECT (email) ON public.profiles FROM anon;

-- Keep all other columns selectable (id, full_name, job_title, department, avatar_url, manager_id, timestamps)
GRANT SELECT (id, full_name, job_title, department, avatar_url, manager_id, created_at, updated_at)
  ON public.profiles TO authenticated;

-- Provide a SECURITY DEFINER function so the user can read their OWN email
CREATE OR REPLACE FUNCTION public.get_my_email()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT email FROM public.profiles WHERE id = auth.uid()
$$;

GRANT EXECUTE ON FUNCTION public.get_my_email() TO authenticated;

-- And one for admins to read any email when needed (admin-gated)
CREATE OR REPLACE FUNCTION public.get_user_email(_user_id uuid)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _actor uuid := auth.uid();
BEGIN
  IF _actor IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF _user_id = _actor OR public.has_role(_actor, 'admin'::app_role) THEN
    RETURN (SELECT email FROM public.profiles WHERE id = _user_id);
  END IF;
  RAISE EXCEPTION 'not authorized';
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_user_email(uuid) TO authenticated;