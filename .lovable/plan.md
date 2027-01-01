## Contexto

A TeamCulture é um hub de gestão de pessoas com quatro suítes: **Engajamento** (pesquisa contínua, 10 pilares / 27 fatores, canal de opiniões, planos de ação, benchmark), **Performance** (OKRs, KPIs, iniciativas, árvore de OKRs), **Gestão de Talentos** (360, PDI, feedback, 1:1, 9box) e **Pesquisas** (construtor visual, tipos de resposta, comparação de grupos, ciclo de vida), tudo coroado por uma camada de IA ("Axel AI": insights automáticos, alertas preditivos de desengajamento, score de liderança).

### Onde o RH360 já está (verificado no código)

- **Gestão de Talentos — cobertura alta.** Existem `evaluations`, `evaluation_cycles`, `cycle_competencies`, `pdi_plans`/`pdi_actions`, `feedbacks`, `one_on_ones`, `nine_box_placements`, `calibration_sessions`, `succession_plans`, `talent_pools`.
- **Performance — cobertura média.** `objectives`, `key_results`, `key_result_updates` e a RPC `get_okr_metrics` já existem; não há árvore de OKRs nem KPIs/iniciativas como entidades próprias.
- **Engajamento/Pesquisas — base existente, mas rasa.** `src/pages/Clima.tsx` (225 linhas) + `src/hooks/useClimate.ts` (585 linhas) + 11 componentes em `src/components/clima/`. Tabelas: `climate_surveys`, `survey_questions`, `survey_responses`, `survey_participants`. O enum `question_type` tem apenas `scale`, `enps`, `text`, `multiple_choice`. RPCs já existentes: `get_climate_metrics`, `get_climate_enps_history`, `get_climate_heatmap` (com k-anonimato), `get_survey_text_responses`, `get_survey_keyword_cloud`, `get_people_analytics`.
- **IA — parcial.** Existe `useSentimentAnalysis.ts`; não há camada de insights/alertas preditivos.

### Lacunas principais

1. Não há modelo de **pilares/fatores** — as perguntas são uma lista plana, sem taxonomia que permita score por dimensão comparável entre ciclos.
2. Não há **pesquisa contínua / pulso** (cadência recorrente, amostragem rotativa, série histórica por fator).
3. Não há **planos de ação** ligados a resultado de pesquisa.
4. Não há **canal de opiniões** (voz anônima contínua, fora de ciclo de pesquisa).
5. O construtor de pesquisa é um editor de lista simples, sem tipos de resposta ricos, lógica condicional, nem comparação de grupos.
6. Não há camada de IA de insights/alertas.

---

## Plano de execução (sequencial, uma etapa por vez)

### Etapa A — Fundação: taxonomia de Pilares e Fatores
Modelagem de `engagement_pillars` e `engagement_factors` (pilar → fatores → perguntas), com `survey_questions.factor_id` opcional para não quebrar pesquisas existentes. Seed com um conjunto de 10 pilares padrão de clima organizacional (autoria própria, não cópia da TeamCulture). RLS + GRANTs em ambas as tabelas, leitura para `authenticated`, escrita para admin/RH via `has_role`. RPC `get_engagement_scores(_survey_id)` retornando score por pilar e por fator com k-anonimato mínimo de 3 respostas, no mesmo padrão de `get_climate_heatmap`.

### Etapa B — Pesquisa contínua (pulso)
Tabelas `pulse_programs` (cadência, tamanho de amostra, fatores em rotação) e `pulse_dispatches` (janela enviada, participantes sorteados). Job de disparo via cron chamando função que gera a rodada e notifica via `notify_user`. Série histórica por fator exposta em `get_pulse_trend(_factor_id, _months)`. UI: aba "Pesquisa contínua" em Clima com gráfico de linha por fator (Recharts) e configuração de cadência.

