

## Helper compartilhado para canais realtime

Eliminar a repetição do callback `subscribe(status => ...)` espalhada por 6+ hooks (`useDashboard`, `useNotifications`, `usePDIList`, `useObjectivesList`, `useEvaluationsList`, `useOneOnOnesList`, etc.) centralizando em um único helper.

### 1. Novo arquivo `src/lib/realtime.ts`

Exporta `createRealtimeChannel(name, configure)`:

```ts
import { supabase } from "@/integrations/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";

type TableSubscription = {
  table: string;
  event?: "INSERT" | "UPDATE" | "DELETE" | "*";
  filter?: string;
  onChange: (payload: any) => void;
};

export function createRealtimeChannel(
  name: string,
  subscriptions: TableSubscription[],
): RealtimeChannel {
  let channel = supabase.channel(name);
  for (const sub of subscriptions) {
    channel = channel.on(
      "postgres_changes",
      {
        event: sub.event ?? "*",
        schema: "public",
        table: sub.table,
        ...(sub.filter ? { filter: sub.filter } : {}),
      },
      sub.onChange,
    );
  }
  channel.subscribe((status) => {
    if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
      console.warn(`[${name}] realtime subscribe status:`, status);
    }
  });
  return channel;
}
```

Mantém o **formato exato** dos warns já validados: `[<name>] realtime subscribe status: <STATUS>`. O `name` recebido continuará incluindo `<canal>-<uid>-<channelId>` como hoje.

### 2. Refatorar hooks para consumir o helper

Substituir o bloco repetido em cada hook:

```ts
// antes
const ch = supabase
  .channel(`xxx-rt-${user.id}-${channelId}`)
  .on("postgres_changes", { ... }, () => fetchAll())
  .on("postgres_changes", { ... }, () => fetchAll())
  .subscribe((status) => { if (...) console.warn(...); });

// depois
const ch = createRealtimeChannel(`xxx-rt-${user.id}-${channelId}`, [
  { table: "tabela_a", onChange: () => fetchAll() },
  { table: "tabela_b", onChange: () => fetchAll() },
]);
```

Hooks a atualizar:
- `src/hooks/useDashboard.ts`
- `src/hooks/useNotifications.ts` (preserva os 3 listeners INSERT/UPDATE/DELETE com `filter: user_id=eq.${userId}` e o callback especial de `announce` no INSERT)
- `src/hooks/usePDIList.ts`
- `src/hooks/useObjectivesList.ts`
- `src/hooks/useEvaluationsList.ts`
- `src/hooks/useOneOnOnesList.ts`
- Qualquer outro hook que use `supabase.channel(...).on(...).subscribe(...)` — fazer um sweep com `code--search_files` para confirmar a lista completa antes de editar.

`useEffect` cleanup permanece idêntico: `supabase.removeChannel(ch)`.

### 3. Compatibilidade com testes

- `src/test/mocks/supabase.ts` já expõe `channel` com `.on().subscribe()` chainable — o helper continua funcionando sem mudanças no mock.
- `src/test/regressions/notifications-channel.test.tsx` valida o regex `^notif-rt-test-user-id-.+` no nome do canal — preservado, pois o hook continua passando o mesmo nome ao helper.

### 4. Validação

- Todos os testes existentes (incluindo `notifications-channel.test.tsx` e `pdi-list-realtime.test.tsx`) continuam passando.
- Console mostra warns no formato `[<name>] realtime subscribe status: CLOSED` quando há perda de conexão (formato preservado).
- Nenhuma mudança de comportamento em runtime: mesmos canais, mesmos eventos, mesmo cleanup.

### Notas técnicas

- Sem mudança de schema, sem migração, sem novas dependências.
- Helper é puramente uma fábrica — não gerencia ciclo de vida (cleanup permanece responsabilidade do `useEffect`).
- Permite no futuro extender com retry/backoff em um único ponto, sem tocar nos hooks consumidores.

