
User wants Stage 13: final security pass. Let me check current linter state and review the critical RLS policies.

Reviewing what's already in place from context:
- `survey_responses`: admins can SELECT all + users see their own non-anon. Anonymous responses (user_id=null) are only visible to admins. Metrics computed via SECURITY DEFINER RPC `get_climate_metrics` — non-admins never read raw rows. ✓ anonymity preserved.
- `notifications`: SELECT scoped to `user_id = auth.uid()`, INSERT requires self/admin/manager (no `WITH CHECK true` — already tight), UPDATE scoped to self. ✓
- `profiles`: SELECT `true` for authenticated. Acceptable for an internal HR app (org chart, mentions, feedback recipients) but worth flagging.

Need to run the linter to see remaining warnings before declaring "zerado".

# Plano — Etapa 13: segurança final

## Escopo
1. Rodar `supabase--linter` e listar todos os findings.
2. Revisar manualmente as 3 áreas mais sensíveis:
   - `survey_responses` (anonimato vs métricas agregadas)
   - `notifications` (escrita via RPC, leitura própria)
   - `profiles` (SELECT true — justificar ou restringir)
3. Corrigir cada warning crítico/erro via migration. Ignorar/justificar os que forem aceitáveis por design.
4. Re-rodar linter até zerar críticos.
5. Verificações de auth (HIBP, OTP expiry) — habilitar via `configure_auth` se aparecerem como warning.

## Diagnóstico (read-only, faço agora)
- `supabase--linter` para snapshot atual.
- `supabase--read_query` rápidos para confirmar:
  - Nenhuma policy permissiva tipo `USING (true)` em tabela sensível além de `profiles`/`competencies`/`evaluation_cycles`/`trainings` (catálogos públicos por design).
  - RPCs SECURITY DEFINER têm `SET search_path = public` (já confirmado nas funções listadas).
  - Não existe path para um colaborador ler `survey_responses.numeric_value` cru de outra pessoa.

## Correções planejadas (a implementar em modo default)
Dependendo do output do linter, esperado:

### A. Auth hardening (provável warning do linter)
- Habilitar **Leaked Password Protection (HIBP)** via `configure_auth`.
- Reduzir **OTP expiry** para ≤ 600s se estiver alto.

### B. Profiles — reduzir superfície (opcional, decisão)
Hoje `Authenticated can view profiles: USING (true)` expõe email de todo mundo a qualquer autenticado. Para HR app interno é aceitável, mas posso:
- **Opção mantida (recomendada)**: documentar como aceito por design (autocomplete de destinatário, org chart, autoria de feedback). Já registrado em `mem://security/rls-decisions`.
- **Opção restritiva**: criar coluna `email` filtrada via view, mantendo SELECT em `profiles` apenas para colunas não-PII. Custo alto, quebra muitos hooks. **Não recomendo agora.**

### C. survey_responses — confirmar anonimato
Adicionar comentário SQL nas policies (`COMMENT ON POLICY`) explicando o modelo, e validar via teste:
- Policy `Admins view responses`: ok (admin vê tudo, inclusive anônimo, mas não consegue cruzar com user_id pois é NULL).
- Policy `Users view own non-anon responses`: ok (`user_id = auth.uid()` nunca casa com NULL).
- **Risco residual**: admin ler `text_value` de pesquisa anônima e inferir autor por contexto. Mitigar é fora do escopo técnico (processo).

### D. notifications — sanity check
Policies já tight. Confirmar que não há trigger/função que faça INSERT bypassando `notify_user`. Já validado no codebase (`createNotification` é o único caller; rule no memory).

### E. Findings inesperados
Para cada finding adicional do linter (ex.: function search_path mutável, extension in public, SECURITY DEFINER view), criar migration ou aplicar `security--manage_security_finding` para `mark_as_fixed`/`ignore` com justificativa.

## Entregável
- Lista antes/depois do linter.
- Tabela de policies revisadas com veredito (mantida / endurecida / justificada).
- Migration aplicada (se necessária).
- `mem://security/rls-decisions` atualizado com a decisão final desta etapa.

## Próximas etapas
- Etapa 10: smoke test E2E cross-módulo final.
- Etapa 11: re-validar Notificações E2E (estava bloqueado pela falta do jspdf, agora resolvido).
