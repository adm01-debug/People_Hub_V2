
User wants Etapa 13: run security linter + RLS audit. This is research+plan, no implementation yet. Read-only mode is fine for the audit itself, but the linter and security scan tools require approval — present plan.

Quick mental audit from schema already shown:

**Likely findings:**
1. `feedbacks` — public-by-default `is_public=true` + SELECT policy allows `is_public OR ...`. Intentional per memory (public-by-design). Document.
2. `survey_responses` anon writes (`user_id IS NULL`) — intentional for anonymous surveys.
3. `notifications` INSERT allows `user_id = auth.uid()` (self-notify) — bypasses notify_user RPC validation. Memory says "always use notify_user RPC". Frontend uses it, but DB still allows direct insert from any authenticated user **to themselves**. Low-risk but worth tightening (revoke direct INSERT, force RPC).
4. `user_roles` — only admins can manage. ✅ But SELECT exposes peer roles via `is_manager_of`. Acceptable.
5. `profiles` — `is_profile_related` is broad (anyone in same feedback/1:1/eval chain). Acceptable for HR tool.
6. `competencies` SELECT `true` — public reference data. ✅
7. `evaluation_cycles` SELECT `true` — public. ✅
8. `trainings` SELECT `true` — public catalog. ✅
9. `climate_surveys` SELECT — `active`/`closed` visible to all + admin. Drafts hidden. ✅
10. `survey_questions` SELECT — gated by survey status. ✅ But anon respondents can read questions of active surveys; OK.
11. Missing UPDATE on `feedbacks` — by design (immutable). ✅
12. `key_result_updates` no UPDATE/DELETE — append-only audit. ✅
13. `notifications` no DELETE — by design. ✅

**Auth-level checks (linter likely flags):**
- Leaked password protection (HIBP) — usually off by default. Will flag.
- OTP expiry — may flag if >1h.
- Postgres version — may flag patch available.

**Plan:**

# Etapa 13 — Auditoria de Segurança & RLS

## 1. Rodar ferramentas automáticas
- `supabase--linter` — checks técnicas do Postgres (RLS off, search_path, OTP, HIBP, versão).
- `security--run_security_scan` — varredura Lovable (RLS missing, exposições, configs).
- `security--get_scan_results` — coleta resultados.

## 2. Auditoria manual de RLS (todas as 22 tabelas)
Tabela por tabela: enabled? policies por comando (SELECT/INSERT/UPDATE/DELETE)? gaps? excesso?

Foco em pontos sensíveis já identificados pela leitura do schema:

| Área | Hipótese a confirmar |
|---|---|
| `notifications` INSERT | Permite self-insert direto (bypass do `notify_user` RPC). Tightening: revogar INSERT direto e forçar RPC. |
| `feedbacks` `is_public=true` default + SELECT pública | Por design (memória `rls-decisions`). Documentar, não alterar. |
| `survey_responses` anon | Por design. Confirmar que `user_id IS NULL` só passa quando survey é anônima (já está no WITH CHECK). |
| `profiles` `is_profile_related` | Verificar se a função não vaza profiles fora da rede esperada. |
| `user_roles` SELECT via `is_manager_of` | Gestor vê roles dos liderados — aceitável. Confirmar. |
| `key_result_updates`, `notifications`, `feedbacks` | Sem UPDATE/DELETE — append-only OK. |
| Auth (HIBP, OTP, Postgres version) | Provável flag do linter — propor correção. |

## 3. Entregável (relatório)
- Tabela consolidada: 22 tabelas × {RLS on?, SELECT, INSERT, UPDATE, DELETE, observação}.
- Achados classificados: 🔴 crítico / 🟡 atenção / 🟢 ok-by-design.
- Lista priorizada de correções com migrations propostas (não aplicadas ainda).
- Atualização de `mem://security/rls-decisions` com novos trade-offs.

## 4. Correções esperadas (a aplicar em loops seguintes, um por vez)
Após sua aprovação do diagnóstico:
1. **Tightening de `notifications`**: revogar INSERT direto de authenticated; deixar apenas via `notify_user` RPC (security definer já valida tudo).
2. **HIBP / OTP / versão Postgres**: ajustar via `configure_auth` ou orientar.
3. Quaisquer outros achados do linter/scan.

## Modo necessário
Default mode (linter + scan + memory write). Aprovação ativa esses 3 tools.
