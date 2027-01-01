# Roteiro de Engajamento — estado real por etapa (E183)

> Este documento passa a ser a referência do roteiro de Engajamento (Pilares, Pulso, Construtor de
> pesquisas, Comparação de grupos, Planos de ação, Canal de opiniões, Camada de IA e Linguagem visual).
> O `.lovable/plan.md` permanece no repositório só como histórico do plano original e **não foi editado à mão**.
> Decisão **D26**, opção (A) — a recomendação — aplicada por padrão em 2027-01-01 por ausência de resposta do
> dono, conforme o texto da própria decisão ("Registrar o estado real no repositório, sem tocar no plano do
> Lovable"). Itens da matriz: RM-036, CN-007, EA-096, RM-034, CN-008, CN-009.

Base conferida: `origin/main` em `7055331e` (2027-01-01). Provas por código lido no repositório (migration,
componente, hook) e por PR mergeada na main (número + commit squash).

## Situação em uma linha

| Etapa | Status | Resumo | Itens em aberto |
|---|---|---|---|
| A — Fundação: Pilares e Fatores | feito | Tabelas, RPC de score, aba Pilares e heatmap de fatores | — |
| B — Pesquisa contínua (pulso) | feito | Geração manual e automática (cron diário), tendência e filtro por fator | Verificação de envio de convite pelo cron (NÃO VERIFICADO) |
| C — Construtor de pesquisas avançado | parcial | Tipos ricos de pergunta entregues; falta o construtor visual | **C-01** — precisa de decisão de escopo |
| D — Comparação de grupos e benchmark interno | parcial | RPC com k-anonimato ≥ 3 e aba com CSV; 4 de 5 dimensões | **D-01** — dimensão "tempo de casa" sem fonte de dados |
| E — Planos de ação | feito | Tabelas, aba, criação a partir de fator crítico, progresso | — |
| F — Canal de opiniões | feito | Envio anônimo, thread do RH, conversão em plano de ação, correção de papel no RLS | — |
| G — Camada de IA | parcial | Edge `engagement-insights`, risco e score de liderança entregues; falta o cartão de resumo mensal | **G-01** — cartão de resumo mensal (E083, D23) |
| H — Linguagem visual | parcial | Benchmark nos pilares, delta vs período anterior, heatmap, escala tipográfica; falta paleta/People Analytics | **H-01** — bloqueada pela D25 (E156) |

> **Verificação em produção:** a E159 (conferir as telas em produção) está pendente e o Vercel está pausado.
> Tudo abaixo está **entregue no código**; o comportamento em produção é **NÃO VERIFICADO**.

## Etapa A — Fundação: taxonomia de Pilares e Fatores

**Status: feito.**

- Migrations: `20260727095949_86ba53f5-f393-41ed-9752-61e5aed633d4.sql` (`engagement_pillars`,
  `engagement_factors`, `get_engagement_scores`) e `20260727100226_4c7bbf95-9f7c-4677-83c5-09daf3037908.sql`.
- Interface: `src/components/clima/PillarsTab.tsx` (score por pilar) e
  `src/components/clima/FactorsHeatmap.tsx` (mapa de calor de fatores).
- PRs: #180 (squash `f7aedd60`, cobre score por pilar e aba Pilares — E148), #188 (squash `0aa53819`, alinha a descrição do risco à fórmula real — E154).

## Etapa B — Pesquisa contínua (pulso)

**Status: feito** (geração manual e automática).

- Migration `20260727130747_65422719-0fbc-406d-9027-3b5819e88279.sql`: colunas `parent_survey_id`,
  `sample_percent`, `auto_recur`, `occurrence_number`, `last_generated_at` em `climate_surveys` (o modelo
  entregue é este — **não** existem as tabelas `pulse_programs`/`pulse_dispatches` previstas no plano original) e
  funções `generate_pulse_occurrence` / `generate_due_pulse_occurrences`.
- Migration `20261229184500_3f7a91c2-5e14-4b8d-9a06-2c7d4e8f1b53.sql`: `get_pulse_trend` e agendamento
  `cron.schedule('generate-pulse-occurrences-daily', '15 6 * * *', …)` (linhas ~101-108).
- Interface: `src/components/clima/PulseSurveysTab.tsx` e `src/hooks/usePulseTrend.ts` (tendência filtrável
  por fator).
- PRs: #41 (squash `f9109ea1`), #165 (squash `b75bc6b2`, E149/RM-008).
- **NÃO VERIFICADO:** se a ocorrência gerada pelo cron dispara notificação aos colaboradores; a conferência é
  de produção (E159).

## Etapa C — Construtor de pesquisas avançado

**Status: parcial.**

Entregue:
- Extensão do enum `question_type` (`nps`, `single_choice`, `matrix`, `ranking`, `slider`, `date`, `boolean`) —
  migration `20260728130000_7a1c4f2e-9d63-4b18-8e05-2c9a7f6b1d34.sql`, PR #50 (squash `afc391af`).
- Editor de pergunta com os tipos ricos — `src/components/clima/QuestionEditor.tsx` (tipos simples e ricos,
  sem lógica condicional nem arrastar e soltar), PR #49 (squash `2d36db80`).

**O que falta (pendência C-01, precisa de decisão de escopo do dono):**
- `src/components/clima/builder/` (SurveyBuilder) — a pasta não existe no repositório.
- Arrastar e soltar seções e perguntas.
- Pré-visualização ao vivo.
- Lógica condicional simples (`show_if` em JSONB) — não existe em nenhum componente de Clima.
- Biblioteca de perguntas por fator.

A PR #49 se chama "conclui o construtor de enquetes da etapa C", mas o que está na main é só o editor de lista
com tipos ricos; o construtor visual da etapa não foi entregue. Destravar exige o dono decidir se o construtor
visual (dnd + preview + show_if + biblioteca) entra no escopo; sem essa decisão a etapa fica registrada como
parcial.

## Etapa D — Comparação de grupos e benchmark interno

**Status: parcial.**

Entregue:
- RPC `get_survey_group_comparison` — migration `20260728140000_c1f7a05b-3e94-4d2a-b7c8-5a9d2e4f6b71.sql`,
  PR #52 (squash `17b36802`). k-anonimato: grupo com menos de `_min_n` respondentes distintos é suprimido
  (média NULL + `out_suppressed = true`); piso fixo em 3 mesmo que o cliente peça menos (`GREATEST(…, 3)`).
  Dimensões aceitas: `department`, `job_title`, `location`, `manager`.
- Interface `src/components/clima/GroupComparisonTab.tsx` com destaque de desvio contra a média e export CSV
  via `src/lib/csv.ts` — PR #53 (squash `5e479bbe`).

**O que falta (pendência D-01):** a dimensão **tempo de casa** não é exposta — o cabeçalho da própria migration
(linhas 19-21) registra que não existe data de admissão em nenhuma tabela do schema; usar `profiles.created_at`
mediria o cadastro no sistema, não o tempo de empresa. Das 5 dimensões do plano (departamento, cargo,
localidade, tempo de casa, gestor), 4 estão entregues. Resolver exige uma fonte real de data de admissão.

## Etapa E — Planos de ação

**Status: feito.**

- Migration `20260728150000_8d3a6f21-5b7e-4c91-a0f4-7e2d9c1b8a35.sql` (`action_plans`,
  `action_plan_tasks`) — PR #56 (squash `c835c6df`).
- Interface: `src/components/clima/ActionPlansTab.tsx`, `ActionPlanFormDialog.tsx`, `PlanCard.tsx`,
  `planLabels.ts` e `src/hooks/useActionPlans.ts` (responsável, prazo, status, progresso derivado e
  deep-link dos fatores críticos).

## Etapa F — Canal de opiniões

**Status: feito.**

- Migration `20260728160000_5e9c1d74-3a82-4f6b-9c15-8d2e7a04b3cf.sql` (`opinion_channel_messages`) —
  commit `744b463e`, PR #57 (squash `d6bf86dc`).
- Correção de papel no RLS: `20270107120000_opinion_channel_fix_role.sql` (E017/RM-021, opção A da D22),
  PR #97 (squash `a2be15cf`). Permite ao colaborador ver e enviar mensagem anônima — PR #95 (squash `a7e9f20e`).
- Interface: `OpinionChannelTab.tsx`, `OpinionComposeForm.tsx`, `OpinionMessageCard.tsx` e
  `src/hooks/useOpinionChannel.ts` (thread de resposta do RH sem revelar autoria, moderação e conversão em plano
  de ação).

## Etapa G — Camada de IA

**Status: parcial.**

Entregue:
- Base: `ai_insights`, risco e liderança — migration `20260728170000_9b1e4c72-6d38-4a51-b7f0-3c5a8e1d9f42.sql`,
  PR #58 (squash `0258ab1f`), índice único `NULLS NOT DISTINCT` PR #64 (squash `09ee252e`), deduplicação
  `20261230153000_a7c4e19b-2f58-4d31-9a06-8b3d5e7c2f14.sql`.
- Edge function `supabase/functions/engagement-insights/index.ts` — PRs #59 (squash `28f725c1`) e #62
  (squash `2577e5bd`); aceita `monthly_summary`, `risk_alert` e `leadership_score`.
- Interface: `EngagementRiskTab.tsx`, `LeadershipScoreTab.tsx` e `src/hooks/useEngagementInsights.ts`
  (score de risco determinístico com os 4 sinais reais — D24/E154 — e score de liderança por gestor).
  PR #60 (squash `57f521e9`).

**O que falta (pendência G-01):** o cartão do **resumo mensal** ("Resumo do mês") não existe em
`src/components/clima` nem em `src/pages`; `monthly_summary` só aparece no tipo `InsightKind` do hook. É a
etapa **E083** (decisão D23, opção A — gerar só no clique), ainda não iniciada.

## Etapa H — Linguagem visual

**Status: parcial.** Falta o refino visual de People Analytics.

Entregue em Clima:
- Faixa de benchmark nos pilares (`src/components/clima/PillarsTab.tsx` — Forte/Saudável/Atenção).
- Delta contra o período anterior (`src/components/clima/ClimaMetricCard.tsx`).
- Mapa de calor de fatores (`src/components/clima/FactorsHeatmap.tsx`, commit `733eb281`).
- Escala tipográfica semântica — PR #71 (squash `9d7e9d35`); nenhuma fonte abaixo de 12px — PR #73
  (squash `9f9a4442`).

**O que falta (pendência H-01):** paleta/tipografia e o refino do People Analytics. Está **bloqueado pela
D25** (recomendação: manter a paleta atual e só levar ao People Analytics o padrão já entregue em Clima; etapa
E156). Sem resposta do dono, a etapa de People Analytics continua bloqueada.

## Orientação de tamanho dos componentes (≤ 150 linhas)

O plano original dizia "Componentes ≤ 150 linhas, extraindo sub-componentes". Fica registrado que isso é
**orientação**, não regra de bloqueio: extrair apenas quando o arquivo for tocado por outro motivo, sem
refatoração avulsa de Clima.

Conferido em 2027-01-01: dos 24 arquivos `.tsx` de `src/components/clima`, 13 passam de 150 linhas —
`LeadershipScoreTab.tsx` (155), `SurveyResponseDialog.tsx` (179), `EngagementRiskTab.tsx` (184),
`OpinionChannelTab.tsx` (201), `ActionPlanFormDialog.tsx` (203), `GroupComparisonTab.tsx` (205),
`SurveyCard.tsx` (205), `PulseSurveysTab.tsx` (232), `QuestionInput.tsx` (239), `PillarsTab.tsx` (257),
`QuestionEditor.tsx` (268), `CommentsTab.tsx` (276) e `SurveyForm.tsx` (397).

## Decisões que destravam o que falta

| Pendência | Etapa | Depende de |
|---|---|---|
| C-01 — construtor visual de pesquisas | — | decisão de escopo do dono (não há decisão aberta em D) |
| D-01 — dimensão "tempo de casa" | — | fonte real de data de admissão no schema |
| G-01 — cartão "Resumo do mês" | E083 | D23 = A ("só no clique"), já decidida; E019/E020 |
| H-01 — paleta e People Analytics | E156 | D25 (bloqueada sem resposta) |

## Verificação em produção

A prova das etapas verificadas em produção é a **E159**, que está **pendente** porque o Vercel está pausado
por contenção de gastos. Enquanto isso, tudo neste documento é prova de código no repositório, não de tela
em produção.
