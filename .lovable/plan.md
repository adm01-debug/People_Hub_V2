

## Teste unitário para o cooldown de notificações

`isOnCooldown` é uma função module-private em `src/hooks/useNotifications.ts`. Para testá-la sem expor API interna, o teste exercita o comportamento via `createNotification` (que é exportada e usa `isOnCooldown` internamente), mockando `supabase.rpc` e controlando o tempo com `vi.useFakeTimers()`.

### Arquivo novo

`src/hooks/__tests__/useNotifications.cooldown.test.ts`

### Cobertura

Três cenários, cada um em seu próprio `it`:

1. **1ª chamada passa** — `createNotification({...})` dispara `supabase.rpc("notify_user", ...)` exatamente 1 vez.
2. **2ª chamada dentro de 5s é bloqueada** — após avançar o relógio 1s, nova chamada com **mesma chave** (`userId|type|title|message`) NÃO chama `rpc` (contador permanece em 1).
3. **3ª chamada após expirar passa novamente** — após avançar o relógio +5s (total 6s desde a 1ª), nova chamada dispara `rpc` (contador = 2).

Cenário extra (bônus, mesmo arquivo):

4. **Chave diferente não é bloqueada** — uma chamada com `message` diferente dentro da janela de 5s passa normalmente, validando a chave composta atualizada na iteração anterior.

### Implementação

- `vi.mock("@/integrations/supabase/client", ...)` retornando `supabase.rpc` como `vi.fn().mockResolvedValue({ error: null })` (usar o mock já existente em `src/test/mocks/supabase.ts` é a opção mais limpa — basta `import "@/test/mocks/supabase"` no topo, ou recriar inline para granularidade).
- `vi.useFakeTimers()` em `beforeEach` e `vi.useRealTimers()` em `afterEach`.
- `vi.advanceTimersByTime(ms)` entre as chamadas para simular o passar do tempo. Como `isOnCooldown` usa `Date.now()`, fake timers controlam o relógio.
- `vi.resetModules()` antes de cada teste para limpar o `recentCalls` Map module-scoped (caso contrário o estado vaza entre testes). Re-importar `createNotification` dinamicamente após o reset.

### Esqueleto

```ts
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { supabaseMock } from "@/test/mocks/supabase";

const baseInput = {
  userId: "00000000-0000-0000-0000-000000000001",
  type: "feedback" as const,
  title: "Novo feedback recebido",
  message: "Olá",
};

describe("createNotification cooldown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetModules();
    supabaseMock.rpc.mockClear();
  });
  afterEach(() => vi.useRealTimers());

  it("1ª chamada dispara RPC", async () => {
    const { createNotification } = await import("@/hooks/useNotifications");
    await createNotification(baseInput);
    expect(supabaseMock.rpc).toHaveBeenCalledTimes(1);
  });

  it("2ª chamada idêntica dentro de 5s é bloqueada", async () => {
    const { createNotification } = await import("@/hooks/useNotifications");
    await createNotification(baseInput);
    vi.advanceTimersByTime(1000);
    await createNotification(baseInput);
    expect(supabaseMock.rpc).toHaveBeenCalledTimes(1);
  });

  it("3ª chamada após 5s passa de novo", async () => {
    const { createNotification } = await import("@/hooks/useNotifications");
    await createNotification(baseInput);
    vi.advanceTimersByTime(1000);
    await createNotification(baseInput); // bloqueada
    vi.advanceTimersByTime(5000);          // total 6s desde a 1ª
    await createNotification(baseInput);
    expect(supabaseMock.rpc).toHaveBeenCalledTimes(2);
  });

  it("mensagem diferente não é bloqueada (chave composta)", async () => {
    const { createNotification } = await import("@/hooks/useNotifications");
    await createNotification(baseInput);
    vi.advanceTimersByTime(500);
    await createNotification({ ...baseInput, message: "Outra mensagem" });
    expect(supabaseMock.rpc).toHaveBeenCalledTimes(2);
  });
});
```

### Não muda

- `src/hooks/useNotifications.ts` (testa caixa preta via API exportada).
- Mock global em `src/test/mocks/supabase.ts` (reaproveitado).
- Setup do vitest.

### Validação

- Rodar `vitest run src/hooks/__tests__/useNotifications.cooldown.test.ts` → 4 testes passam.
- Rodar suíte completa para garantir que não houve regressão.

