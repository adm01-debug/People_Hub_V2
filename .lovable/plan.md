
User wants me to continue executing all remaining steps (3-13) without stopping. Etapa 1 (Auth) and Etapa 2 (Schema) are done. Now planning Etapa 3 (Feedback connected to DB) as the next concrete step, with brief outline of what comes after.

# Etapa 3 — Conectar módulo Feedback ao banco real

## O que vou fazer

**Hook `useFeedbacks`** (`src/hooks/useFeedbacks.ts`)
- Listar feedbacks via Supabase com join em `profiles` (from/to) e `feedback_reactions`
- Filtros: recebidos (`to_id = me`), enviados (`from_id = me`), feed público (`is_public = true`)
- Mutation `sendFeedback` com toast de sucesso/erro
- Mutation `toggleReaction` (insere/remove emoji)
- Realtime: subscription em `feedbacks` e `feedback_reactions` → refetch automático

**Componente `FeedbackForm`** (novo)
- Select de destinatário (lista de `profiles` filtrável por busca)
- Select de tipo (praise/constructive/suggestion/request) com ícones e cores
- Textarea com contador
- Switch "tornar público"
- Validação com zod + react-hook-form

**Página `Feedback.tsx`** atualizada
- Tabs: Feed público | Recebidos | Enviados
- Cards com avatar real, nome, badge de tipo, mensagem, reactions interativas, data relativa (date-fns/ptBR)
- Skeleton loading
- Empty state bonito (ilustração + CTA)
- Estatísticas no topo via aggregation queries (count enviados/recebidos, top tipo)

**Realtime no banco**
- `ALTER PUBLICATION supabase_realtime ADD TABLE feedbacks, feedback_reactions`
- `REPLICA IDENTITY FULL` em ambas

## Próximas etapas (executadas em sequência logo após)
4. Avaliações conectadas ao banco (cycles/evaluations/ratings + form salva real)  
5. Metas/OKRs CRUD completo  
6. PDI CRUD + ações  
7. 1:1 agendamento + pautas + ações  
8. Pesquisa de Clima (criação, resposta anônima, agregações)  
9. Treinamentos (catálogo + inscrições + progresso)  
10. Dashboard com dados reais e widgets por role  
11. Notificações com triggers + realtime no sino  
12. Polish (skeletons, empty states, dark mode toggle, mobile drawer)  
13. Segurança final (linter pass, revisão de RLS)

Sigo direto, etapa por etapa, sem parar.
