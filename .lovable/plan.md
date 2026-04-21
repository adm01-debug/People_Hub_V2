

## Throttle de warns em `createRealtimeChannel`

Já implementado em iteração anterior (vide `src/lib/realtime.ts` no contexto atual). Confirmando o estado:

- `WARN_THROTTLE_MS = 60_000` ✅
- `lastWarnAt: number` no `ReconnectState` ✅
- Warn de `CHANNEL_ERROR`/`TIMED_OUT` respeita o throttle ✅
- `SUBSCRIBED` reseta `lastWarnAt = 0` para o próximo erro logar imediatamente ✅
- "max attempts reached" e `CLOSED` ficam fora do throttle ✅

### Nada a fazer

O comportamento solicitado já está em produção no arquivo. Se quiser, posso:

1. **Adicionar contador de warns suprimidos** — após o throttle expirar, logar `[name] N warns suprimidos no último minuto` para visibilidade do volume real.
2. **Expor o throttle como parâmetro opcional** em `createRealtimeChannel(name, subs, onStatus, { warnThrottleMs })` para hooks que precisem de janela diferente.
3. **Adicionar teste unitário** em `realtime-reconnect.test.ts` cobrindo: 1º erro loga, 2º erro em <60s não loga, 3º erro em >60s loga.

Me diga qual (se algum) avançar — ou se prefere encerrar aqui já que o throttle está ativo.

