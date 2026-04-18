
Etapa 9: Treinamentos. Tabelas existentes: `trainings` (catálogo) + `training_enrollments` (matrícula com progress 0-100, status, certificate_url). RLS já correta. Página `Treinamentos.tsx` 100% mockada.

Enum `enrollment_status` provavelmente: `not_started`, `in_progress`, `completed`. Enum `training_type`: `course`, `workshop`, `trail` (assumir, confirmar via types).

# Plano — Etapa 9: Treinamentos

## 1. Hook `useTrainings` (novo)
`src/hooks/useTrainings.ts` — realtime único `trainings-rt-${random}`:
- Busca: `trainings` + `training_enrollments` do usuário (e de todos se admin)
- Mutations: `enroll(trainingId)`, `updateProgress(enrollmentId, progress)` (auto-complete em 100% → `status=completed`, `completed_at=now`, gera `certificate_url`), `unenroll`, `createTraining` (admin), `updateTraining`, `deleteTraining`
- Stats derivadas: total cursos, horas totais (soma duration_minutes), colaboradores únicos matriculados, certificados emitidos

## 2. Componentes em `src/components/trainings/` (novo)
- `TrainingForm.tsx` — Dialog admin (título, descrição, tipo, duração, cover emoji/url)
- `TrainingCard.tsx` — Card com título, tipo, duração, rating, botão contextual: **Matricular** / **Continuar** (com progress bar) / **Concluído** (badge + link certificado)
- `EnrollmentProgressDialog.tsx` — Modal para o aluno marcar progresso manual (slider 0-100) + concluir
- `CertificateDialog.tsx` — Modal exibindo certificado fake gerado (nome do colaborador + curso + data)
- `index.ts`

## 3. Página `Treinamentos.tsx` (reescrever)
- Stats reais nos 4 cards superiores
- Tabs: **Catálogo** (todos disponíveis), **Meus Cursos** (matriculados, agrupados por status), **Certificados** (concluídos)
- Botão "Novo Curso" só para admin
- Empty states adequados

## 4. Seed para `teste.qa@empresa.com`
- 4 trainings variados (curso, workshop, trail) com cover emojis
- 2 enrollments do usuário teste: 1 `in_progress` (60%), 1 `completed` (100% + certificate_url)

## Arquivos
- criar: `src/hooks/useTrainings.ts`, `src/components/trainings/{TrainingForm,TrainingCard,EnrollmentProgressDialog,CertificateDialog,index}.tsx`
- editar: `src/pages/Treinamentos.tsx`
- seed via insert tool

## Validação
- `/treinamentos` lista 4 cursos seedados
- "Meus Cursos" mostra 1 em andamento (60%) e 1 concluído
- Matricular em novo curso → aparece em "Meus Cursos" via realtime
- Atualizar progresso para 100% → vai para "Certificados" + dialog do certificado funciona
- Admin cria novo curso → aparece no catálogo

## Próximas etapas
10 Dashboard real → 11 Notificações → 12 Polish → 13 Segurança final.
