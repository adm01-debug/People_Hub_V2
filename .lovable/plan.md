
Adicionar cooldown client-side em `createNotification` (`src/hooks/useNotifications.ts`): ignorar chamadas idênticas dentro de 5s no mesmo cliente, complementando o dedupe server-side (60s).

## Mudança

Em `src/hooks/useNotifications.ts`, no escopo do módulo (acima de `createNotification`):

```ts
const COOLDOWN_MS = 5000;
const recentCalls = new Map<string, number>();

function isOnCooldown(key: string): boolean {
  const now = Date.now();
  const last = recentCalls.get(key);
  // Limpa entradas expiradas oportunisticamente
  if (recentCalls.size > 100) {
    for (const [k, t] of recentCalls) {
      if (now - t > COOLDOWN_MS) recentCalls.delete(k);
    }
  }
  if (last !== undefined && now - last < COOLDOWN_MS) return true;
  recentCalls.set(key, now);
  return false;
}
```

Dentro de `createNotification`, após `parsed.success` e antes do `supabase.rpc`:

```ts
const key = `${parsed.data.userId}|${parsed.data.type}|${parsed.data.title}`;
if (isOnCooldown(key)) return;
```

## Notas

- **Critério de igualdade**: `userId + type + title` (mesmo do dedupe server-side, consistência total).
- **Escopo**: variável de módulo → compartilhado entre todos os componentes/hooks que usam `createNotification` na mesma aba. Recarregar a página reseta (aceitável).
- **Janela**: 5s client-side; 60s server-side. Camadas complementares — client evita round-trip desnecessário, server protege contra múltiplas abas/dispositivos.
- **Sem alteração** em assinatura, retorno, validação Zod, ou em quem chama. Retorno silencioso (`return`), idêntico ao comportamento já esperado quando RPC retorna `NULL`.
- **Memória**: limite de ~100 entradas com limpeza oportunística — sem leak em sessões longas.
