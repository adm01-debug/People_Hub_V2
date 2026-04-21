

## Logs de diagnóstico em `createRealtimeChannel`

Hoje só logamos `CHANNEL_ERROR`/`TIMED_OUT` (com throttle) e `CLOSED`. Para diagnóstico completo de flapping/reconexão, adicionar logs de **`SUBSCRIBED`** (sucesso) e de **tentativa de reconexão agendada** (com delay calculado).

### Mudanças

`src/lib/realtime.ts`:

1. **Log de `SUBSCRIBED`** (`console.info`):
   - Sempre que o canal conectar com sucesso.
   - Se `attempts > 0` (era uma reconexão), incluir quantas tentativas foram necessárias: `[name] realtime SUBSCRIBED (após N tentativas)`.
   - Se `attempts === 0` (primeira conexão), log curto: `[name] realtime SUBSCRIBED`.
   - **Sem throttle** — só dispara 1x por ciclo de conexão bem-sucedida.

2. **Log de reconexão agendada** (`console.info`) em `scheduleReconnect`:
   - Logar o delay computado e número da tentativa: `[name] realtime: reconectando em ${delay}ms (tentativa ${attempts}/${MAX_ATTEMPTS})`.
   - **Aplica o mesmo throttle de 60s** (`lastWarnAt`) para não inundar em offline prolongado — usar o mesmo timestamp já existente, já que warn de erro e info de schedule são da mesma família de eventos.
   - Posicionar o log **antes** do `setTimeout`, depois de calcular `delay` e incrementar `attempts`.

3. **Não alterar**:
   - Log de "max attempts reached" (continua `console.warn`, sem throttle).
   - Log de `CLOSED` (continua como está).
   - Log de `CHANNEL_ERROR`/`TIMED_OUT` (continua `console.warn` com throttle).

### Esqueleto

```ts
// no handler de status:
if (status === "SUBSCRIBED") {
  const s = getState(name);
  if (s.attempts > 0) {
    console.info(`[${name}] realtime SUBSCRIBED (após ${s.attempts} tentativa${s.attempts > 1 ? "s" : ""})`);
  } else {
    console.info(`[${name}] realtime SUBSCRIBED`);
  }
  s.attempts = 0;
  s.lastWarnAt = 0;
}

// em scheduleReconnect, depois de calcular delay e incrementar attempts:
const now = Date.now();
if (now - state.lastWarnAt >= WARN_THROTTLE_MS) {
  console.info(`[${name}] realtime: reconectando em ${delay}ms (tentativa ${state.attempts}/${MAX_ATTEMPTS})`);
  state.lastWarnAt = now;
}
```

### Validação

- Conexão inicial bem-sucedida → 1 log info `SUBSCRIBED`.
- Erro → warn `CHANNEL_ERROR` + info `reconectando em Xms` (compartilham throttle).
- Sucesso após reconexão → info `SUBSCRIBED (após N tentativas)`.
- Offline prolongado → primeiro ciclo loga warn+info; próximos 60s ficam silenciosos; após 60s, logam novamente.
- Testes em `src/test/regressions/realtime-reconnect.test.ts` continuam passando (não asseram sobre `console.info`).

### Fora de escopo

- Sem nível de log configurável (info sempre ativo).
- Sem instrumentação para telemetria externa (Sentry/etc).
- Sem testes novos do logging.

