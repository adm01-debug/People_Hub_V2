
PDI já está em grande parte conectado: tabelas `pdi_plans` + `pdi_actions` com RLS, trigger `recalc_pdi_progress`, hook `usePDI` com CRUD + realtime, componentes `PDIPlanForm`, `PDIActionForm`, `PDIPlanCard` e página `PDI.tsx` com tabs Meus/Liderados/Analytics.

Falta:
1. Bug de canal Realtime duplicado (mesmo padrão dos hooks anteriores: `supabase.channel("pdi-rt")` colide quando hook é usado em 2 lugares).
2. Visualização de **timeline** das ações (ainda não existe — só lista checkbox).
3. Seed de PDI para a conta de teste (sem isso a página fica vazia para QA).

# Plano — Etapa 6: PDI

## 1. Fix de Realtime (`src/hooks/usePDI.ts`)
Trocar nome de canal fixo por único:
```ts
supabase.channel(`pdi-rt-${Math.random().toString(36).slice(2)}`)
```

## 2. Componente `PDITimeline` (novo)
`src/components/pdi/PDITimeline.tsx` — vertical timeline das ações de um plano:
- Linha vertical com bullets coloridos (verde = concluída, cinza = pendente, vermelho = atrasada se `due_date < hoje && !completed`)
- Cada item: título, descrição, due_date, completed_at
- Ordenado por `due_date` (ações sem data ao final)
- Usado dentro do `PDIPlanCard`, alternável com a lista atual via toggle "Lista / Timeline"

## 3. Atualizar `PDIPlanCard`
- Adicionar toggle de visualização (`Tabs` ou 2 botões ícone) entre **Lista** e **Timeline**
- Quando Timeline ativa, renderiza `<PDITimeline actions={plan.actions} />` no lugar da lista

## 4. Seed para conta de teste
Insert direto via tool (não migration): 1 plano "Crescer como Tech Lead" + 4 ações com datas variadas (2 concluídas, 1 pendente futura, 1 atrasada) usando `employee_id = teste.qa@empresa.com`.

## 5. Export
Adicionar `PDITimeline` no `src/components/pdi/index.ts`.

## Validação
Após implementar:
- `/pdi` mostra plano seedado com progresso ~50% (2/4 ações)
- Toggle Lista ↔ Timeline funciona
- Marcar uma ação pendente como concluída → progresso recalcula via trigger
- Realtime atualiza UI sem reload

## Arquivos
- editar: `src/hooks/usePDI.ts`, `src/components/pdi/PDIPlanCard.tsx`, `src/components/pdi/index.ts`
- criar: `src/components/pdi/PDITimeline.tsx`
- seed: insert tool com plano + 4 ações

## Próximas etapas
7 1:1 → 8 Clima → 9 Treinamentos → 10 Dashboard real → 11 Notificações → 12 Polish → 13 Segurança final.
