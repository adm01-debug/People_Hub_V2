-- Desfazer E481 (nao apaga tabela, bucket nem arquivos).
DROP TRIGGER IF EXISTS medical_certificates_notify_status ON public.medical_certificates;
DROP TRIGGER IF EXISTS medical_certificates_notify_reviewers ON public.medical_certificates;
DROP TRIGGER IF EXISTS medical_certificates_touch_updated_at ON public.medical_certificates;
DROP FUNCTION IF EXISTS public._notify_medical_certificate_status();
DROP FUNCTION IF EXISTS public._notify_medical_certificate_reviewers();
DROP FUNCTION IF EXISTS public.cancel_medical_certificate(uuid);
DROP FUNCTION IF EXISTS public.decide_medical_certificate(uuid, text, text);
DROP FUNCTION IF EXISTS public.submit_medical_certificate(text, date, integer, text, text, text, text, text, uuid);
DROP POLICY IF EXISTS "atestados_delete_own_or_admin" ON storage.objects;
DROP POLICY IF EXISTS "atestados_update_own" ON storage.objects;
DROP POLICY IF EXISTS "atestados_select_own_or_reviewer" ON storage.objects;
DROP POLICY IF EXISTS "atestados_insert_own" ON storage.objects;
DROP POLICY IF EXISTS "medical_certificates_delete_own_pending" ON public.medical_certificates;
DROP POLICY IF EXISTS "medical_certificates_select" ON public.medical_certificates;
DROP INDEX IF EXISTS public.medical_certificates_pending_idx;
DROP INDEX IF EXISTS public.medical_certificates_user_date_idx;
DROP INDEX IF EXISTS public.medical_certificates_user_idempotency_idx;
DROP FUNCTION IF EXISTS public.is_medical_certificate_reviewer(uuid);
