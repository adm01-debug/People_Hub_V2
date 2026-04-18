
User wants browser E2E testing of the Feedback flow. Read-only mode — must plan for default-mode browser execution.

# Plano — Teste E2E do módulo Feedback

## 1. Estado inicial
- `navigate_to_sandbox` para `/feedback`
- Se aparecer login, parar e pedir ao usuário para autenticar no preview
- Screenshot: confirmar StatCards (Mês/Enviados/Recebidos/Elogios%), formulário "Enviar Feedback" e tabs (Feed/Recebidos/Enviados/Analytics)
- Capturar números iniciais dos 4 StatCards

## 2. Aba Analytics — baseline
- Clicar em "Analytics" → screenshot dos gráficos `FeedbackCharts` (barras por tipo + linha semanal)
- Anotar contagens visíveis para comparar depois

## 3. Enviar 3 feedbacks (voltar ao Feed)
Para cada um, no `FeedbackForm`:
1. Selecionar destinatário (qualquer perfil exceto o usuário logado — provavelmente "Ana Silva (demo)" ou "Carlos Mendes (demo)")
2. Clicar no botão do tipo
3. Preencher mensagem (≥10 caracteres) e clicar Enviar

| # | Tipo | Mensagem |
|---|------|----------|
| 1 | praise | "Excelente condução do projeto, parabéns pela entrega!" |
| 2 | constructive | "Sugiro alinharmos prazos antes da próxima sprint." |
| 3 | suggestion | "Que tal criarmos uma retro mensal do squad?" |

Após cada envio: confirmar toast de sucesso e que o card aparece no Feed.

## 4. Validar realtime nos StatCards
- "Feedbacks no Mês" deve subir +3
- "Enviados por Você" deve subir +3
- "Elogios no Mês %" deve recalcular incluindo o novo praise
- Sem reload da página

## 5. Validar aba Analytics em tempo real
- Clicar em "Analytics" sem refresh
- Gráfico "Feedbacks por tipo": Elogio +1, Construtivo +1, Sugestão +1
- Gráfico "Evolução semanal": semana atual com `enviados` +3
- Screenshot final

## 6. Reportar
- Antes/depois dos KPIs e gráficos
- Quaisquer bugs (ex.: StatCards não atualizando — `useFeedbacks("all")` precisa de subscription realtime)
- Confirmar que channel realtime de `feedbacks` está ativo

## Riscos prováveis
- `useFeedbacks` pode usar instâncias separadas por filtro ("all", "received", "sent") → mesmo bug latente do `usePDI`. Se KPIs não atualizarem, reportar para refatoração list/mutations.
- Se nenhum profile estiver disponível além do logado, seed demo já cria Ana e Carlos via `seed_first_user_data`.
