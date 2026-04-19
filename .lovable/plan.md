
User quer Etapa 13: linter + revisão final de RLS em 3 tabelas + zerar warnings críticos. Precisa default mode (linter, security scan, migrations).

Já sei do histórico:
- `notifications`: INSERT direto ainda permitido (deveria ser só via `notify_user` RPC)
- HIBP / OTP / Postgres version: warnings de auth conhecidos
- `survey_responses`: RLS sólida (admin-only SELECT global + own non-anon SELECT) — revisar se admin SELECT vaza identidade fora da RPC agregada
- `profiles`: 4 policies, `is_profile_related` cobre relacionamentos — revisar se há sobre-exposição

# Plano — Etapa 13: Segurança final

## 1. Diagnóstico (default mode)
- `supabase--linter` → lista de warnings programáticos
- `security--run_security_scan` + `security--get_scan_results` → achados do scanner

## 2. Revisão manual das 3 tabelas-alvo

### `notifications`
- **Achado conhecido**: policy "Insert notifications" permite INSERT direto de qualquer authenticated cuja condição passe. Como toda notificação legítima já passa por `notify_user` (SECURITY DEFINER que valida tudo), o INSERT direto é redundante e amplia superfície de ataque.
- **Fix**: DROP policy de INSERT. RPC `notify_user` continua funcionando (security definer ignora RLS no INSERT que ela mesma faz).

### `survey_responses`
- **Atual**: admins têm SELECT global (vê `user_id` real). Comentários agregados anônimos já vão via RPC `get_survey_text_responses` (sem user_id).
- **Risco**: admin pode rodar `select * from survey_responses` no client e ver `user_id` em pesquisas não-anônimas. Isso é esperado para pesquisas não-anônimas (admin precisa cruzar dados), mas em pesquisas **anônimas** o `user_id` é `NULL` — sem risco.
- **Decisão**: manter. Documentar em `mem://security/rls-decisions`. Sem mudança necessária.

### `profiles`
- **Atual**: 4 policies. `is_profile_related` é abrangente mas justificado (feedback, 1:1, evals, KRs, surveys, objetivos públicos).
- **Risco menor**: `is_profile_related` retorna `true` para qualquer admin de pesquisa (`cs.created_by = _target`) — mas isso só cobre criadores de surveys, que já são admins por design. Sem vazamento real.
- **Decisão**: manter. Sem mudança.

## 3. Warnings de auth (configuráveis)
- HIBP password check: aplicar via `cloud--configure_auth` (`password_hibp_enabled: true`)
- OTP expiry: ajustar para ≤1h se warning aparecer
- Postgres version: orientar usuário (não automatizável)

## 4. Migration única
```sql
-- Restringir INSERT de notifications ao caminho RPC
DROP POLICY IF EXISTS "Insert notifications" ON public.notifications;
-- Sem nova INSERT policy → INSERT direto bloqueado para todos.
-- notify_user (SECURITY DEFINER) continua funcionando normalmente.
```

## 5. Verificação pós-fix
- Re-rodar `supabase--linter` → confirmar zero warnings críticos novos
- Re-rodar `security--run_security_scan` → marcar findings como resolvidos via `security--manage_security_finding`
- Atualizar `mem://security/rls-decisions` com decisões finais

## 6. Entregáveis
- Tabela: warning → status (fixed/ignored/documented)
- Confirmação de zero erros no linter
- Memória atualizada com rationale das 3 tabelas

## Modo necessário
Default mode (linter + scan + 1 migration + configure_auth + memory write).
