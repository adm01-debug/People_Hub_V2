
Let me check the linter and recent findings to scope precisely.

Known issues from context:
1. **`notifications` INSERT policy has `WITH CHECK true`** — any authenticated user can spam notifications to ANY other user. High severity.
2. **`survey_responses` INSERT policy** is actually well-designed (validates anonymity correctly). The "WITH CHECK true" concern is misplaced — leave a note but it's fine.
3. **`profiles` SELECT policy is `true`** — every authenticated user can read every email/department/manager. Medium-high (PII exposure).
4. **`competencies`, `evaluation_cycles` SELECT = `true`** — low risk (reference data), acceptable.
5. **`user_roles` SELECT = `true`** — anyone can see anyone's roles. Low-medium; common pattern but worth tightening.
6. **Auth hardening**: enable Password HIBP check; OTP expiry; verify email confirmation required.
7. **Linter**: run, fix every warning (typically: function search_path, leaked password protection, OTP expiry).
8. **Edge functions**: project has none (no `supabase/functions/` listed) — nothing to validate there.

# Plano — Etapa 13: Segurança final

## 1. Migration: tighten RLS

**`notifications` INSERT** — restringir a quem pode criar notificação para outro usuário:
```sql
DROP POLICY "Authenticated can insert notifications" ON notifications;
CREATE POLICY "Insert notifications" ON notifications
FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()                              -- self
  OR has_role(auth.uid(), 'admin')                  -- admins
  OR is_manager_of(auth.uid(), user_id)             -- gestor → seu liderado
);
```
Impacto no app: hoje `createNotification` é chamado em mutations (feedback recebido, KR atualizado, 1:1 agendado, treinamento concluído, etc.). Em todos esses casos, quem dispara é o ator legítimo (autor do feedback → `to_id`, manager → report, etc.). Vou auditar cada call site no momento da execução (default mode) e, se algum precisar de relação cross-user fora dessas regras, mover para uma SECURITY DEFINER function (`notify_user(_uid, ...)`) com validação contextual.

**`profiles` SELECT** — manter visibilidade total mas via view limitada, OU restringir a campos não-sensíveis. Decisão pragmática: manter `true` para SELECT mas remover `email` da projeção padrão no client (já é o caso na maioria dos lugares). Documentar que e-mail é considerado interno corporativo. **Ação real**: nenhuma mudança de RLS aqui — registrar como aceito conscientemente, pois o app é interno e precisa do diretório de pessoas. Adicionar nota ao `mem://`.

**`user_roles` SELECT** — restringir a próprio + admin + manager:
```sql
DROP POLICY "Authenticated can view roles" ON user_roles;
CREATE POLICY "View roles" ON user_roles
FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  OR has_role(auth.uid(), 'admin')
  OR is_manager_of(auth.uid(), user_id)
);
```
Verificar `useAuth.loadProfileAndRoles` — só consulta `user_id = userId` próprio, OK.

**`survey_responses`** — política atual está correta (valida `is_anonymous` ↔ `user_id IS NULL/= auth.uid()`). Sem alteração.

## 2. Auth hardening
- Chamar `cloud--configure_auth` com `password_hibp_enabled: true`.
- Verificar `auto_confirm` desabilitado (signup exige verificação de e-mail).
- OTP expiry ≤ 1 hora se ainda em default longo.

## 3. Linter
- Rodar `supabase--linter`. Para cada finding:
  - `function_search_path_mutable` → já corrigido (todas as functions têm `SET search_path TO 'public'`).
  - `leaked_password_protection` → resolvido pelo passo 2.
  - `auth_otp_long_expiry` → ajustar via configure_auth.
  - Qualquer outro → corrigir individualmente.
- Repetir até zero warnings.

## 4. Validação de inputs (client-side complement)
- `createNotification` no `useNotifications.ts`: adicionar zod schema (`type` enum, `title` ≤200, `message` ≤2000, `link` URL ou path).
- Revisar schemas zod de Auth, FeedbackForm, ObjectiveForm, etc. — confirmar `.trim().max()` em todos os textos livres. Onde faltar, adicionar.

## 5. Audit final de RLS (manual)
Tabela-a-tabela, confirmar:
- Toda tabela tem RLS habilitado ✅ (já verificado no schema dump).
- Toda tabela tem ao menos uma policy SELECT explícita ✅.
- INSERT/UPDATE/DELETE têm `WITH CHECK` que valida ownership ✅ (após fix de notifications).
- Nenhuma policy usa `true` em INSERT/UPDATE/DELETE sem justificativa.

## 6. Documentar decisões
- Memory `mem://security/rls-decisions`: registrar que `profiles` e `competencies` SELECT são públicos por design (diretório interno, dados de referência).

## Arquivos
- **Migration nova**: tighten notifications + user_roles RLS.
- **Editar**: `src/hooks/useNotifications.ts` (zod), `src/hooks/useAuth.tsx` (sem mudança esperada — verificar).
- **Configure_auth tool**: HIBP + OTP.
- **Memory**: `mem://security/rls-decisions`.

## Validação
- Linter: 0 warnings.
- Smoke test: notificações continuam funcionando em todos os fluxos (feedback, KR, 1:1, training).
- `user_roles` consulta no `useAuth` continua retornando os roles do usuário logado.

## Próximas etapas
- Etapa 10: smoke test E2E cross-módulo final.
