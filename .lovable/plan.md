
User wants browser E2E test of Analytics tab in /feedback. Will send feedbacks of different types using the test account and verify charts update via realtime.

# Plano — Teste E2E Analytics de Feedback

## Fluxo
1. Navegar para `/feedback` (login `teste.qa@empresa.com` / `QATester2024!` se necessário)
2. Abrir aba **Analytics** — capturar estado inicial (gráficos por tipo + evolução semanal)
3. Voltar para aba **Feed** → abrir formulário "Enviar Feedback"
4. Enviar 3 feedbacks para Ana (demo) com tipos distintos:
   - **Praise:** "Ótima entrega no design do dashboard"
   - **Constructive:** "Sugiro alinhar mais cedo com engenharia"
   - **Suggestion:** "Vamos experimentar Figma Variables no próximo sprint"
5. Voltar para aba **Analytics** sem reload — confirmar que:
   - Gráfico "Feedbacks por tipo" mostra +1 em cada barra (praise/constructive/suggestion)
   - Gráfico "Evolução semanal" tem +3 enviados na semana atual
   - Cards de stats no topo (Mês, Enviados, Elogios %) atualizaram

## Validação técnica
- Realtime do canal `feedbacks-realtime` em `useFeedbacks` deve disparar o reload automaticamente
- Sem F5 manual

## Reporte
- Screenshots: estado inicial Analytics, após envios
- Confirmação de que cada gráfico recebeu os novos dados em tempo real
- Bugs encontrados (se algum) → paro e aviso antes de corrigir
