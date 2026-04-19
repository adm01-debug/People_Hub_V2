
## Status: Refator já implementado ✓

Inspecionei `src/hooks/useClimate.ts` — o padrão solicitado **já está aplicado**:

- `useClimateList()` — consome `SharedCache` (refCount + listeners + canal único + inflight)
- `useClimateMutations()` — stateless, usa cache só para leitura
- `useClimate()` — composite que combina os dois (compat com `Clima.tsx`)
- `useClimateComments()` — separado, fetch sob demanda paginado
- Realtime: 1 canal `climate-rt-${userId}` com 3 subscriptions (surveys/questions/responses)
- Tratamento `CHANNEL_ERROR/TIMED_OUT/CLOSED` com `console.warn` (já alinhado com Etapa anterior)

## O que NÃO está feito ainda
Verificando `Clima.tsx` para confirmar se ele consome `useClimate()` (ok) ou se algum subcomponente (SurveyForm, QuestionEditor, SurveyResponseDialog, CommentsTab) ainda chama `useClimate()` redundantemente — o que dispararia múltiplos `refCount++` desnecessários (funciona, mas perde o ganho de tree-shaking de mutations).

## Plano proposto (micro-otimização opcional)

1. **Auditoria de consumidores** (read-only, ~2 min):
   - `grep -r "useClimate\(\)" src/` para mapear quem usa o composite vs hooks separados
   - Identificar componentes que só precisam de mutations (ex: SurveyForm só cria) e poderiam migrar para `useClimateMutations()` puro
   - Identificar componentes que só leem (ex: SurveyCard) e poderiam usar `useClimateList()` puro

2. **Migração cirúrgica** (se aplicável):
   - `SurveyForm` → `useClimateMutations` (não precisa do estado completo)
   - `QuestionEditor` → `useClimateMutations`
   - `SurveyResponseDialog` → `useClimateMutations` + props para survey/questions
   - `Clima.tsx` (página) mantém `useClimate()` composite

3. **Sem mudança de API pública** — `useClimate()` segue exportado para compat

## Modo
Default mode (auditoria + ~3-4 edições pequenas em componentes consumidores). Sem mudanças no hook em si — ele já está no padrão.

## Alternativa
Se você quer apenas **confirmar que está pronto** e seguir adiante (ex: corrigir o bug crítico do `/feedback` da Etapa 10), posso pular este refactor — não há ganho funcional, só organizacional.
