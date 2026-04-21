

## Validar dedupe server-side (cenário B)

### Objetivo

Confirmar que `notify_user` (RPC) deduplica corretamente: 2 INSERTs em `feedbacks` com mensagem idêntica para o mesmo destinatário, em janela <60s, devem produzir **1 única** linha em `notifications` (e não 2).

### Queries somente-leitura

1. **Feedbacks idênticos recentes** (mesmo `to_id` + mesmo trecho de `message`, últimos 60 min):
   ```sql
   SELECT to_id, left(message,120) AS msg_key, COUNT(*) AS n,
          MIN(created_at) AS first_at, MAX(created_at) AS last_at,
          EXTRACT(EPOCH FROM (MAX(created_at)-MIN(created_at))) AS span_s
   FROM public.feedbacks
   WHERE created_at > now() - interval '60 minutes'
   GROUP BY to_id, left(message,120)
   HAVING COUNT(*) > 1;
   ```

2. **Notifications correspondentes** (para cada `to_id` + `title='Você recebeu um novo feedback'` + mesmo `message`):
   ```sql
   SELECT user_id, title, message, COUNT(*) AS n,
          MIN(created_at) AS first_at, MAX(created_at) AS last_at
   FROM public.notifications
   WHERE type = 'feedback'
     AND created_at > now() - interval '60 minutes'
   GROUP BY user_id, title, message
   ORDER BY last_at DESC;
   ```

3. **Postgres logs** (últimos 60 min, severity WARNING/ERROR contendo `notify_user` ou `duplicate`):
   ```sql
   select postgres_logs.timestamp, event_message, parsed.error_severity
   from postgres_logs
     cross join unnest(metadata) as m
     cross join unnest(m.parsed) as parsed
   where postgres_logs.timestamp > now() - interval '60 minutes'
     and (event_message ilike '%notify_user%' or event_message ilike '%duplicate%')
   order by timestamp desc
   limit 50;
   ```

### Critério de veredito

| Cenário em `feedbacks` | Esperado em `notifications` | Resultado |
|---|---|---|
| 2 feedbacks idênticos `to_id=X, msg=M`, span <60s | 1 linha (`user_id=X, message=M`) | **PASS** dedupe server-side OK |
| 2 feedbacks idênticos, span <60s | 2 linhas | **FAIL** dedupe falhou — investigar `notify_user` |
| Nenhum par idêntico encontrado | n/a | **INCONCLUSIVO** — pedir ao usuário para disparar o cenário (2 envios idênticos consecutivos via UI) |

### Não escopo

- Não inserir feedbacks de teste (read-only).
- Não alterar `notify_user` nem RLS.
- Cooldown client-side (5s) já validado em vitest — foco aqui é só o guard de 60s do RPC.

