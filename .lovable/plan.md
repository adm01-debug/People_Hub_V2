
Etapa 7: 1:1s. Tabelas já existem (`one_on_ones`, `one_on_one_topics`, `one_on_one_actions`) com RLS correta. A página `OneOnOne.tsx` está 100% mockada. Falta tudo do lado do cliente.

# Plano — Etapa 7: 1:1s

## 1. Hook `useOneOnOnes` (novo)
`src/hooks/useOneOnOnes.ts` — CRUD + realtime único (`oneonone-rt-${random}`):
- `meetings` com join em profiles (manager + report) e contagem de topics/actions
- `createMeeting`, `updateMeeting`, `deleteMeeting`, `completeMeeting`
- `addTopic`, `toggleTopicDiscussed`, `deleteTopic`
- `addAction`, `toggleActionCompleted`, `deleteAction`
- Realtime nas 3 tabelas
- Stats derivadas: agendadas, realizadas no mês, atrasadas

## 2. Componentes novos em `src/components/oneonone/`
- `OneOnOneForm.tsx` — Dialog para agendar/editar (selecionar liderado da equipe via profiles where manager_id = me, data/hora, duração, notas iniciais)
- `OneOnOneCard.tsx` — Card de reunião (compacto na lista; expande para mostrar tópicos + ações com checkboxes)
- `TopicsList.tsx` — Lista de tópicos colaborativa (input para adicionar, checkbox "discutido", remover)
- `ActionsList.tsx` — Lista de action items (título, assignee, due_date, checkbox)
- `MeetingNotesEditor.tsx` — Textarea com auto-save (debounce 800ms) para notas
- `index.ts`

## 3. Página `OneOnOne.tsx` (reescrever)
- Remover todos os arrays mockados
- 3 tabs: **Próximas** (status=scheduled, futuras), **Histórico** (completed/passadas), **Minha Equipe** (liderados diretos com last meeting + botão agendar)
- Stats reais no topo (4 cards) calculadas no hook
- Empty states adequados
- Botão "Agendar 1:1" abre `OneOnOneForm`
- Card expansível mostra `TopicsList`, `ActionsList`, `MeetingNotesEditor`

## 4. Gráficos reais (`src/components/charts/`)
- `OneOnOneFrequencyChart.tsx` — barras das últimas 8 semanas com nº de reuniões realizadas
- Adicionar nova tab **Analytics** na página com esse gráfico + distribuição por liderado

## 5. Seed para conta de teste
Insert via tool (não migration):
- 1 reunião passada (completed) com Ana demo: 2 tópicos discutidos, 2 ações (1 concluída)
- 1 reunião futura (scheduled) com Carlos demo: 1 tópico, sem ações ainda
- Nota: `teste.qa@empresa.com` precisa ser manager_id de Ana e Carlos demo — atualizar profiles via insert tool

## Arquivos
- criar: `src/hooks/useOneOnOnes.ts`, `src/components/oneonone/*.tsx`, `src/components/charts/OneOnOneFrequencyChart.tsx`
- editar: `src/pages/OneOnOne.tsx`, `src/components/charts/index.ts`
- seed: insert tool (update profiles + insert reuniões/tópicos/ações)

## Validação
- `/1on1` mostra 1 próxima + 1 passada seedadas
- Agendar nova → aparece em Próximas (realtime)
- Adicionar tópico/ação → atualiza sem reload
- Marcar reunião como realizada → move para Histórico
- Gráfico de frequência reflete dados reais

## Próximas etapas
8 Clima → 9 Treinamentos → 10 Dashboard real → 11 Notificações → 12 Polish → 13 Segurança final.
