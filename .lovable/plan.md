
Migração trivial: trocar `useClimate()` por `useClimateList()` + `useClimateMutations()` em `Clima.tsx` (único consumidor) e remover o wrapper composto.

## Plano

### 1. `src/pages/Clima.tsx`
Trocar import e chamada:
```ts
import { useClimateList, useClimateMutations, type Survey, type SurveyStatus } from "@/hooks/useClimate";

const { loading, isAdmin, surveys, questions, metricsBySurvey, stats, enpsHistory, hasAnswered } = useClimateList();
const { createSurvey, addQuestion, removeQuestion, setSurveyStatus, submitResponses } = useClimateMutations();
```
Resto do JSX inalterado — todas as props já vêm dos dois hooks.

### 2. `src/hooks/useClimate.ts`
Remover o wrapper `useClimate()` (3 linhas no final do arquivo). Manter `useClimateList`, `useClimateMutations`, `useClimateComments` e os tipos exportados.

### 3. Verificar nenhum outro consumidor
Já confirmado pela leitura: `Clima.tsx` é o único caller de `useClimate()`. `CommentsTab` usa `useClimateComments` (preservado).

### 4. Validação pós-edit
- TypeScript build limpo
- Smoke /clima: lista carrega, criar pesquisa, responder — comportamento idêntico (mesmo cache compartilhado por baixo)

## Modo
Default mode (2 edits cirúrgicos).
