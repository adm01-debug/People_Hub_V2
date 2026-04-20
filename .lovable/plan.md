

## Auditoria leve de hits de rate limit em notificações

Quando `notify_user` detecta que o usuário ultrapassou 20 notificações/min, hoje retorna `NULL` silenciosamente. Sem visibilidade, não dá para distinguir entre **abuso real**, **loop no frontend** ou **uso legítimo intenso**. Solução: registrar cada estouro em uma tabela append-only enxuta e expô-la no painel de auditoria existente.

### Mudança 1 — Nova tabela `notification_rate_limit_hits`

Migration cria:

```sql
CREATE TABLE public.notification_rate_limit_hits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,           -- destinatário pretendido
  actor_id uuid,                   -- quem disparou (auth.uid())
  type text NOT NULL,              -- tipo da notificação bloqueada
  title text NOT NULL,             -- título tentado (max 200, validado no RPC)
  window_start timestamptz NOT NULL,
  hit_count int NOT NULL,          -- count no momento do bloqueio (>20)
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_nrlh_created_at ON public.notification_rate_limit_hits (created_at DESC);
CREATE INDEX idx_nrlh_actor ON public.notification_rate_limit_hits (actor_id, created_at DESC);
```

**RLS**:
- `ENABLE ROW LEVEL SECURITY`
- `INSERT` direto bloqueado (`with check false`) — só o RPC `notify_user` (SECURITY DEFINER) escreve.
- `SELECT` apenas para `admin` via `has_role(auth.uid(), 'admin')`.
- Sem `UPDATE`/`DELETE` policies → append-only.

### Mudança 2 — Atualizar `notify_user` RPC

Único trecho alterado: o ramo onde `_current_count > _max_per_window`. Antes de `RETURN NULL`, inserir uma linha em `notification_rate_limit_hits`:

```sql
IF _current_count > _max_per_window THEN
  INSERT INTO public.notification_rate_limit_hits
    (user_id, actor_id, type, title, window_start, hit_count)
  VALUES
    (_user_id, _actor, _type, _title, _window, _current_count);
  RETURN NULL;
END IF;
```

Resto da função permanece igual (validações, dedupe server-side, INSERT em `notifications`).

**Nota**: registramos **toda tentativa acima do teto** na mesma janela. Em uma rajada de 25 com `_message` único, gera 5 hits — visibilidade granular do volume excedido. Sem `message`/`link` por privacidade (basta `type` + `title` para diagnóstico).

### Mudança 3 — Limpeza periódica

Estender `cleanup_notification_rate_limits()` (já agendada via pg_cron a cada 10 min) para também podar hits antigos (>30 dias, retenção curta, é log operacional não compliance):

```sql
CREATE OR REPLACE FUNCTION public.cleanup_notification_rate_limits()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  DELETE FROM public.notification_rate_limits
  WHERE window_start < now() - interval '10 minutes';

  DELETE FROM public.notification_rate_limit_hits
  WHERE created_at < now() - interval '30 days';
$$;
```

Zero mudança no job `pg_cron` — ele já chama essa função.

### Mudança 4 — Hook + UI no painel de auditoria

**Novo hook** `src/hooks/useRateLimitHits.ts`: padrão idêntico a `useSecurityAuditLog` (gate por `hasRole('admin')`, `useCallback` + `useEffect` para load, `setLoading`/`setError`/`setEntries`, expõe `reload`). Lê últimos 100 com `select * from notification_rate_limit_hits order by created_at desc limit 100`.

**Nova aba** `src/components/audit/RateLimitHitsTab.tsx` (espelho de `AuditLogTab.tsx`):
- Header com ícone `Activity` ou `AlertTriangle`, título "Limites de notificação atingidos", descrição "Tentativas que excederam 20 notificações/minuto. Útil para detectar loops ou abuso."
- Botão "Atualizar".
- Estados: gate de admin, loading (skeletons), error, vazio (`EmptyState`), tabela.
- Colunas: Quando (`formatDistanceToNow` ptBR) · Ator (email via lookup separado **opcional na v1** — começar mostrando `actor_id` truncado, ator humano fica como melhoria futura) · Destinatário (id truncado) · Tipo (Badge) · Título · Hits na janela (`hit_count`).

**Integração**: em `src/pages/Configuracoes.tsx` (assumindo que é onde `AuditLogTab` está montado — confirmar no momento da implementação), adicionar nova `<TabsTrigger>`/`<TabsContent>` ao lado de "Auditoria de segurança", ou empilhar como segundo `Card` na mesma aba se já houver scroll vertical. Decisão durante a implementação após ler o arquivo da página.

### Não muda

- Schema de `notifications` e `notification_rate_limits`.
- RLS de outras tabelas.
- Frontend que cria notificações (`createNotification`, callers).
- Cooldown client-side de 5s.
- Job pg_cron já agendado.

### Validação

1. Após migration, confirmar tabela criada e RLS ativa:
   ```sql
   select * from pg_tables where tablename = 'notification_rate_limit_hits';
   select polname, polcmd from pg_policy where polrelid = 'public.notification_rate_limit_hits'::regclass;
   ```
2. Disparar rajada de 25 RPCs no console do preview (script já validado anteriormente, com `_message` único).
3. Conferir: `select count(*) from notification_rate_limit_hits where created_at > now() - interval '2 minutes';` — esperar **5 linhas** (hits 21–25).
4. Abrir Configurações como admin → ver as 5 entradas listadas.

### Riscos e mitigações

- **Performance**: 1 INSERT extra apenas no caminho de erro (>20/min/usuário) — desprezível.
- **Crescimento**: limpeza automática mantém retenção em 30 dias.
- **Privacidade**: não armazenamos `message`/`link`, apenas metadados de tráfego.

