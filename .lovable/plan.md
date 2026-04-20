
Adicionar dedupe no `notify_user`: antes do INSERT, verificar se já existe notificação com mesmo `user_id`, `type`, `title` criada nos últimos 60s. Se sim, retornar `NULL` silenciosamente (sem erro, sem inserir).

## Migration

```sql
CREATE OR REPLACE FUNCTION public.notify_user(
  _user_id uuid, _type text, _title text,
  _message text DEFAULT NULL, _link text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _actor uuid := auth.uid();
  _allowed boolean := false;
  _new_id uuid;
  _dup_id uuid;
BEGIN
  IF _actor IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;

  -- validações (mantidas)
  IF length(coalesce(_title,'')) = 0 OR length(_title) > 200 THEN RAISE EXCEPTION 'invalid title'; END IF;
  IF _message IS NOT NULL AND length(_message) > 2000 THEN RAISE EXCEPTION 'invalid message'; END IF;
  IF _link IS NOT NULL AND length(_link) > 500 THEN RAISE EXCEPTION 'invalid link'; END IF;
  IF _type NOT IN ('feedback','evaluation','one_on_one','training','objective','pdi','climate','system')
    THEN RAISE EXCEPTION 'invalid type'; END IF;

  -- autorização (mantida: self/admin/manager/feedback/evaluation)
  IF _user_id = _actor THEN _allowed := true;
  ELSIF public.has_role(_actor, 'admin'::app_role) THEN _allowed := true;
  ELSIF public.is_manager_of(_actor, _user_id) THEN _allowed := true;
  ELSIF _type = 'feedback' AND EXISTS (
    SELECT 1 FROM public.feedbacks WHERE from_id = _actor AND to_id = _user_id
  ) THEN _allowed := true;
  ELSIF _type = 'evaluation' AND EXISTS (
    SELECT 1 FROM public.evaluations WHERE evaluator_id = _actor AND evaluee_id = _user_id
  ) THEN _allowed := true;
  END IF;

  IF NOT _allowed THEN RAISE EXCEPTION 'not authorized to notify this user'; END IF;

  -- DEDUPE: ignora silenciosamente se duplicata recente (60s)
  SELECT id INTO _dup_id
  FROM public.notifications
  WHERE user_id = _user_id
    AND type = _type
    AND title = _title
    AND created_at > now() - interval '60 seconds'
  LIMIT 1;

  IF _dup_id IS NOT NULL THEN
    RETURN NULL;
  END IF;

  INSERT INTO public.notifications (user_id, type, title, message, link)
  VALUES (_user_id, _type, _title, _message, _link)
  RETURNING id INTO _new_id;

  RETURN _new_id;
END;
$$;
```

## Notas
- Janela: 60s, exatamente conforme pedido.
- Critério de igualdade: `user_id + type + title` (message/link ignorados — comum variarem em ruído).
- Retorno `NULL` mantém assinatura `RETURNS uuid`; clientes que ignoram retorno (caso atual em `createNotification`) não sofrem impacto.
- Sem alteração em RLS, índices ou frontend. Index existente em `notifications(user_id, created_at desc)` (típico) já suporta a busca; se não existir, performance fica O(n) por user — aceitável no volume atual.
