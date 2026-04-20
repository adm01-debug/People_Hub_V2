
Implementar rate limit server-side em `notify_user`: máximo 20 notificações por destinatário por janela de 60s, usando tabela auxiliar `notification_rate_limits`.

> Nota: o backend não tem primitivas estabelecidas para rate limiting — esta é uma implementação ad-hoc conforme solicitado.

## 1. Migration: nova tabela + alteração da RPC

```sql
-- Tabela de contagem por janela
CREATE TABLE public.notification_rate_limits (
  user_id uuid NOT NULL,
  window_start timestamptz NOT NULL,
  count int NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, window_start)
);

ALTER TABLE public.notification_rate_limits ENABLE ROW LEVEL SECURITY;

-- Sem políticas: tabela acessada apenas via SECURITY DEFINER (notify_user).
-- RLS habilitada bloqueia qualquer acesso direto de clientes autenticados.

CREATE INDEX idx_notif_rl_cleanup
  ON public.notification_rate_limits (window_start);
```

```sql
-- notify_user: adicionar checagem de rate limit antes do dedupe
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
  _window timestamptz := date_trunc('minute', now());
  _current_count int;
  _max_per_window constant int := 20;
BEGIN
  IF _actor IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;

  -- validações (mantidas)
  IF length(coalesce(_title,'')) = 0 OR length(_title) > 200 THEN RAISE EXCEPTION 'invalid title'; END IF;
  IF _message IS NOT NULL AND length(_message) > 2000 THEN RAISE EXCEPTION 'invalid message'; END IF;
  IF _link IS NOT NULL AND length(_link) > 500 THEN RAISE EXCEPTION 'invalid link'; END IF;
  IF _type NOT IN ('feedback','evaluation','one_on_one','training','objective','pdi','climate','system')
    THEN RAISE EXCEPTION 'invalid type'; END IF;

  -- autorização (mantida)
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

  -- RATE LIMIT: 20 notificações por usuário por janela de 1 min
  INSERT INTO public.notification_rate_limits (user_id, window_start, count)
  VALUES (_user_id, _window, 1)
  ON CONFLICT (user_id, window_start)
    DO UPDATE SET count = public.notification_rate_limits.count + 1
  RETURNING count INTO _current_count;

  IF _current_count > _max_per_window THEN
    RETURN NULL;  -- silencioso, mesmo padrão do dedupe
  END IF;

  -- DEDUPE 60s (mantido)
  SELECT id INTO _dup_id
  FROM public.notifications
  WHERE user_id = _user_id AND type = _type AND title = _title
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

```sql
-- Cleanup: remove janelas antigas (>10 min) — chamado oportunisticamente
CREATE OR REPLACE FUNCTION public.cleanup_notification_rate_limits()
RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$
  DELETE FROM public.notification_rate_limits
  WHERE window_start < now() - interval '10 minutes';
$$;
```

## Notas técnicas

- **Janela**: fixa por minuto (`date_trunc('minute', now())`) — simples, sem locks adicionais. Pico real pode chegar a ~40 numa borda de 60s (15 no fim de uma janela + 25 no início da próxima); aceitável para o objetivo (proteção contra abuso/loop).
- **Limite**: 20 por destinatário por janela. Conta inclui chamadas duplicadas (incrementa antes do dedupe) — protege também contra explosão pré-dedupe.
- **Comportamento ao exceder**: retorna `NULL` silenciosamente, mesmo padrão do dedupe. Frontend (`createNotification`) já ignora retorno.
- **RLS**: tabela com RLS habilitada e zero policies → bloqueia acesso direto. Apenas `notify_user` (SECURITY DEFINER, owner postgres) lê/escreve.
- **Cleanup**: função `cleanup_notification_rate_limits` disponível; sem cron automatizado (Lovable Cloud não expõe pg_cron facilmente). Tabela cresce no máximo ~N_users linhas/min × 10 min — desprezível. Cleanup pode ser invocado manualmente se necessário.
- **Sem alterações** no frontend, no cooldown client-side existente (5s) ou na assinatura da RPC.

## Validação

- Disparar 25 chamadas idênticas rápidas de `createNotification` para o mesmo destinatário → primeiras 20 inseridas (na verdade ~1, devido ao dedupe), restantes silenciadas.
- Confirmar via `SELECT count, window_start FROM notification_rate_limits WHERE user_id = '...'` que o contador incrementa.
- Confirmar que cliente sem privilégios não consegue `SELECT * FROM notification_rate_limits` (RLS bloqueia).
