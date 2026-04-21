

## Validar rate-limit (25 RPCs → ~5 hits)

Smoke test manual no preview para confirmar que o rate-limit de `notify_user` (20/min/destinatário) está funcionando e que o card **Limites de notificação atingidos** registra os excessos.

### Passos

1. Navegar para `/configuracoes` no preview e abrir a aba **Auditoria** (visível só para admin).
2. Abrir DevTools → Console e colar o snippet abaixo, substituindo `<USER_ID>` pelo `auth.uid()` do admin logado (mesmo usuário envia para si mesmo — sempre autorizado pelo guard `_user_id = _actor`):
   ```js
   const { supabase } = await import('/src/integrations/supabase/client.ts');
   const userId = (await supabase.auth.getUser()).data.user.id;
   const results = await Promise.all(
     Array.from({ length: 25 }, (_, i) =>
       supabase.rpc('notify_user', {
         _user_id: userId,
         _type: 'system',
         _title: `Rate limit smoke #${Date.now()}`,
         _message: `burst ${i}`,
         _link: null,
       })
     )
   );
   console.table(results.map((r, i) => ({ i, id: r.data, error: r.error?.message })));
   ```
   Cada chamada usa `_message` único (`burst 0..24`) para escapar do dedupe de 60s e do cooldown client-side de 5s (que só aplica em `createNotification`, não em `supabase.rpc` direto).

3. Clicar **Atualizar** no card *Limites de notificação atingidos*.

### Resultado esperado

| Métrica | Valor |
|---|---|
| RPCs com `data != null` | 20 (primeiras 20 dentro da janela de 1 min) |
| RPCs com `data == null` | 5 (excedentes — função retorna `NULL` sem erro) |
| Linhas novas em `notification_rate_limit_hits` | 5, com `hit_count` 21..25 |
| Linhas novas em `notifications` (tipo `system`, título "Rate limit smoke #...") | 20 |

### Critérios de PASS/FAIL

- **PASS**: 5 hits aparecem no card com `Hits` 21–25, ator e destinatário batendo com o admin logado.
- **FAIL — sem hits**: rate-limit não disparou. Investigar `notification_rate_limits` (race no `ON CONFLICT`?) ou se as 25 chamadas caíram em duas janelas de minuto distintas (rodar de novo no início de um minuto).
- **FAIL — mais/menos hits**: contagem inesperada. Verificar se já havia notifications recentes do mesmo admin no minuto corrente inflando o contador.

### Cleanup

Notifications e hits expiram sozinhos (cleanup cron job já agendado: `notifications` mantidas, `rate_limits` 10min, `rate_limit_hits` 30 dias). Sem ação manual necessária.

### Não escopo

- Não alterar código, RLS ou a função `notify_user`.
- Não testar dedupe de 60s (já validado em cenário anterior) — por isso `_message` é único por chamada.
- Não testar cooldown client-side (5s) — bypass intencional usando `supabase.rpc` direto.

