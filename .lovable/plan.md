
Tarefa: mitigar exposição de email via `profiles` criando view pública sem email e apertando RLS de SELECT.

## Estado atual
- `profiles` SELECT atual permite qualquer perfil "relacionado" via `is_profile_related()` — inclui pares de feedback, 1:1, avaliação, KR updates. Isso expõe `email` para colegas que só interagiram via feedback público.
- Várias telas leem `profiles` direto (Dashboard, Feedback, 1:1, OneOnOne, GlobalSearch, etc.) selecionando `id, full_name, job_title, department, avatar_url` — **não precisam de email**.
- Locais que legitimamente precisam de email: `Configuracoes` (próprio perfil), telas admin de gestão de usuários (se houver).

## Plano

### 1. Migration SQL
- Criar view `public.public_profiles` com `security_invoker=on`, expondo apenas: `id, full_name, job_title, department, avatar_url, manager_id, created_at, updated_at` (sem `email`).
- `GRANT SELECT ON public.public_profiles TO authenticated`.
- Apertar SELECT em `profiles`:
  - DROP policy `Users can view related profiles` (ampla demais via `is_profile_related`).
  - Manter `Admins can view all profiles`.
  - Nova policy `Users can view own profile`: `USING (id = auth.uid())`.
  - Nova policy `Managers can view direct reports`: `USING (is_manager_of(auth.uid(), id))` — só gestor direto, não cadeia transitiva nem pares de feedback.
- `Users can update own profile (no manager change)` permanece.

### 2. Atualizar consumidores no frontend
Trocar `from("profiles").select(...)` para `from("public_profiles").select(...)` em todos os hooks/componentes que **não precisam de email**:
- `useGlobalSearchIndex.ts` (profiles + joins em feedbacks)
- `useDashboard.ts`, `useFeedbacks.ts`, `useOneOnOnesList.ts`, `useOneOnOneMutations.ts`, `useObjectivesList.ts`, `useEvaluationsList.ts`, `useEvaluationDetail.ts`, `usePDIList.ts`, `useTrainings.ts`, `useNotifications.ts` (se aplicável)
- Forms que listam destinatários: `FeedbackForm`, `OneOnOneForm`, `EvaluationForm`, `PDIPlanForm`
- `AppHeader`/`NotificationsBell`/`AppSidebar` se exibem nome/avatar de outros

Manter `profiles` direto em:
- `useAuth.tsx` → carrega próprio perfil (`eq("id", userId)`) — RLS self permite, email vem.
- `Configuracoes.tsx` → próprio perfil, precisa de email.
- Qualquer fluxo admin que liste usuários completos (se existir; verificar).

### 3. Tipos
`src/integrations/supabase/types.ts` regenera automaticamente após migration — `public_profiles` aparece como view tipada.

### 4. Validação pós-deploy
- Linter Supabase: confirmar zero novo warning.
- Smoke /feedback, /metas, /1on1, /dashboard: nomes e avatares de colegas continuam aparecendo (via view).
- Smoke /configuracoes: próprio email continua visível e editável.
- Tentativa direta `select email from profiles where id != auth.uid()` deve retornar zero linhas para não-admin/não-gestor.

### 5. Atualizar memória de segurança
Append em `mem://security/rls-decisions`: registro do hardening de `profiles` + view `public_profiles`.

## Modo
Default mode (1 migration + ~10 edits em hooks/components + atualização de memória).
