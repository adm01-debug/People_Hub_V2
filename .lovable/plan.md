
Both `useObjectives` and `useOneOnOnes` mix reads (state + realtime channel) with writes (mutations). Any child component (form, card, dialog) that imports them just to call a mutation creates an extra realtime subscription and an extra fetch — same bug PDI had.

Solution: split each into `useXList` (state + single realtime channel) and `useXMutations` (stateless writes), mirroring the PDI pattern.

# Plano — Refatorar useObjectives e useOneOnOnes (list/mutations)

## Arquivos

### Objectives
- **novo** `src/hooks/useObjectivesList.ts` — leitura + realtime único (canal `objectives-rt-${user.id}-${scope}-${period}`); exporta `{ objectives, periods, loading, refetch }`. Mantém tipos `Objective`, `KeyResult`, `KRUpdate`, `ObjectiveScope`, `ObjectiveStatus`.
- **novo** `src/hooks/useObjectiveMutations.ts` — stateless; funções `createObjective`, `updateObjective`, `deleteObjective`, `createKeyResult`, `deleteKeyResult`, `updateKeyResultProgress`, `getKRUpdates`. Sem `useState`/`useEffect`/canal.
- **delete** `src/hooks/useObjectives.ts` — substituído pelos dois acima.
- **edit consumidores**:
  - `src/pages/Metas.tsx` → usa `useObjectivesList` + `useObjectiveMutations`
  - `src/components/objectives/ObjectiveForm.tsx`, `KeyResultForm.tsx`, `KRProgressDialog.tsx`, `ObjectiveCard.tsx` → usam apenas `useObjectiveMutations`

### One-on-Ones
- **novo** `src/hooks/useOneOnOnesList.ts` — leitura de `meetings` + `directReports`, `stats` derivado, realtime único (canal `oneonone-rt-${user.id}`); exporta `{ meetings, directReports, loading, stats, reload }`.
- **novo** `src/hooks/useOneOnOneMutations.ts` — stateless; `createMeeting`, `updateMeeting`, `completeMeeting`, `deleteMeeting`, `addTopic`, `toggleTopicDiscussed`, `deleteTopic`, `addAction`, `toggleActionCompleted`, `deleteAction`.
- **delete** `src/hooks/useOneOnOnes.ts`.
- **edit consumidores**:
  - `src/pages/OneOnOne.tsx` → `useOneOnOnesList` + `useOneOnOneMutations`
  - `src/components/oneonone/OneOnOneForm.tsx`, `OneOnOneCard.tsx`, `TopicsList.tsx`, `ActionsList.tsx`, `MeetingNotesEditor.tsx` → apenas `useOneOnOneMutations` se hoje importam o hook
  - `src/components/oneonone/index.ts` se necessário

## Detalhes técnicos
- Tipos exportados re-exportados de `*List.ts` para preservar imports atuais (`import type { Objective } from "@/hooks/useObjectives"` vira `from "@/hooks/useObjectivesList"`).
- Mutations não chamam `refetch` interno (realtime do hook de lista propaga); mantém toasts de sucesso/erro.
- Garantir que nenhum componente filho importe o hook de lista — só páginas/containers.

## Validação
- Console: ao abrir `/metas` e `/1-1`, somente um canal realtime por módulo no `supabase.getChannels()`.
- Criar/editar objetivo, KR, 1:1, tópico, ação → UI atualiza via realtime (sem refetch manual).
- Sem erros de tipo nos consumidores; build limpo.

## Próximas etapas
- Etapa 13: segurança final (linter + RLS audit).
