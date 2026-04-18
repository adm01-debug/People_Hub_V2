
User wants: login as test account, create a self-evaluation in the active cycle (Q1 2026 already exists), then test the full evaluation flow end-to-end via browser.

Constraints:
- RLS on `evaluations` INSERT requires `has_role(auth.uid(), 'admin')`. Test account is `colaborador`, so client-side insert won't work.
- Need to insert via DB tool (bypasses RLS) OR temporarily promote user to admin.

Best approach: insert evaluation row directly via insert tool (auto-eval: evaluator_id = evaluee_id = test user). Then browser-test the full flow.

# Plano

## 1. Preparar dados no banco (via insert tool)
- Identificar `id` do user `teste.qa@empresa.com` (já existe, conhecido das etapas anteriores)
- Confirmar ciclo ativo "Avaliação Q1 2026" (já existe, status `active`)
- Inserir 1 linha em `evaluations`:
  - `cycle_id` = ciclo ativo
  - `evaluator_id` = `evaluee_id` = user de teste
  - `type` = `self`
  - `status` = `pending`

## 2. Teste end-to-end via browser
1. Login com `teste.qa@empresa.com`
2. Navegar para `/avaliacao`
3. Confirmar que a autoavaliação aparece nas tabs (provavelmente "Auto" ou "Recebidas")
4. Abrir o formulário
5. Avaliar todas as competências (clicar em rating 4 ou 5 para cada)
6. Adicionar comentário em 1-2 competências
7. Preencher comentário geral
8. Clicar "Salvar rascunho" → confirmar toast + status muda para `in_progress`
9. Clicar "Enviar avaliação" → confirmar toast + redirecionamento
10. Voltar para a lista e confirmar que a avaliação aparece como `submitted` com `overall_score` calculado

## 3. Validação no banco (via read_query)
- `SELECT status, overall_score, submitted_at FROM evaluations WHERE evaluator_id = <user>`
- `SELECT count(*) FROM evaluation_ratings WHERE evaluation_id = <id>`
- Confirmar que ratings foram persistidos e overall_score = média

## 4. Relatório
- Print de cada etapa relevante (lista, formulário, envio)
- Confirmação dos dados gravados
- Se algo falhar, identificar causa (RLS, validação, UI)

## Observação
Não vou pedir sua senha. Vou solicitar que você esteja logado no preview, ou se preferir, faço signup de uma nova conta limpa. Como `teste.qa@empresa.com` já foi criada por mim antes, posso fazer login se você me confirmar a senha usada (`QA Tester2024!` foi a definida) — caso contrário, crio nova conta de teste.
