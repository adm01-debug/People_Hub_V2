CREATE OR REPLACE FUNCTION public.is_profile_related(_target uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    _target = auth.uid()
    OR _target = (SELECT manager_id FROM public.profiles WHERE id = auth.uid())
    OR public.is_manager_of(auth.uid(), _target)
    OR EXISTS (
      SELECT 1 FROM public.one_on_ones m
      WHERE (m.manager_id = auth.uid() AND m.report_id = _target)
         OR (m.report_id  = auth.uid() AND m.manager_id = _target)
    )
    OR EXISTS (
      SELECT 1 FROM public.evaluations e
      WHERE (e.evaluator_id = auth.uid() AND e.evaluee_id   = _target)
         OR (e.evaluee_id   = auth.uid() AND e.evaluator_id = _target)
    )
$$;