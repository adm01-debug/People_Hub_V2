
A Etapa 7 (1:1s) **já foi implementada** em mensagens anteriores. Confirmei pela presença de:
- `src/hooks/useOneOnOnes.ts` — CRUD completo, realtime nas 3 tabelas (`one_on_ones`, `one_on_one_topics`, `one_on_one_actions`), notificação ao agendar, stats calculados
- `src/components/oneonone/`: `OneOnOneCard`, `OneOnOneForm`, `TopicsList`, `ActionsList`, `MeetingNotesEditor` (com auto-save debounced)
- Tabelas + RLS já criadas no banco

Conforme o plano-mestre, as etapas pendentes são:
- ✅ 7 (1:1s), 8 (Clima), 9 (Treinamentos), 10 (Dashboard), 11 (Notificações) — **todas concluídas**
- ⚠️ Bug aberto: realtime do `usePDI` não atualiza UI após mutação (descoberto no último teste E2E)
- ⏳ 12 (Polish) e 13 (Segurança final)

A próxima ação coerente é **corrigir o bug de realtime do `usePDI`** antes do polish, aplicando o mesmo padrão list/detail que usamos no `useEvaluations`. Esse bug provavelmente também existe em `useObjectives` e `useOneOnOnes` (cards filhos chamam o hook só para pegar mutações → instâncias paralelas).

# Plano — Refatorar usePDI no padrão list/detail (corrige bug de realtime)

## Diagnóstico
`usePDI()` é chamado tanto em `Pages/PDI.tsx` quanto dentro de `PDIPlanCard` (para `toggleAction`, `addAction`, etc). Cada chamada cria:
- state local isolado (`plans`)
- canal realtime independente com nome aleatório

Quando o card filho dispara `toggleAction`, ele atualiza só o state dele. O canal da página *deveria* receber o evento, mas re-subscriptions por `Math.random()` no nome causam perda de eventos.

## 1. Criar `usePDIList` (lê + realtime)
`src/hooks/usePDIList.ts`:
- Lista `plans` com joins de `actions`
- KPIs/stats agregados
- 1 subscription realtime estável (nome fixo + cleanup correto)
- Expõe `refetch`

## 2. Criar `usePDIMutations` (escreve, sem state)
`src/hooks/usePDIMutations.ts`:
- Funções puras: `createPlan`, `updatePlan`, `deletePlan`, `addAction`, `toggleAction`, `deleteAction`, `updateAction`
- Sem subscription, sem state local
- Cada função apenas chama Supabase + toast; o realtime do `usePDIList` propaga
- Pode ser chamado em qualquer componente filho sem custo

## 3. Atualizar consumidores
- `Pages/PDI.tsx`: usa `usePDIList` para dados + `usePDIMutations` para ações que dispara direto
- `PDIPlanCard`, `PDITimeline`, `PDIActionForm`: trocam `usePDI()` por `usePDIMutations()` (zero state, zero subscription)

## 4. Remover arquivo antigo
Deletar `src/hooks/usePDI.ts` após migração.

## Arquivos
- criar: `src/hooks/usePDIList.ts`, `src/hooks/usePDIMutations.ts`, `src/hooks/pdi.types.ts`
- editar: `src/pages/PDI.tsx`, `src/components/pdi/PDIPlanCard.tsx`, `src/components/pdi/PDITimeline.tsx`, `src/components/pdi/PDIActionForm.tsx`, `src/components/pdi/PDIPlanForm.tsx`
- deletar: `src/hooks/usePDI.ts`

## Validação
- Marcar uma ação atrasada como concluída → barra de progresso e KPIs atualizam **sem reload**
- Apenas 1 canal realtime ativo no DevTools (Network/WS)
- Criar/editar/deletar plano e ações continua funcionando

## Próximas etapas
- Replicar padrão em `useObjectives` e `useOneOnOnes` (mesmo sintoma latente)
- Etapa 12: Polish → Etapa 13: Segurança final
