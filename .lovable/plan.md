

## Incluir `message` no dedupe de notificações

Hoje a chave de dedupe usa apenas `(user_id, type, title)` em ambas as camadas. Como o `title` costuma ser fixo (ex.: "Novo feedback recebido"), qualquer 2ª notificação com `message` diferente acaba bloqueada por engano — ou, no caso oposto, se quisermos reforçar para mensagens idênticas, precisamos comparar o conteúdo completo.

Objetivo: deduplicar quando `(user_id, type, title, message)` forem **todos iguais**, permitindo notificações legítimas com mesmo título mas conteúdo diferente.

### Mudanças

#### 1) Migração SQL — atualizar `notify_user`

Substituir a checagem de duplicata para incluir `message` (com `IS NOT DISTINCT FROM` para tratar `NULL = NULL` como igual):

```sql
SELECT id INTO _dup_id
FROM public.notifications
WHERE user_id = _user_id
  AND type = _type
  AND title = _title
  AND message IS NOT DISTINCT FROM _message
  AND created_at > now() - interval '60 seconds'
LIMIT 1;
```

Restante da função (rate limit, autorização, INSERT) fica intacto.

Índice de apoio (opcional, mas barato e melhora a busca pela janela de 60s):

```sql
CREATE INDEX IF NOT EXISTS idx_notifications_dedupe
  ON public.notifications (user_id, type, title, created_at DESC);
```

#### 2) Cliente — `src/hooks/useNotifications.ts`

Incluir `message` na chave de cooldown in-memory de 5s para alinhar com o servidor:

- Trocar `const key = ${parsed.data.userId}|${parsed.data.type}|${parsed.data.title}` por:
  ```ts
  const key = `${parsed.data.userId}|${parsed.data.type}|${parsed.data.title}|${parsed.data.message ?? ""}`;
  ```

Sem mudanças na assinatura pública de `createNotification` nem nos chamadores.

### Impacto

- **Antes**: 2 feedbacks distintos para a mesma pessoa em 60s → apenas 1 notificação (o usuário perde o aviso do 2º).
- **Depois**: 2 feedbacks com `message` diferente → 2 notificações. 2 chamadas idênticas (mesmo conteúdo completo) ainda são deduplicadas.
- Janela de 60s no servidor e cooldown de 5s no cliente permanecem.
- Rate limit de 20/min/usuário permanece.

### Validação

- Reexecutar o cenário anterior: enviar 2 feedbacks ao mesmo destinatário com **mensagens diferentes** dentro de 60s → esperar **2 notificações** em `public.notifications`.
- Enviar 2 vezes o **mesmo** feedback (mesmo destinatário, tipo, título e mensagem) em sequência → esperar **1 notificação** (dedupe ativo).
- Conferir no console que não há erros de RPC.

### Não muda

- Schema da tabela `notifications`.
- RLS, triggers de auditoria, rate limit.
- Chamadas existentes a `createNotification` (nenhum call site precisa ser alterado).

