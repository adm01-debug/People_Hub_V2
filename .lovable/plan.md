

## Notificação de burst com IDs dos eventos + deep link para Auditoria filtrada

### O que muda

A notificação enviada por `notify_sensitive_action_burst` hoje só diz "X ações nos últimos Y minutos" e linka para `/configuracoes?tab=audit` genérico. Vamos enriquecê-la com:

1. **Resumo dos IDs**: até 10 primeiros `security_audit_log.id` da janela na mensagem (e o total entre parênteses se exceder 10).
2. **Lista completa**: todos os IDs da janela passam como query param na URL para o front-end destacá-los.
3. **Deep link**: `/configuracoes?tab=audit&actor=<actor_id>&from=<first_at>&to=<last_at>&highlight=<id1,id2,...>` — abre a aba Auditoria já filtrada pelo ator e janela exata, com as linhas relevantes destacadas.

### 1. Migração SQL

`CREATE OR REPLACE FUNCTION public.notify_sensitive_action_burst(_actor_id uuid, _count int, _window_minutes int default null)`:

- Após o cooldown check, antes de montar `_msg`, seleciona os IDs da janela:
  ```sql
  SELECT array_agg(id ORDER BY created_at), min(created_at), max(created_at)
    INTO _ids, _first_at, _last_at
    FROM public.security_audit_log
   WHERE actor_id = _actor_id
     AND action IN ('role_granted','role_revoked','feedback_deleted','profile_updated_by_other')
     AND created_at >= now() - make_interval(mins => _w)
     AND created_at <= now();
  ```
- Monta `_ids_preview text` com os primeiros 10 IDs (truncados a 8 chars) separados por vírgula; se `array_length(_ids,1) > 10`, sufixo `... (+N mais)`.
- Mensagem nova:
  ```
  O usuário <name> executou <count> ações sensíveis nos últimos <w> minutos.
  Eventos: <id1>, <id2>, ... (+N mais)
  ```
- Link novo (ISO sem ms para URL limpa):
  ```
  /configuracoes?tab=audit&actor=<actor_id>&from=<first_at>&to=<last_at>&highlight=<id1,id2,...>
  ```
  Limita `highlight` a 50 IDs para não estourar URL (se houver mais, o filtro `actor + from + to` já cobre).

Sem mudança em assinatura, RLS, cooldown ou retorno — só conteúdo da notificação.

### 2. Front-end — `AuditLogTab` lê params da URL

**`src/hooks/useSecurityAuditLog.ts`**: adicionar opções `actor` (filtro por `actor_id`), `from`, `to`, `highlightIds` se ainda não existirem (verificar; senão, expor via opções do hook).

**`src/components/audit/AuditLogTab.tsx`**:
- `useSearchParams` para ler `actor`, `from`, `to`, `highlight`.
- Aplicar como filtros iniciais ao montar (e em mudanças de URL).
- Para cada linha cujo `id` está em `highlightIds`, aplicar classe `bg-warning/10 border-l-2 border-warning` e `data-highlighted="true"`.
- Banner discreto no topo quando há filtros vindos da URL: "Filtrando por alerta de burst — N eventos destacados. [Limpar filtros]".

**Configurações**: `src/pages/Configuracoes.tsx` já trata `?tab=audit` — sem mudança.

### 3. Edge function — sem mudança

`notify-sensitive-action-bursts` continua chamando `notify_sensitive_action_burst(actor, count, window)`. Toda a lógica de IDs+link fica server-side.

### 4. Testes

**Atualizar `supabase/functions/notify-sensitive-action-bursts/index.test.ts`**:
- T2 ganha asserção extra: notificação criada contém `link LIKE '%actor=<actor>%'` e `link LIKE '%highlight=%'`.
- Novo T13: 7 ações → mensagem contém `(+0 mais)` ou os 7 IDs (preview ≤ 10), e `highlight` na URL contém todos.
- Novo T14: 60 ações (acima do cap de 50 no highlight) → URL trunca highlight a 50 IDs mas mantém `actor+from+to` completos.

### Mudanças de arquivos

**Migração SQL única:**
- `CREATE OR REPLACE FUNCTION notify_sensitive_action_burst` com IDs + link enriquecido.

**Modificados:**
- `src/components/audit/AuditLogTab.tsx` — leitura de params + highlight de linhas.
- `src/hooks/useSecurityAuditLog.ts` — suportar `actor`, `from`, `to` se faltarem.
- `supabase/functions/notify-sensitive-action-bursts/index.test.ts` — asserções de link + 2 testes novos.

**Sem mudanças em:** edge function, RLS, settings, types gerados.

### Critérios de sucesso

- Disparar burst de 5 ações cria notificação cuja mensagem mostra preview de IDs.
- Clicar na notificação abre `/configuracoes?tab=audit` já filtrado pelo ator e janela, com as 5 linhas destacadas visualmente.
- Burst de 15 ações: mensagem mostra primeiros 10 IDs + "(+5 mais)"; URL highlight tem 15 IDs.
- Burst de 80 ações: URL highlight tem 50 IDs, mas filtro `actor+from+to` retorna todos os 80 e o usuário vê todos (50 destacados, 30 só dentro do filtro).
- T2/T13/T14 passam.
- Sem regressão no cooldown nem na detecção.

### Detalhes técnicos

- IDs truncados na mensagem (8 chars) só para legibilidade; URL leva UUIDs completos.
- `highlight` cap de 50 evita URLs > 2KB (50 UUIDs = ~1850 chars + outros params).
- `from`/`to` em ISO 8601 UTC; `AuditLogTab` já usa o mesmo formato dos outros filtros.
- Não criamos coluna nova em `security_alerts` (não existe ainda nesta iteração) — a info vive na própria notificação.
- Highlight aplica só visual (classe CSS + scroll-into-view do primeiro highlighted no mount); filtros `actor/from/to` é que reduzem o resultset.

### Fora de escopo

- Persistir os IDs em uma coluna `security_alerts.event_ids` — a tabela `security_alerts` ainda não existe (entrega futura aprovada mas não implementada). Quando vier, migra essa info para lá.
- Acknowledge/dismiss da notificação ou do alerta.
- Export CSV dos eventos do burst.
- Email/SMS além do in-app.
- Highlight persistente (após reload sem URL params).

