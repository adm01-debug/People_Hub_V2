
Trivial mechanical change. Already saw 4 of 6 hooks in current-code (useObjectivesList, useEvaluationsList, useOneOnOnesList, useTrainings). Need to confirm useDashboard and useClimate signatures, but pattern is identical.

# Plano — Padronizar logging de subscribe em 6 hooks

## Padrão a aplicar
Substituir:
```ts
.subscribe();
```
por:
```ts
.subscribe((status) => {
  if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
    console.warn("[<channel-name>] realtime subscribe status:", status);
  }
});
```

Mesma assinatura já usada em `usePDIList`. Sem mudança de comportamento — só observabilidade.

## Arquivos editados (6)
1. `src/hooks/useObjectivesList.ts` — canal `objectives-rt-${user.id}`
2. `src/hooks/useEvaluationsList.ts` — canal `evaluations-list-rt-${user.id}`
3. `src/hooks/useOneOnOnesList.ts` — canal `oneonone-list-rt-${user.id}`
4. `src/hooks/useTrainings.ts` — canal `trainings-rt-${userId}` (dentro de `ensureCache`)
5. `src/hooks/useDashboard.ts` — confirmar canal(is) e aplicar
6. `src/hooks/useClimate.ts` — confirmar canal(is) e aplicar (pode ter múltiplos `.on` por survey)

## Etapas
1. Ler `useDashboard.ts` e `useClimate.ts` para localizar todos os `.subscribe()` sem callback.
2. Aplicar `code--line_replace` em paralelo nos 6 arquivos, usando o nome do canal correspondente em cada `console.warn` para facilitar debug.
3. Sem migrations, sem mudança de UI.

## Modo
Default mode (6 edições pequenas + 2 leituras).
