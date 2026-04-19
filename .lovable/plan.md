
QA E2E do módulo Clima — confirmar lista, criação realtime e fluxo de resposta. Padrão idêntico aos outros smoke tests da Etapa 10.

# Plano — QA E2E /clima

## Sequência (5 passos)

1. **Carregar /clima** — confirmar render: 4 metric cards (eNPS, Satisfação, Taxa Resposta, Respondentes), tabs (Visão Geral, Pesquisas, Dimensões, [Comentários se admin]), charts ENPSTrend + EngagementPie sem erro
2. **Criar pesquisa (admin)** — clicar "Nova Pesquisa" → preencher (nome, datas, anônima) → submeter → confirmar via realtime que aparece na tab "Pesquisas" com badge "Rascunho" sem reload
3. **Adicionar pergunta + ativar** — abrir editor de perguntas → adicionar 1 enps + 1 scale + 1 text → fechar → ativar pesquisa → confirmar badge muda para "Ativa" via realtime
4. **Responder pesquisa** — clicar "Responder" → selecionar valores → submeter → confirmar botão muda para "Respondida" (disabled, ✓) sem reload + stats atualizam via realtime (respondentes incrementa)
5. **Cleanup** — encerrar/deletar pesquisa de teste via SQL para não poluir base demo

## Validações cross-cutting
- Console: zero error, warns realtime aceitáveis
- Network: INSERT em `climate_surveys`, `survey_questions`, `survey_responses`; canal WebSocket `climate-rt-${userId}` ativo
- Realtime: `hasAnswered(survey.id)` flip sem reload (validação chave)
- ErrorBoundary: zero fallback

## Critérios
5/5 verdes, realtime confirmado ao vivo, zero regressão.

## Modo
Default mode (browser E2E + 1 DELETE SQL no cleanup).
