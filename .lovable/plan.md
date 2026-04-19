
The user wants browser-based end-to-end testing of the Dashboard. This is an explicit testing request — appropriate to use browser tools. But I'm in plan mode (read-only), so I need to present a plan.

# Plano — Smoke test E2E do Dashboard

## Escopo
Testar a página `/` autenticado, validando:
1. **KPIs renderizam com dados reais** (não placeholders/zerados):
   - Progresso médio de Objetivos
   - Feedbacks no mês (com delta vs mês anterior)
   - 1:1s próximas / concluídas
   - Treinamentos em andamento / concluídos
   - eNPS (Pulse Q1 2026)
   - Score médio de avaliações (~4.2 esperado)
   - Avaliações pendentes
2. **Gráfico de competências (radar)** populado com pelo menos 3 eixos.
3. **Listas de Atividades recentes** e **Próximos compromissos** com itens.
4. **Realtime**: enviar um feedback em outra aba e confirmar que o KPI "Feedbacks no mês" incrementa sem reload.

## Passos

### Parte 1 — Validação visual
1. `navigate_to_sandbox` para `/`. Se cair em `/auth`, parar e pedir login ao usuário.
2. `screenshot` para captura inicial.
3. `extract` os KPIs visíveis com schema `{ objectivesProgress, feedbacksMonth, oneOnOnes, trainings, enps, evalScore, evalPending }` e comparar com baseline esperado:
   - eNPS != null (Pulse Q1 2026 ativa)
   - evalScore ≈ 4.2
4. `observe` no card de gráfico de competências; screenshot focado se necessário.
5. `extract` itens das listas Atividades + Próximos.

### Parte 2 — Cross-check no banco
6. `supabase--read_query` para validar:
   - `SELECT AVG(progress) FROM objectives WHERE owner_id = <uid logado>;`
   - `SELECT COUNT(*) FROM feedbacks WHERE to_id = <uid> AND created_at >= date_trunc('month', now());`
   - `SELECT * FROM get_climate_metrics((SELECT id FROM climate_surveys WHERE name ILIKE 'Pulse Q1 2026'));`
   - `SELECT AVG(overall_score) FROM evaluations WHERE evaluee_id = <uid> AND status='submitted';`
   Comparar com o que o UI mostrou.

### Parte 3 — Realtime
7. Anotar valor atual de "Feedbacks no mês".
8. Em nova navegação (`navigate_to_sandbox` `/feedback`), abrir o formulário de novo feedback, preencher destinatário = usuário logado (auto-feedback) ou outro perfil disponível com `to_id = <uid logado>`, enviar.
   - Alternativa mais limpa: `supabase--read_query` não suporta INSERT. Para realmente testar realtime, preciso usar a UI: enviar via formulário com `to_id` apontando para o usuário logado. Mas o form provavelmente bloqueia auto-feedback. Vou verificar e, se bloquear, usar outro perfil destinatário e logar com esse usuário — fora de escopo. **Alternativa viável**: enviar feedback com `to_id` = usuário logado via insert direto não é possível em read-only.
   - Decisão: enviar feedback **do** usuário logado **para** outro colega visível, e validar que o KPI "feedbacks enviados" (se existir) atualiza, OU pedir ao usuário que faça o envio reverso de outra conta, OU simplesmente abrir DOIS perfis em abas diferentes via screenshot+observe e verificar a subscription do canal `dashboard-rt-*`.
   - **Plano realista**: navegar para `/feedback`, criar feedback do usuário logado para si mesmo (se permitido) ou outro destinatário; voltar ao `/` e confirmar que o card "Feedbacks no mês" reflete (se foi enviado para terceiros, KPI de recebidos não muda — registrar limitação).
9. `screenshot` final do Dashboard pós-envio.

### Parte 4 — Console & rede
10. `browser--read_console_logs` (pesquisar `error`, `warning`).
11. `browser--list_network_requests` filtrando `realtime`/`get_climate_metrics` para confirmar chamadas únicas (sem duplicação de canal).

## Entregável
Relatório resumido com:
- Tabela de KPIs UI vs DB (match/mismatch).
- Status do gráfico radar.
- Status do realtime (incrementou? quantos ms? canal único?).
- Console limpo? Erros listados.
- Bugs encontrados (se houver) com proposta de fix.

## Pré-requisito
Usuário precisa estar logado no preview. Se a navegação cair em `/auth`, vou parar e avisar.

## Próximas etapas
- Se passar: marcar Etapa 10 (smoke E2E) parcialmente concluída e seguir para outros módulos.
- Se falhar: criar tickets de bug e abrir plano de correção.
