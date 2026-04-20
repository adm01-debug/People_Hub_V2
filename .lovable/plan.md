
Audit log para ações admin sensíveis. Triggers AFTER no banco capturam tudo automaticamente — não dá pra burlar via cliente.

## Esquema

**Tabela `public.security_audit_log`** (append-only):
- `id uuid pk`
- `actor_id uuid` (auth.uid() no momento da ação; null se sistema)
- `actor_email text` (snapshot via `get_my_email()` ou lookup)
- `action text` — `role_granted`, `role_revoked`, `feedback_deleted`, `profile_updated_by_other`
- `target_table text`, `target_id uuid`
- `target_user_id uuid` (quando aplicável: dono do recurso afetado)
- `old_data jsonb`, `new_data jsonb` (diff completo da row)
- `created_at timestamptz default now()`

**RLS**:
- SELECT: só admin (`has_role(auth.uid(),'admin')`).
- INSERT: `WITH CHECK false` — só triggers SECURITY DEFINER escrevem.
- UPDATE/DELETE: bloqueado (sem policy) → append-only garantido.

## Triggers (SECURITY DEFINER, search_path=public)

1. **`audit_user_roles`** — AFTER INSERT/DELETE em `user_roles` → grava `role_granted` / `role_revoked` com `target_user_id = NEW/OLD.user_id`, `new_data`/`old_data` com `{role}`.
2. **`audit_feedback_delete`** — AFTER DELETE em `feedbacks` → grava `feedback_deleted` com snapshot completo. `target_user_id = OLD.to_id`.
3. **`audit_profile_update_by_other`** — AFTER UPDATE em `profiles` quando `auth.uid() <> OLD.id` (ou seja, admin editando outro) → grava `profile_updated_by_other` com diff (`old_data`/`new_data` só dos campos alterados via `to_jsonb` filtrado).

Função utilitária `log_security_event(...)` que faz o INSERT — chamada por todos os triggers.

## UI (mínima, só pra admin)

- Nova aba **"Auditoria"** em `src/pages/Configuracoes.tsx` (visível só se `hasRole('admin')`).
- Tabela paginada (últimos 100, ordem desc): timestamp, actor (email), action (badge colorido), target, ver detalhes (dialog com JSON formatado de old/new).
- Hook `useSecurityAuditLog` (react-query, fetch direto da tabela — RLS já garante acesso só pra admin).

## Validação

- Admin altera role de alguém → log aparece com `role_granted`/`role_revoked`.
- Admin exclui feedback → log com snapshot.
- Admin edita perfil alheio → log com diff; auto-edição **não** loga (filtrada por `auth.uid() <> OLD.id`).
- Colaborador comum tentando `SELECT` na tabela → bloqueado por RLS.
- Tentativa de `INSERT`/`UPDATE`/`DELETE` direto → bloqueado.

## Notas técnicas

- Triggers AFTER (não BEFORE) — se a ação reverter, o log também reverte (mesma transação). Aceitável: queremos consistência, não log de tentativas falhas (essas seriam outro mecanismo).
- Nada de PII além do já existente no schema. `actor_email` é snapshot pra sobreviver à exclusão futura do perfil.
