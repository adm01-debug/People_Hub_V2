
User wants to verify a self-evaluation that was submitted appears in the "Recebidas" tab with score 5.0 and per-competency comments. This is a browser test request — explicit "confirme" / "Faça login".

Looking at the code in `src/pages/Avaliacao.tsx`:
```ts
const myReceived = useMemo(
  () => evaluations.filter((e) => e.evaluee_id === user?.id && e.status === "submitted"),
  [evaluations, user]
);
```

A self-evaluation has `evaluator_id === evaluee_id === user.id`. When submitted, it WILL appear in `myReceived` (and also in `mySubmitted`). So it should show in "Recebidas" tab.

# Plano — Teste E2E Autoavaliação em Recebidas

## Pré-checagem no banco
1. Confirmar via `supabase--read_query` que existe uma evaluation `type='self'`, `status='submitted'`, `overall_score=5.0` para `teste.qa@empresa.com` com ratings + comentários por competência.

## Fluxo no browser
2. `navigate_to_sandbox` em `/avaliacao`
3. Se cair em `/auth`, parar e pedir ao usuário para logar (não preencher login sem aprovação)
4. Capturar screenshot inicial — verificar contadores das tabs
5. Clicar na tab **Recebidas**
6. Confirmar que aparece o card da autoavaliação (avaliador = próprio usuário) com score **5.0**
7. Clicar em **Ver** → abre o `EvaluationForm` em modo leitura
8. Capturar screenshot mostrando os 5 ratings = 5 + comentários por competência + comentário geral
9. Reportar achados (ou bugs se encontrados)

## Validação esperada
- Card visível em "Recebidas" com score 5.0
- Detalhe mostra todas as 5 competências com nota 5 e seus comentários

## Observação técnica
A autoavaliação aparece tanto em "Recebidas" (evaluee = self) quanto seria contada em "Concluídas" (evaluator = self). É comportamento correto do código atual — não é bug.
