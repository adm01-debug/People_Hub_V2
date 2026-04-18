
User wants browser E2E testing of Clima module. Read-only mode — must plan it.

# Plano — Teste E2E do módulo Clima

## Sequência

1. `navigate_to_sandbox` → `/clima` (1280x800). Se cair em login, paro.
2. **Estado inicial (pesquisa demo "Pulse Q1 2026")**:
   - Extract dos 4 KPIs: eNPS, Satisfação Geral, Taxa de Resposta, Respondentes.
   - Screenshot da aba Visão Geral (gráfico eNPS Trend + Pie de distribuição).
   - Validar que pie mostra promotores/neutros/detratores não-zero (8 respondentes seed).
3. **Aba Pesquisas**: confirmar card "Pulse Q1 2026" como ativa; verificar filtros funcionam (Ativas/Encerradas/Rascunhos).
4. **Criar nova pesquisa** (botão "Nova Pesquisa" — exige role admin):
   - Se botão ausente → registrar que o usuário logado não é admin e parar nesse passo, validando o resto do fluxo só com a demo.
   - Se admin: nome "Teste E2E Clima", descrição curta, datas padrão, anônima ON → criar.
   - Confirmar card aparece como "draft" via realtime sem reload.
5. **Adicionar perguntas** ao rascunho (QuestionEditor): 1 eNPS + 1 escala + 1 texto. Confirmar contador `question_count` atualiza no card.
6. **Ativar** a pesquisa → status muda para Ativa via realtime.
7. **Responder em aba anônima**:
   - `navigate_to_url` para a mesma preview URL em janela limpa não funciona (browser tool não tem multi-tab nativo). Alternativa: usar a própria sessão admin para responder — mas RLS exige `user_id = auth.uid()` para não-anônimas e `NULL` para anônimas; como criamos anônima, qualquer usuário autenticado pode responder.
   - Abrir SurveyResponseDialog pelo card → preencher respostas → submit.
   - Validar toast "Respostas enviadas" e que o card sai de "responder" (localStorage flag).
8. **Validar realtime sem reload**:
   - Voltar à aba Visão Geral → confirmar que KPIs (Respondentes, Taxa de Resposta) e gráficos refletem +1 respondente.
   - Verificar `supabase.getChannels()` no console: deve haver apenas 1 canal `climate-rt-*`.
9. **Console logs**: filtrar erros/warnings relevantes.
10. **Resumo final**: o que passou, o que falhou, screenshots-chave.

## Premissas
- Usuário logado já tem dados seed (Pulse Q1 2026 ativa, 8 respondentes).
- Sem ações destrutivas (não vou apagar pesquisa demo nem a criada).
- Se `useClimate` ainda misturar read+write num único hook, posso ver multiple channels — vou apenas reportar, não refatorar nesse turno.

## Próximas etapas
- Etapa 13: linter Cloud + RLS audit.