### Etapa C — Construtor de pesquisas avançado
Extensão do enum `question_type` (`nps`, `single_choice`, `matrix`, `ranking`, `slider`, `date`, `boolean`) — via `ALTER TYPE ... ADD VALUE`, preservando os valores atuais. Novo `SurveyBuilder` em `src/components/clima/builder/`: arrastar e soltar seções e perguntas, pré-visualização ao vivo, lógica condicional simples (`show_if` em JSONB), obrigatoriedade, e biblioteca de perguntas por fator. Renderizador de resposta correspondente em `SurveyResponseDialog`.

### Etapa D — Comparação de grupos e benchmark interno
RPC `get_survey_group_comparison(_survey_id, _dimension)` agregando por departamento, cargo, localidade, tempo de casa e gestor — sempre com k-anonimato ≥ 3 e supressão de células pequenas. UI: tabela de comparação com destaque de desvio contra a média da empresa, mais exportação CSV pela `src/lib/csv.ts` existente.

### Etapa E — Planos de ação
`action_plans` e `action_plan_tasks` vinculados a `survey_id` / `factor_id` / `department_id`, com responsável, prazo, status e progresso derivado das tarefas. Integração com notificações e com o dashboard de Clima (fatores críticos → botão "criar plano de ação").

### Etapa F — Canal de opiniões
`opinion_channel_messages`: envio anônimo contínuo, categorização, thread de resposta do RH sem revelar autoria (identidade guardada por policy que só o próprio autor lê). RLS estrita — nenhuma policy que exponha `user_id` a admin. Moderação e conversão de mensagem em plano de ação.

### Etapa G — Camada de IA (estilo "Axel AI")
Edge function `engagement-insights` usando o Lovable AI Gateway (`google/gemini-3.5-flash` para o resumo mensal, `openai/gpt-5.4-mini` para as recomendações priorizadas), com validação Zod na entrada, CORS, e repasse fiel de erros do gateway. Três entregas:
- **Insights automáticos** — diagnóstico mensal por time, persistido em `ai_insights` com TTL de cache.
- **Alertas preditivos** — score de risco de desengajamento por time, derivado de 4 sinais: eNPS, queda do eNPS, ausências e falta de 1:1 (heurística determinística calculada em SQL; a IA apenas redige a explicação, nunca inventa o número). Desligamentos não entram no cálculo.
- **Score de liderança** — indicador por gestor a partir de fatores de liderança, 1:1s realizadas e feedbacks, também determinístico.
Nenhum dado individual identificável entra no prompt — a agregação com k-anonimato acontece antes.

### Etapa H — Linguagem visual
Refino do dashboard de Clima e do People Analytics no registro visual da TeamCulture: cartões de score grandes com delta versus período anterior, barras de pilar com faixa de benchmark, heatmap de fatores, e uma paleta/tipografia a definir com você antes de aplicar. Tudo em tokens semânticos no `index.css`, sem cores fixas.

---

## Detalhes técnicos

- Toda tabela nova segue o padrão do projeto: PK `uuid`, `created_at`/`updated_at` `timestamptz`, FKs indexadas, `CREATE TABLE` → `GRANT` → `ENABLE RLS` → `CREATE POLICY`, nessa ordem.
- Agregações sensíveis ficam em RPCs `SECURITY DEFINER` com `search_path = public` e supressão por k-anonimato, seguindo o precedente de `get_climate_heatmap`.
- Frontend com TanStack Query e `staleTime`, normalização de retorno JSONB pelos utilitários `asArray`/`asNumber`/`asObject` de `src/lib/rpc.ts`, e `NativeSelect` em todos os selects.
- Gráficos em Recharts. Componentes ≤ 150 linhas, extraindo sub-componentes.
- Cada etapa acompanha testes Vitest (RPC contract, normalização, comportamento de UI crítico) antes de avançar para a próxima.

## Ordem de valor

A → C → B → D → E → G → F → H. As etapas A e C destravam todo o resto; a G depende de haver série histórica (B) para ter o que prever.

## O que precisa ser decidido antes da Etapa H

A paleta e a tipografia do refino visual — pergunto no momento de executá-la, com opções visuais.
