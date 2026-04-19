
A Etapa 13 já foi executada na rodada anterior (migration `20260419103942` aplicada com `COMMENT ON POLICY` em `survey_responses`, `notifications` e `profiles`; HIBP habilitado; linter zerado). O usuário está pedindo para "avançar" novamente — provavelmente quer reconfirmação/auditoria fresca, não re-executar do zero.

Plano: rodar uma auditoria de segurança verificadora (read-only nesta etapa) e, se algo novo aparecer, corrigir em modo default.

# Plano — Etapa 13 (re-verificação): segurança final

## Objetivo
Confirmar que o estado de segurança continua limpo após as últimas mudanças (jspdf, ThemeProvider, novos polish edits) e produzir um relatório auditável.

## Passos (read-only nesta fase)

1. **Linter Supabase** — `supabase--linter` para snapshot atual de findings.
2. **Scanner Lovable** — `security--run_security_scan` + `security--get_scan_results` para a visão complementar (RLS lógicas, exposição de dados).
3. **Sanity check de RLS críticas** via `supabase--read_query`:
   - `survey_responses`: confirmar que policies `Admins view responses`, `Users view own non-anon responses`, `Insert own response` estão ativas com os COMMENTs aplicados.
   - `notifications`: confirmar policies tight (`user_id = auth.uid()` em SELECT/UPDATE; INSERT restrito).
   - `profiles`: confirmar SELECT `true` documentado.
   - Listar funções SECURITY DEFINER e checar `search_path = public` em todas.
4. **Auth config** — confirmar `password_hibp_enabled = true` (já habilitado).

## Correções (modo default, só se aparecer algo)
- Para cada finding novo crítico/error: migration de correção.
- Para findings warn aceitáveis por design: `security--manage_security_finding` com `ignore` + justificativa.
- Para findings já resolvidos mas ainda listados: `mark_as_fixed` com explicação.

## Entregável
- Tabela: linter (antes/depois), scanner (antes/depois), policies revisadas com veredito.
- Atualização de `mem://security/rls-decisions` se houver decisão nova.
- Confirmação "zero findings críticos" ou lista de pendências com plano.

## Próximas etapas sugeridas
- Etapa 11 (re-rodar Notificações E2E agora que jspdf foi resolvido).
- Etapa 10 (smoke test cross-módulo final).
