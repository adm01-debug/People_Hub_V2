

## Teste de regressão para cooldown client-side de 5s

Já existe `src/hooks/__tests__/useNotifications.cooldown.test.ts` cobrindo exatamente esse cenário (1ª chamada passa, 2ª idêntica em <5s bloqueia, após 5s passa de novo, chave diferente passa). Cobertura atual: 4 casos via `vi.useFakeTimers()` e mock de `supabase.rpc`.

### O que falta

O teste atual não cobre **rajadas reais dos fluxos sensíveis** (reações em feedback, atualizações de KR), que foram justamente os que validamos manualmente. Adicionar um arquivo complementar que simule esses padrões de chamada com títulos/mensagens reais reforça a regressão e documenta o contrato.

### Mudança (1 arquivo novo)

**`src/hooks/__tests__/useNotifications.cooldown-flows.test.ts`**

Mesma infra do teste existente (mock `supabase.rpc`, `vi.useFakeTimers`), com 3 cenários focados em padrões reais:

1. **Reação repetida em feedback** (curtir → descurtir → curtir mesmo emoji em <5s) → 1 RPC.
2. **Reação com emoji diferente** após 1s → 2 RPCs (chave `message` diferente).
3. **Update de KR mesmo valor em rajada** (3 cliques rápidos) → 1 RPC; mudar valor → 2 RPCs.
4. **Isolamento entre usuários** — mesma chave, `userId` diferente → 2 RPCs.

Cada caso usa `loadFresh()` (igual ao teste existente) para resetar o `Map` interno via `vi.resetModules()`.

### Validação

- `npx vitest run src/hooks/__tests__/useNotifications.cooldown-flows.test.ts` → 4 testes passando.
- `npx vitest run` → suíte completa verde, sem regressão nos testes pré-existentes.
- Sem mudanças em código de produção (`src/hooks/useNotifications.ts` permanece intocado).

### Não escopo

- Não duplicar os 4 casos básicos já cobertos no `useNotifications.cooldown.test.ts`.
- Não testar dedupe server-side (`notify_user` 60s) — pertence a teste de migration/SQL, fora da camada client.
- Não adicionar workflow CI separado — o `regressions.yml` já roda `src/test/regressions/` e o vitest default cobre `src/**/*.test.ts`.

