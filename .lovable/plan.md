
User wants e2e browser testing of the feedback flow. This is read-only mode — I can't run browser tools here. Need to plan the test sequence so it executes after approval.

# Plano — Teste E2E do módulo Feedback

## Objetivo
Validar realtime: enviar 3 feedbacks em `/feedback`, confirmar que KPIs (cards de topo) e aba Analytics atualizam sem reload, e checar reflexo no Dashboard.

## Sequência de teste no browser
1. `navigate_to_sandbox` → `/feedback` (viewport desktop 1280x800).
2. Capturar estado inicial: KPIs (Feedbacks no Mês, Enviados, Recebidos, Elogios %) via `extract`.
3. Enviar 3 feedbacks pelo formulário lateral, variando tipo:
   - #1 destinatário Ana Silva (demo) — tipo Elogio — mensagem curta.
   - #2 destinatário Carlos Mendes (demo) — tipo Construtivo — mensagem curta.
   - #3 destinatário Ana Silva (demo) — tipo Sugestão — mensagem curta.
   Após cada submit, aguardar toast e confirmar que o card aparece no feed sem reload.
4. Reler KPIs e validar incrementos: "Enviados por Você" +3, "Feedbacks no Mês" +3, "% Elogios" recalculado.
5. Trocar para aba **Analytics** → screenshot do gráfico "Feedbacks por tipo" e "Evolução semanal" para confirmar que refletem os novos envios.
6. `navigate_to_sandbox` → `/` (Dashboard) → screenshot e extract do widget de feedback (se existir) ou contadores gerais para confirmar consistência.
7. Resumo final: lista do que passou, o que falhou, evidências.

## Premissas
- Usuário já está logado na preview. Se cair na tela de login, paro e aviso.
- Não vou apagar feedbacks criados (são dados do próprio usuário, sem impacto destrutivo).

## Próximas etapas
- Etapa 13: segurança final (linter Cloud + RLS audit).
