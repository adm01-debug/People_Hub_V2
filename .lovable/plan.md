
User wants another security audit pass. Last execution already left things clean per summaries. The new realtime policy uses broad `LIKE '%-rt-' || auth.uid()` patterns — security scanner may flag this as potentially permissive. Worth re-auditing.

Plan: read-only verification, then fix only what's new.

# Plano — Etapa 13 (3ª passagem): re-auditoria de segurança

## Objetivo
Rodar linter + scanner novamente e validar manualmente as RLS sensíveis após a última migration que ampliou a policy de `realtime.messages`.

## Passos (read-only nesta fase)

1. **`supabase--linter`** — snapshot de findings.
2. **`security--run_security_scan`** + **`security--get_scan_results`** — visão lógica.
3. **Auditoria manual via `supabase--read_query`** das tabelas sensíveis:
   - `notifications`, `survey_responses`, `profiles`, `user_roles`, `evaluations`, `feedbacks`, `key_result_updates`, `realtime.messages`.
   - Verificar que `realtime.messages` policy `%-rt-<uid>` não permite topic vazio ou injeção (ex.: `extra-rt-<uid>` de outro feature ainda OK porque payload é filtrado por RLS da tabela).
4. **Funções SECURITY DEFINER** — confirmar `search_path = public` em todas (já visto no contexto, ok).
5. **Auth config** — confirmar HIBP habilitado.

## Pontos de atenção específicos
- Policy `realtime.messages` agora aceita qualquer topic terminando em `-rt-<uid>` ou começando com `user-%-<uid>`. Confirmar que isso **não** vaza dados: o canal só entrega payloads que a RLS da tabela permite ler. Documentar essa decisão se ainda não estiver em `mem://security/rls-decisions`.
- Policy de `profiles` "Users can view related profiles" tem subquery em `profiles` própria — checar se não causa recursão (já testado, mas reconfirmar com EXPLAIN simples se o linter apontar).

## Correções (modo default, só se aparecer algo novo)
- Findings `error`: migration corretiva.
- Findings `warn` aceitáveis: `security--manage_security_finding` `ignore` com justificativa.
- Findings já resolvidos: `mark_as_fixed`.

## Entregável
- Tabela linter antes/depois (esperado: 0 issues).
- Scanner antes/depois.
- Veredito por tabela sensível (manter / endurecer / justificar).
- Atualização de `mem://security/rls-decisions` se houver decisão nova (especialmente sobre o padrão amplo de realtime topics).

## Próximas etapas
- Continuar teste E2E do PDI (já preparado, faltava login do usuário).
- Etapa 11: Notificações E2E.
- Etapa 10: smoke test cross-módulo.
