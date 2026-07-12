
CREATE OR REPLACE FUNCTION public.validate_user_view_preferences()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.view_key NOT IN (
    'audit-log:filters',
    'rate-limit-hits:filters',
    'cron-runs:filters',
    'notificacoes:filters',
    'ponto-history:filters',
    'compensation-alerts:filters'
  ) THEN
    RAISE EXCEPTION 'invalid view_key: %', NEW.view_key;
  END IF;

  IF NEW.data IS NULL OR jsonb_typeof(NEW.data) <> 'object' THEN
    RAISE EXCEPTION 'data must be a JSON object';
  END IF;

  RETURN NEW;
END;
$function$;
