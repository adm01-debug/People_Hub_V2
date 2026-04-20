-- Tabela append-only
CREATE TABLE public.security_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  actor_email text,
  action text NOT NULL,
  target_table text,
  target_id uuid,
  target_user_id uuid,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_sec_audit_created_at ON public.security_audit_log (created_at DESC);
CREATE INDEX idx_sec_audit_action ON public.security_audit_log (action);
CREATE INDEX idx_sec_audit_target_user ON public.security_audit_log (target_user_id);

ALTER TABLE public.security_audit_log ENABLE ROW LEVEL SECURITY;

-- SELECT só admin
CREATE POLICY "Admins view audit log"
ON public.security_audit_log
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- INSERT bloqueado pra clientes — só triggers SECURITY DEFINER
CREATE POLICY "No direct insert into audit log"
ON public.security_audit_log
FOR INSERT
TO authenticated
WITH CHECK (false);

-- UPDATE/DELETE: sem policies → bloqueado (append-only)

-- Função utilitária
CREATE OR REPLACE FUNCTION public.log_security_event(
  _action text,
  _target_table text,
  _target_id uuid,
  _target_user_id uuid,
  _old_data jsonb,
  _new_data jsonb
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _actor uuid := auth.uid();
  _email text;
BEGIN
  IF _actor IS NOT NULL THEN
    SELECT email INTO _email FROM public.profiles WHERE id = _actor;
  END IF;

  INSERT INTO public.security_audit_log
    (actor_id, actor_email, action, target_table, target_id, target_user_id, old_data, new_data)
  VALUES
    (_actor, _email, _action, _target_table, _target_id, _target_user_id, _old_data, _new_data);
END;
$$;

-- Trigger: user_roles
CREATE OR REPLACE FUNCTION public.audit_user_roles()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.log_security_event(
      'role_granted',
      'user_roles',
      NEW.id,
      NEW.user_id,
      NULL,
      jsonb_build_object('role', NEW.role)
    );
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.log_security_event(
      'role_revoked',
      'user_roles',
      OLD.id,
      OLD.user_id,
      jsonb_build_object('role', OLD.role),
      NULL
    );
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_audit_user_roles
AFTER INSERT OR DELETE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.audit_user_roles();

-- Trigger: feedbacks (delete)
CREATE OR REPLACE FUNCTION public.audit_feedback_delete()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  PERFORM public.log_security_event(
    'feedback_deleted',
    'feedbacks',
    OLD.id,
    OLD.to_id,
    to_jsonb(OLD),
    NULL
  );
  RETURN OLD;
END;
$$;

CREATE TRIGGER trg_audit_feedback_delete
AFTER DELETE ON public.feedbacks
FOR EACH ROW EXECUTE FUNCTION public.audit_feedback_delete();

-- Trigger: profile update by another user
CREATE OR REPLACE FUNCTION public.audit_profile_update_by_other()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _actor uuid := auth.uid();
  _old jsonb := to_jsonb(OLD);
  _new jsonb := to_jsonb(NEW);
  _old_diff jsonb := '{}'::jsonb;
  _new_diff jsonb := '{}'::jsonb;
  _key text;
BEGIN
  IF _actor IS NULL OR _actor = OLD.id THEN
    RETURN NEW;
  END IF;

  FOR _key IN SELECT jsonb_object_keys(_new) LOOP
    IF _new -> _key IS DISTINCT FROM _old -> _key THEN
      _old_diff := _old_diff || jsonb_build_object(_key, _old -> _key);
      _new_diff := _new_diff || jsonb_build_object(_key, _new -> _key);
    END IF;
  END LOOP;

  IF _new_diff = '{}'::jsonb THEN
    RETURN NEW;
  END IF;

  PERFORM public.log_security_event(
    'profile_updated_by_other',
    'profiles',
    NEW.id,
    NEW.id,
    _old_diff,
    _new_diff
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_audit_profile_update_by_other
AFTER UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.audit_profile_update_by_other();