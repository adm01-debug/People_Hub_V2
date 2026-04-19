-- 1. Helper to read own manager_id without triggering RLS recursion
CREATE OR REPLACE FUNCTION public.get_my_manager_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT manager_id FROM public.profiles WHERE id = auth.uid()
$$;

-- 2. Helper to check if a target profile is "related" to the current user
--    (peer via feedback / 1:1 / evaluation / KR update; or owner of team/company OKR)
CREATE OR REPLACE FUNCTION public.is_profile_related(_target uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    _target = auth.uid()
    OR _target = (SELECT manager_id FROM public.profiles WHERE id = auth.uid())
    OR public.is_manager_of(auth.uid(), _target)
    OR EXISTS (
      SELECT 1 FROM public.feedbacks f
      WHERE (f.from_id = auth.uid() AND f.to_id = _target)
         OR (f.to_id   = auth.uid() AND f.from_id = _target)
    )
    OR EXISTS (
      SELECT 1 FROM public.one_on_ones m
      WHERE (m.manager_id = auth.uid() AND m.report_id  = _target)
         OR (m.report_id  = auth.uid() AND m.manager_id = _target)
    )
    OR EXISTS (
      SELECT 1 FROM public.evaluations e
      WHERE (e.evaluator_id = auth.uid() AND e.evaluee_id   = _target)
         OR (e.evaluee_id   = auth.uid() AND e.evaluator_id = _target)
    )
    OR EXISTS (
      SELECT 1
      FROM public.key_result_updates kru
      JOIN public.key_results kr ON kr.id = kru.key_result_id
      JOIN public.objectives  o  ON o.id  = kr.objective_id
      WHERE kru.user_id = _target AND o.owner_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.climate_surveys cs
      WHERE cs.created_by = _target
    )
    OR EXISTS (
      SELECT 1 FROM public.objectives o
      WHERE o.owner_id = _target
        AND o.scope IN ('team'::objective_scope, 'company'::objective_scope)
    )
$$;

-- 3. Drop recursive policies and recreate using helper functions
DROP POLICY IF EXISTS "Users can view related profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile (no manager change)" ON public.profiles;

CREATE POLICY "Users can view related profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING ( public.is_profile_related(id) );

CREATE POLICY "Users can update own profile (no manager change)"
ON public.profiles
FOR UPDATE
TO authenticated
USING ( auth.uid() = id )
WITH CHECK (
  auth.uid() = id
  AND manager_id IS NOT DISTINCT FROM public.get_my_manager_id()
);