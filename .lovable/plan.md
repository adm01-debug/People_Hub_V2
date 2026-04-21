

## Toast de feedback quando cooldown bloqueia notificação

### Mudança (1 arquivo)

**`src/hooks/useNotifications.ts`** — `createNotification` retorna silenciosamente quando `isOnCooldown` é true. Adicionar toast informativo via `sonner` (já usado no projeto, `<Sonner />` montado em `App.tsx`).

```ts
import { toast } from "sonner";

// dentro de createNotification, no early return do cooldown:
if (isOnCooldown(key)) {
  toast.info("Notificação já enviada recentemente", {
    description: "Aguarde alguns segundos antes de repetir a ação.",
    duration: 3000,
  });
  return;
}
```

### Consideração — opt-out

Cooldown também roda em fluxos de background (ex.: triggers automáticos futuros) onde toast seria ruído. Adicionar parâmetro opcional `silent?: boolean` no input de `createNotification`; quando `true`, pula o toast. Default `false` (mostra toast) preserva intenção do pedido.

```ts
export async function createNotification(input: {
  userId: string;
  type: (typeof NOTIFICATION_TYPES)[number];
  title: string;
  message?: string | null;
  link?: string | null;
  silent?: boolean;
}) { … }
```

### Ajuste nos testes

**`src/hooks/__tests__/useNotifications.cooldown.test.ts`** e **`useNotifications.cooldown-flows.test.ts`** — adicionar mock de `sonner` no topo para evitar erro de import sem DOM:

```ts
vi.mock("sonner", () => ({ toast: { info: vi.fn() } }));
```

Sem mudar asserts existentes (continuam contando `rpcMock` calls). Adicionar 1 caso novo no arquivo `cooldown.test.ts` confirmando que `toast.info` foi chamado no bloqueio e **não** foi chamado quando `silent: true`.

### Não escopo

- Não alterar consumidores existentes de `createNotification` — todos seguem comportamento default (mostram toast no bloqueio, comportamento desejado).
- Não trocar `sonner` por `useToast` legacy.
- Não mexer no dedupe server-side de 60s do `notify_user`.

### Validação

- Disparar duas reações idênticas em <5s no preview → toast "Notificação já enviada recentemente" aparece na 2ª.
- `npx vitest run src/hooks/__tests__/useNotifications.cooldown.test.ts useNotifications.cooldown-flows.test.ts` → verde.
- `npm run build` sem erros TS.

