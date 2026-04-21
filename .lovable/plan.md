

## Teste vitest: cooldown client-side com mensagens diferentes vs idênticas

### Estado atual

`src/hooks/__tests__/useNotifications.cooldown.test.ts` já cobre:
- 1ª chamada dispara RPC
- 2ª idêntica em <5s bloqueia
- Após 5s passa de novo
- Chave diferente (`message`) não bloqueia
- Toast mostrado no bloqueio / suprimido com `silent`

E `useNotifications.cooldown-flows.test.ts` cobre rajadas reais (reações, KR, isolamento por usuário).

O cenário pedido — "mensagens diferentes geram 2 RPCs; idênticas em rajada geram 1" no contexto de **feedback recém-criado** (`type: "feedback"`, `title: "Você recebeu um novo feedback"`, mesma `userId` destinatário) — não está explicitamente coberto como suite dedicada. Vale criar para espelhar 1:1 o roteiro de validação manual do plano anterior e travar a regressão.

### Mudança (1 arquivo novo)

**`src/hooks/__tests__/useNotifications.feedback-dedupe.test.ts`**

Mesma infra dos testes existentes (mock `supabase.rpc` + `sonner`, `vi.useFakeTimers`, `loadFresh()` com `vi.resetModules()` para limpar o `Map` de cooldown entre cenários).

4 casos focados no fluxo de feedback:

1. **2 mensagens diferentes ao mesmo destinatário em rajada → 2 RPCs**
   - `message: "Ótima entrega no projeto X"` → 200ms → `message: "Excelente colaboração na reunião"`.
   - Expect: `rpcMock` chamado 2x, ambos com `_type: "feedback"`, `_user_id` igual, `_message` distintos.

2. **2 mensagens idênticas ao mesmo destinatário em rajada → 1 RPC**
   - `message: "Bom trabalho na demo"` → 1000ms → mesma `message`.
   - Expect: `rpcMock` chamado 1x; toast.info chamado 1x (cooldown ativou).

3. **Idênticas com `silent: true` (fluxo real do `useFeedbacks`) → 1 RPC, 0 toasts**
   - Reproduz exatamente o payload que `useFeedbacks.sendFeedback` monta.
   - Expect: `rpcMock` 1x, `toast.info` 0x (silent suprime).

4. **Mesma mensagem para destinatários diferentes → 2 RPCs**
   - Garante que a chave do cooldown inclui `userId` (B vs C recebem separadamente).

### Não escopo

- Não duplicar casos já cobertos em `cooldown.test.ts` (chave diferente genérica, retorno após 5s).
- Não testar dedupe server-side de 60s do `notify_user` (escopo SQL, fora do client).
- Não tocar código de produção — `useNotifications.ts` e `useFeedbacks.ts` permanecem intocados.

### Validação

- `npx vitest run src/hooks/__tests__/useNotifications.feedback-dedupe.test.ts` → 4 testes verdes.
- `npx vitest run` → suíte completa sem regressão.

