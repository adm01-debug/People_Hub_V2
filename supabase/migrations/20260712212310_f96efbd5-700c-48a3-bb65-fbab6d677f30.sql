
CREATE OR REPLACE FUNCTION public.resend_compensation_alert(_alert_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _actor uuid := auth.uid();
  _row public.compensation_alert_log;
  _msg text;
  _notif_id uuid;
BEGIN
  IF _actor IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF NOT public.has_role(_actor, 'admin'::app_role) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  SELECT * INTO _row FROM public.compensation_alert_log WHERE id = _alert_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'alert not found';
  END IF;

  _msg := format(
    'Reenvio manual: seu saldo atual é de %s min.%s%s',
    _row.balance_min,
    CASE WHEN _row.over_cap_min > 0 THEN ' Excede o teto positivo em ' || _row.over_cap_min || ' min.' ELSE '' END,
    CASE WHEN _row.under_cap_min > 0 THEN ' Débito excede o teto em ' || _row.under_cap_min || ' min.' ELSE '' END
  );

  BEGIN
    _notif_id := public.notify_user(
      _user_id := _row.user_id,
      _type := 'system',
      _title := '⚠ Banco de horas em nível crítico (reenvio)',
      _message := _msg,
      _link := '/ponto?tab=historico'
    );
  EXCEPTION WHEN OTHERS THEN
    PERFORM public.log_security_event(
      'compensation_alert_resend_failed',
      'compensation_alert_log',
      _alert_id,
      _row.user_id,
      to_jsonb(_row),
      jsonb_build_object('error', SQLERRM)
    );
    RETURN jsonb_build_object('ok', false, 'error', SQLERRM);
  END;

  IF _notif_id IS NULL THEN
    PERFORM public.log_security_event(
      'compensation_alert_resend_skipped',
      'compensation_alert_log',
      _alert_id,
      _row.user_id,
      to_jsonb(_row),
      jsonb_build_object('reason', 'rate_limited_or_deduped')
    );
    RETURN jsonb_build_object('ok', false, 'error', 'rate_limited_or_deduped');
  END IF;

  UPDATE public.compensation_alert_log
    SET notified = true,
        notes = COALESCE(notes || ' | ', '') || 'reenviado em ' || to_char(now(),'YYYY-MM-DD HH24:MI') || ' por ' || _actor::text
    WHERE id = _alert_id;

  PERFORM public.log_security_event(
    'compensation_alert_resent',
    'compensation_alert_log',
    _alert_id,
    _row.user_id,
    to_jsonb(_row),
    jsonb_build_object('notification_id', _notif_id, 'resent_by', _actor)
  );

  RETURN jsonb_build_object('ok', true, 'notification_id', _notif_id);
END;
$$;
