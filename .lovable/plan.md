
User wants audit of hook patterns. Read-only task — perfect for plan mode but this is essentially a research/audit deliverable. The plan should BE the audit summary plus any fix proposals.

Let me check each hook quickly. From context already shown:
- `useFeedbacks.ts` — has list+mutations split? Context shows shared cache pattern with one channel `feedbacks-rt-${userId}`. Need to verify split.
- `useTrainings.ts` — `useTrainingsList` + `useTrainingMutations`. Single shared cache via module-level `cache`. ✅ One channel.
- `useObjectivesList.ts` — list only, single channel `objectives-rt-${user.id}`. Mutations in `useObjectiveMutations.ts` (separate file). ✅
- `useOneOnOnesList.ts` — list only, single channel `oneonone-list-rt-${user.id}`. Mutations in `useOneOnOneMutations.ts`. ✅
- `useClimate.ts` — single hook combining list + mutations. Channel `climate-rt-${user.id}`. ⚠️ Not split into list/mutations — mixed.

Need to verify:
1. `useFeedbacks.ts` actual structure (split or mixed?)
2. Whether any page imports both list and mutations causing duplicate subscriptions
3. Channel name compliance with new realtime regex `^[a-z][a-z0-9-]{0,40}-rt-<uid>$`

Channel name compliance check (post Etapa 13 passe 3):
- `feedbacks-rt-<uid>` ✅ (just fixed)
- `trainings-rt-<uid>` ✅
- `objectives-rt-<uid>` ✅ (just fixed)
- `oneonone-list-rt-<uid>` ✅ (matches regex)
- `climate-rt-<uid>` ✅
- `pdi-list-rt-<uid>` ✅
- `dashboard-rt-<uid>` ✅
- `evaluations-list-rt-<uid>` ✅

I need to read a few files to confirm before the plan is solid.
