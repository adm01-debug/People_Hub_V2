-- 1) Tighten is_profile_related: remove climate_surveys.created_by and team/company objective owner branches
CREATE OR REPLACE FUNCTION public.is_profile_related(_target uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$;

-- 2) Drop direct INSERT on notifications. notify_user (SECURITY DEFINER) continues to work.
DROP POLICY IF EXISTS "Insert notifications" ON public.notifications;