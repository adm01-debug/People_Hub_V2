
Let me explore the trainings module state to plan accurately.

Already in context: `useTrainings`, `TrainingCard`, `TrainingForm`, `EnrollmentProgressDialog`, `CertificateDialog`, `Treinamentos.tsx`. RLS audit done. Channel issue to verify.

Gap analysis vs scope:
- ✅ CRUD cursos: create/update/delete present (admin-only via RLS).
- ✅ Matrícula: `enroll`.
- ✅ Progresso: slider 0–100 step 5.
- ✅ Conclusão: marca `completed_at` + notification.
- ⚠️ Certificado PDF: hoje só dialog HTML com `window.print()`. Sem PDF real.
- ⚠️ Analytics de engajamento: só 4 KPIs no topo (cursos, horas, alunos, certificados). Sem gráficos por curso/categoria/conclusão ao longo do tempo.
- ⚠️ Trilhas (`trail`): tipo existe no enum mas não há agrupamento de módulos — provavelmente fora de escopo nesta etapa, vou tratar como "tipo de curso" (status quo).
- ⚠️ Edição de curso (admin): `updateTraining` exposto mas sem UI. `TrainingForm` só cria.
- ⚠️ Múltiplas subscriptions: `useTrainings` cria canal por mount sem ref-count (mesmo problema que Feedback antes).
- ⚠️ Avaliação/rating: campo `rating` existe mas não há UI para o aluno avaliar após concluir.
- ⚠️ Realtime channel: nome com `${user.id}` — se hook for chamado em vários componentes simultaneamente, colisão.

# Plano — Etapa 9: Finalização do Treinamentos

## 1. Certificado em PDF real
- Adicionar `jspdf` + `html2canvas` (ou só `jspdf` para layout vetorial).
- Botão "Baixar PDF" no `CertificateDialog` que gera A4 paisagem com: logo/título "Certificado", nome do aluno, título do curso, data, código de verificação (`enrollment.id` curto).
- Manter "Imprimir" como secundário.

## 2. UI de edição/duplicação de cursos (admin)
- Reaproveitar `TrainingForm` em modo edit: aceitar `training?: Training` opcional + callback `onSave` unificado.
- No `TrainingCard` (admin): adicionar botão "Editar" ao lado de excluir.

## 3. Avaliação do curso pelo aluno
- Após `status === completed`, mostrar mini star-rating (1–5) no card; salvar média em `trainings.rating` via função/cálculo client (média de avaliações armazenadas em coluna nova `training_reviews` — escopo grande).
- **Decisão**: manter simples nesta etapa — input direto no `EnrollmentProgressDialog` quando o usuário marca "Concluir", grava nota individual em nova tabela `training_reviews(user_id, training_id, rating, comment)` com RLS própria; trigger atualiza `trainings.rating` (média).

## 4. Analytics de engajamento
- Nova aba "Analytics" no `Tabs` do Treinamentos (visível para todos; admin vê dados globais, colaborador vê só os seus).
- Componentes (Recharts):
  - **Bar chart**: cursos mais populares (top 5 por matrículas).
  - **Pie chart**: distribuição por tipo (course/workshop/trail/reading).
  - **Line/Area**: conclusões por mês (últimos 6 meses).
  - **KPI extra**: taxa média de conclusão (completed / total enrollments).
- Toda lógica derivada de `trainings` + `allEnrollments` já carregados — sem queries novas.

## 5. Refatorar `useTrainings` no padrão list/mutations + cache compartilhado
- Mesmo padrão aplicado em `useFeedbacks`: `useTrainingsList()` com module-scope cache + ref-count, canal único `trainings-rt-${userId}`; `useTrainingMutations()` stateless.
- `Treinamentos.tsx` consome `useTrainingsList` uma vez no page-level.

## 6. Polish
- Skeletons consistentes em todas as abas (já há na Catálogo; replicar em Analytics).
- Empty states ilustrados em "Meus Cursos" e "Certificados".
- Microinteração hover-lift nos `TrainingCard`s (já presente no padrão).
- ARIA: `role="article"` + `aria-label` nos cards de KPI/treinamento; foco visível.

## 7. Migrations necessárias
- Nova tabela `training_reviews(id, user_id, training_id, rating int 1-5, comment text, created_at)` + RLS:
  - SELECT: `user_id = auth.uid()` OR admin OR manager.
  - INSERT: `user_id = auth.uid()` AND existe enrollment completed do mesmo training.
  - UPDATE/DELETE: own only.
  - UNIQUE (user_id, training_id).
- Trigger `recalc_training_rating()` AFTER INSERT/UPDATE/DELETE em `training_reviews` → atualiza `trainings.rating` com AVG.

## 8. Validação final
- Admin: cria curso → edita → exclui; vê analytics global.
- Colaborador: matricula → progride → conclui → avalia → baixa PDF.
- Realtime: `supabase.getChannels()` mostra 1 canal `trainings-rt-*` no `/treinamentos`.
- Console limpo, sem warnings de ref/key.

## Próximas etapas
- Etapa 10: revisão final cross-módulo + smoke test E2E completo.
- Etapa 13: linter Cloud + RLS audit (já parcialmente feito; rodar de novo após `training_reviews`).
