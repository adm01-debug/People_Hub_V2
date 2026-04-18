
Etapa 8: Clima. Tabelas existentes: `climate_surveys`, `survey_questions`, `survey_responses`. RLS já correta (admin gerencia, todos veem ativas, responder anônimo ou identificado). Página `Clima.tsx` 100% mockada. Sem hook ainda.

Tipos de pergunta no enum `question_type` — preciso confirmar valores, mas razoável assumir `nps`, `scale` (1-5), `text`. Vou verificar no código gerado de types.

# Plano — Etapa 8: Clima

## 1. Hook `useClimate` (novo)
`src/hooks/useClimate.ts` — único, com realtime `climate-rt-${random}`:
- Busca: `surveys` (com contagem de questions e responses), `questions` por survey, `responses` (admin only)
- Detecta se usuário já respondeu (via `user_id` quando não-anônimo; para anônimo, marca via `localStorage[answered:<survey_id>]`)
- Mutations: `createSurvey` (admin), `addQuestion` (admin), `activateSurvey`, `closeSurvey`, `submitResponses(surveyId, answers[])`
- Stats derivadas: eNPS real (% promotores 9-10 menos % detratores 0-6 da pergunta tipo `nps` da survey ativa mais recente), satisfação média (média de `scale`), taxa de resposta (responses distintos / total elegível ≈ profiles count)
- Histórico eNPS: agrupar por mês das surveys fechadas → série temporal real

## 2. Componentes em `src/components/clima/` (novo)
- `SurveyForm.tsx` — Dialog admin: nome, descrição, datas, anônima sim/não → cria survey draft
- `QuestionEditor.tsx` — Lista editável de perguntas dentro da survey draft (tipo: NPS / Escala 1-5 / Texto), adicionar/remover/reordenar
- `SurveyResponseDialog.tsx` — Modal para colaborador responder a survey ativa: renderiza cada questão conforme tipo (slider NPS 0-10, radio 1-5, textarea), envia tudo num batch
- `SurveyCard.tsx` — Card de survey na lista (status badge, progresso de respostas, botão "Responder" / "Ver resultados")
- `index.ts`

## 3. Página `Clima.tsx` (reescrever)
- Remover todos arrays mockados
- Stats reais: eNPS (calculado), Satisfação Geral (média), Taxa de Resposta, Total respondentes
- Tabs: **Visão Geral** (gráfico eNPS real + distribuição de satisfação real), **Pesquisas** (lista real com filtro draft/ativa/fechada, admin pode criar/ativar/fechar), **Dimensões** (média por categoria/tag de pergunta — usar `category` se houver, senão por survey)
- Botão "Nova Pesquisa" só visível para admin (`has_role`)
- Empty states adequados

## 4. Gráficos reais
- Atualizar `ENPSTrendChart.tsx` para receber `data` por prop em vez de mock
- `EngagementPieChart.tsx` idem (receber distribuição real das respostas NPS: promotores/neutros/detratores)

## 5. Seed para `teste.qa@empresa.com`
Insert tool:
- 1 survey "Clima Q1 2026" (active, anônima)
- 4 perguntas: 1 NPS ("Recomendaria a empresa?"), 2 escala ("Satisfação geral", "Liderança"), 1 texto ("Sugestões")
- ~6 respostas anônimas variadas (mix de promotores/neutros/detratores) para gerar eNPS visível
- 1 survey "Pulse Q4 2025" (closed) com 1 NPS + algumas respostas para criar histórico

## Arquivos
- criar: `src/hooks/useClimate.ts`, `src/components/clima/{SurveyForm,QuestionEditor,SurveyResponseDialog,SurveyCard,index}.tsx`
- editar: `src/pages/Clima.tsx`, `src/components/charts/ENPSTrendChart.tsx`, `src/components/charts/EngagementPieChart.tsx`
- seed: insert tool com 2 surveys + perguntas + respostas

## Validação
- `/clima` mostra 1 survey ativa + 1 fechada seedadas
- eNPS calculado a partir das respostas reais aparece nos cards e no gráfico
- Colaborador clica "Responder" → modal com 4 perguntas → envio cria respostas e atualiza gráficos via realtime
- Admin (após promover role) cria nova survey → aparece como draft → ativa → fica visível para todos
- Tentar responder duas vezes a mesma survey: bloqueado por flag local + checagem de `user_id`

## Próximas etapas
9 Treinamentos → 10 Dashboard real → 11 Notificações → 12 Polish → 13 Segurança final.
