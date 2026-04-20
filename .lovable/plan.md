

## Reconexão automática com backoff exponencial nos canais realtime

Hoje `createRealtimeChannel` apenas faz `console.warn` quando o status é `CHANNEL_ERROR` / `TIMED_OUT` / `CLOSED`. O supabase-js tem retry interno básico, mas não temos controle sobre intervalo nem teto. Vou adicionar uma camada de reconexão com backoff exponencial + jitter no próprio factory, transparente para todos os hooks que já usam (`useDashboard`, `useFeedbacks`, `useNotifications`, `usePDIList`, etc.).

### Estratégia

Quando o status for `CHANNEL_ERROR` ou `TIMED_OUT`:
1. Remover o canal atual via `supabase.removeChannel`.
2. Agendar reconexão com `setTimeout`, delay = `min(maxDelay, baseDelay * 2^attempt) + jitter`.
3. Recriar o canal com mesmas subscriptions e mesmo nome.
4. No `SUBSCRIBED`, resetar contador de tentativas.
5. Quando o caller chama `supabase.removeChannel(ch)` no cleanup do `useEffect`, marcar como "disposed" e cancelar timer pendente para não reconectar zombie.

### Parâmetros

- `baseDelay`: 1000ms
- `maxDelay`: 30000ms (30s)
- `maxAttempts`: 10 (depois disso, para de tentar e loga erro persistente — evita loop infinito em outage longo)
- Jitter: ±20% do delay calculado, para evitar thundering herd quando vários canais reconectam juntos

Curva: 1s → 2s → 4s → 8s → 16s → 30s → 30s → … (cap)

### Mudanças de arquivo

**`src/lib/realtime.ts`** (única modificação):

- Manter assinatura pública de `createRealtimeChannel` 100% compatível — hooks existentes não mudam.
- Internamente, encapsular a criação do channel em uma função `connect()` que pode ser re-chamada.
- Retornar um objeto `RealtimeChannel` que ainda é o canal "vivo" atual; substituir referência interna no reconnect. Como os callers só usam `supabase.removeChannel(ch)` no cleanup, vou retornar um **proxy mínimo** que mantém referência ao canal atual e expõe `unsubscribe` redirecionado.
- **Decisão pragmática**: em vez de proxy complexo, alterar o retorno para um objeto `{ channel: RealtimeChannel; dispose: () => void }` quebraria callers. Vou manter o retorno como `RealtimeChannel` (o primeiro instanciado) e interceptar `removeChannel` via flag interna `disposedChannels` (Set por nome) — quando `removeChannel` é chamado pelo caller, a flag para o ciclo de reconexão.
- Mais limpo: adicionar uma função auxiliar `markDisposed(name)` exportada que os hooks **não precisam chamar** — em vez disso, sobrescrever o método `unsubscribe` do canal retornado para também marcar disposed. O `supabase.removeChannel` chama `unsubscribe` internamente, então isso cobre o caso.

**Implementação final em `realtime.ts`**:

```ts
// pseudo
const reconnectState = new Map<string, { attempts: number; timer: number | null; disposed: boolean }>();

function scheduleReconnect(name, subs, onStatus) {
  const state = reconnectState.get(name)!;
  if (state.disposed || state.attempts >= MAX_ATTEMPTS) return;
  const delay = Math.min(MAX_DELAY, BASE_DELAY * 2 ** state.attempts);
  const jitter = delay * (0.8 + Math.random() * 0.4);
  state.attempts += 1;
  state.timer = window.setTimeout(() => connect(name, subs, onStatus), jitter);
}

function connect(name, subs, onStatus) {
  // ... mesma lógica atual ...
  channel.subscribe((status, err) => {
    if (status === "SUBSCRIBED") {
      reconnectState.get(name)!.attempts = 0;
    }
    if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
      console.warn(`[${name}] realtime ${status}, reconectando (tentativa ${state.attempts + 1})`, err);
      supabase.removeChannel(channel);
      scheduleReconnect(name, subs, onStatus);
    }
    onStatus?.(status, err);
  });

  // intercepta unsubscribe para marcar disposed e cancelar timer
  const origUnsub = channel.unsubscribe.bind(channel);
  channel.unsubscribe = async () => {
    const s = reconnectState.get(name);
    if (s) { s.disposed = true; if (s.timer) clearTimeout(s.timer); }
    return origUnsub();
  };
  return channel;
}
```

### Compatibilidade

- Callers atuais (`useDashboard`, `useFeedbacks`, `useNotifications`, `usePDIList`, etc.) **não mudam**. Continuam chamando `supabase.removeChannel(ch)` no cleanup, o que dispara `unsubscribe` interceptado e para o ciclo de reconexão.
- Testes existentes em `notifications-channel.test.tsx` e `pdi-list-realtime.test.tsx` continuam válidos — mockam `supabase.channel` e não exercitam o caminho de erro.

### Novo teste de regressão

**`src/test/regressions/realtime-reconnect.test.ts`** (novo):

- Mock de `supabase.channel` que permite invocar manualmente o callback de `subscribe` com `CHANNEL_ERROR`.
- Usa `vi.useFakeTimers()` para avançar o tempo e validar que:
  1. Após `CHANNEL_ERROR`, um novo `channel(name)` é criado dentro de ~1s (primeira tentativa).
  2. Após segunda falha, a próxima tentativa ocorre em ~2s (backoff dobrou).
  3. `unsubscribe()` cancela o timer pendente — nenhum reconnect após dispose.
  4. `SUBSCRIBED` reseta o contador de attempts.

### Validação manual (continua sendo a mesma do roteiro anterior)

1. Abrir preview, login, DevTools → Console filtrando `realtime`.
2. Network → Offline.
3. Esperado agora: warns `realtime CHANNEL_ERROR, reconectando (tentativa 1)`, depois `(tentativa 2)`, etc. — intervalo crescente entre cada tentativa.
4. Voltar para No throttling → próxima tentativa resulta em `SUBSCRIBED` (silencioso) e contador zera.
5. Navegar para outra rota durante o offline → cleanup do `useEffect` chama `removeChannel` → ciclo para (sem mais tentativas no console).

### Limites e trade-offs

- Cap de 10 tentativas evita loop infinito; após isso o canal fica morto até remount do componente. Aceitável porque após 10 tentativas (~3 minutos de outage) o usuário provavelmente já recarregou ou navegou.
- Estado global `reconnectState` é por nome de canal. Como já incluímos `useId()` nos nomes (ex: `dashboard-rt-{uid}-{useId}`), não há colisão entre instâncias do mesmo hook em componentes diferentes.
- Não há fila de eventos perdidos durante offline — Supabase Realtime não garante delivery histórico em postgres_changes. Aceitável: hooks já fazem refetch completo on-mount.

