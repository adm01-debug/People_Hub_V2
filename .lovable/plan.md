

## Throttle de warns em `createRealtimeChannel`

Em offline prolongado, cada `CHANNEL_ERROR`/`TIMED_OUT` (até 10 tentativas por canal, por hook) gera um `console.warn`, inundando o DevTools. Adicionar throttle de **1 warn por canal por minuto**.

### Mudança

`src/lib/realtime.ts`:

- Adicionar `lastWarnAt` ao `ReconnectState` (timestamp do último warn emitido para esse canal).
- Constante `WARN_THROTTLE_MS = 60_000`.
- No bloco que loga reconexão, só chamar `console.warn` se `Date.now() - state.lastWarnAt >= WARN_THROTTLE_MS`. Atualizar `lastWarnAt` ao emitir.
- Resetar `lastWarnAt = 0` quando status `SUBSCRIBED` chegar (próximo erro depois de reconectar volta a logar imediatamente — útil para diagnosticar flapping).
- O `console.warn` do "max attempts reached" continua sem throttle (só dispara 1x por canal).
- O `console.warn` de `CLOSED` (quando não há `onStatusChange`) também fica fora do throttle (evento único por desmontagem).

### Esqueleto

```ts
const WARN_THROTTLE_MS = 60_000;

interface ReconnectState {
  attempts: number;
  timer: ReturnType<typeof setTimeout> | null;
  disposed: boolean;
  lastWarnAt: number; // novo
}

// ao construir state inicial:
{ attempts: 0, timer: null, disposed: false, lastWarnAt: 0 }

// no handler de status:
if (status === "SUBSCRIBED") {
  s.attempts = 0;
  s.lastWarnAt = 0;
}
if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
  const now = Date.now();
  if (now - s.lastWarnAt >= WARN_THROTTLE_MS) {
    console.warn(`[${name}] realtime ${status}, reconectando (tentativa ${nextAttempt}/${MAX_ATTEMPTS})`, err);
    s.lastWarnAt = now;
  }
  // ... resto igual (origUnsub + scheduleReconnect)
}
```

### Validação

- Offline: primeiro erro loga; próximas tentativas dentro de 60s ficam silenciosas; após 60s loga 1x novamente.
- Reconectado (`SUBSCRIBED`) e novo erro: loga imediatamente (reset).
- Comportamento de reconexão (backoff, max attempts, dispose) inalterado.
- Testes existentes em `src/test/regressions/realtime-reconnect.test.ts` continuam passando (não asseram sobre `console.warn`).

### Fora de escopo

- Sem expor configuração do throttle.
- Sem agregação/contador de warns suprimidos (overhead desnecessário).
- Sem novo teste unitário do throttle nesta iteração.

