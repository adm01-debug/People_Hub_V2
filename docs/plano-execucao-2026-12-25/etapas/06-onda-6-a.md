# Onda 6: etapas E146 a E152

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 6: Completar o que falta do roteiro de Engajamento (Clima) já parcialmente entregue.

### E146. Montar, para aprovação, a ordem de aplicação das migrations de dezembro ainda não aplicadas

- **Rastreio:** AG-009, RM-016, RM-020
- **Onda / ordem:** Onda 6 · depois de E005, E017 · paralelizável com E147, E148, E149
- **Objetivo de negócio:** O dono aprova de uma vez, com ordem e conferência, as mudanças de banco de dezembro que as telas novas de Clima precisam para funcionar.
- **Tipo:** operacional · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A main tem 10 migrations criadas no fim de dezembro de 2026 sem prova de aplicação: 20260728120000 a 20260728170000 (6), 20261229184500, 20261230153000, 20261230215000 e 20270105090000 (data futura no nome). Não há registro confiável do que produção aplicou. A do canal de opiniões (20260728160000) depende da correção da E017.
- **Escopo, fazer:**
  1. Com o resultado da E005, marcar cada uma das 10 como aplicada, não aplicada ou parcial (comparar por objeto se não houver registro).
  2. Montar a ordem pelo nome do arquivo, com a correção da E017 logo depois de 20260728160000, e validar a sequência no banco descartável.
  3. Escrever para o dono 1 linha por migration: o que cria, o risco e a consulta de conferência.
  4. Registrar a aprovação do dono por escrito. A aplicação em produção é a E158.
- **Escopo, NÃO fazer:** Não aplicar nada em produção aqui e não incluir as migrations das PRs abertas (#81 a #89), que têm etapas próprias.
- **Arquivos/objetos esperados:** supabase/migrations/ (leitura das 10 migrations de dezembro); ⚠ confirmar na execução: onde fica o documento do lote
- **Checklist de conclusão:**
  - [ ] Documento do lote → as 10 migrations listadas com estado em produção, ordem e consulta de conferência de cada uma
  - [ ] Sequência completa do lote aplicada no banco descartável → 0 erro (log anexado)
  - [ ] Aprovação humana registrada (quem/quando) antes de executar
  - [ ] Estado anterior ou backup registrado antes de alterar
  - [ ] Inventário atualizado: RM-016, RM-020 → resolvido (E146)
- **Evidência a anexar:** Documento do lote e a aprovação escrita do dono.
- **Rollback:** Nada a desfazer (etapa de preparação); descartar o documento do lote.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E147. Carregar os 10 pilares e fatores padrão de Clima

- **Rastreio:** RM-003, RM-002
- **Onda / ordem:** Onda 6 · depois de E005 · paralelizável com E146, E148, E149
- **Objetivo de negócio:** O RH passa a ver a aba Pilares preenchida e a ligar perguntas e planos de ação a fatores, que hoje aparecem vazios.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D20
- **Contexto mínimo:** As tabelas engagement_pillars e engagement_factors existem (supabase/migrations/20260727095949_....sql:5-60, com code único nas duas), mas nenhuma migration insere linha e não há tela de cadastro: src/hooks/useEngagement.ts:90-100 só lê. Não se sabe se produção já tem pilares cadastrados à mão.
- **Escopo, fazer:**
  1. Conferir pela E005 se produção já tem linhas nas duas tabelas; se tiver, alinhar os códigos com o dono antes de escrever.
  2. Propor ao dono os 10 pilares e seus fatores (nome, descrição, ordem) e obter a aprovação do texto (decisão D20).
  3. Criar migration nova com INSERT ... ON CONFLICT (code) DO NOTHING para pilares e fatores, ligando cada fator ao pilar pelo code.
  4. Aplicar a migration 2 vezes no banco descartável para provar que não duplica.
- **Escopo, NÃO fazer:** Não criar tela de cadastro de pilares, não alterar a estrutura das tabelas e não aplicar em produção aqui (é a E158).
- **Arquivos/objetos esperados:** supabase/migrations/<nova>_engagement_pillars_seed.sql (novo)
- **Checklist de conclusão:**
  - [ ] Banco descartável, aplicando 2 vezes: `SELECT count(*) FROM engagement_pillars` → 10 nas duas execuções
  - [ ] `SELECT count(*) FROM engagement_factors f LEFT JOIN engagement_pillars p ON p.id = f.pillar_id WHERE p.id IS NULL` → 0
  - [ ] Texto dos pilares e fatores aprovado pelo dono, com registro na PR
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E158
  - [ ] Inventário atualizado: RM-002 → resolvido (E147)
- **Evidência a anexar:** Log das duas aplicações e a aprovação do texto pelo dono.
- **Rollback:** Migration inversa: DELETE dos fatores e pilares pelos codes inseridos, só se não houver pergunta ligada.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E148. Testar a pontuação por pilar e a aba Pilares

- **Rastreio:** RM-004, TS-015
- **Onda / ordem:** Onda 6 · paralelizável com E146, E147, E149
- **Objetivo de negócio:** A nota por pilar que o RH vê em Clima passa a ter teste, inclusive a regra que esconde grupos com menos de 3 respostas.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Nenhum teste cita get_engagement_scores, PillarsTab, useEngagementScores ou FactorsHeatmap. O hook normaliza o retorno em src/hooks/useEngagement.ts:124-131 e :134-160 (o suppressed do servidor tem prioridade; mínimo padrão 3). A aba recebe surveys e usa o hook (PillarsTab.tsx:48-51).
- **Escopo, fazer:**
  1. Criar teste de useEngagementScores com o mock de Supabase: retorno completo, célula suprimida, campos ausentes e erro da RPC.
  2. Criar teste da aba PillarsTab com o hook simulado: sem pesquisa, sem pilares, com pilares e com fator suprimido.
  3. Afirmar que célula suprimida não mostra número na tela.
- **Escopo, NÃO fazer:** Não alterar o hook, a aba nem a função do banco; defeito encontrado vira item novo.
- **Arquivos/objetos esperados:** src/hooks/__tests__/useEngagement.test.tsx (novo); src/test/regressions/clima-pillars-tab.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/hooks/__tests__/useEngagement.test.tsx src/test/regressions/clima-pillars-tab.test.tsx` → passa
  - [ ] `rg -l "useEngagementScores|PillarsTab" src --glob '*.test.*'` → 2 arquivos ou mais
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: RM-004, TS-015 → resolvido (E148)
- **Evidência a anexar:** Saída do vitest com os casos dos dois arquivos.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E149. Mostrar a tendência do pulso por fator

- **Rastreio:** RM-008
- **Onda / ordem:** Onda 6 · paralelizável com E147, E148, E150
- **Objetivo de negócio:** O RH passa a acompanhar a evolução do pulso por fator (por exemplo, liderança), e não só a média geral.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** src/hooks/usePulseTrend.ts:40-43 chama get_pulse_trend com _factor_id fixo em null. A função aceita o fator (supabase/migrations/20261229184500_....sql:12 e :63). Em PulseSurveysTab.tsx o único seletor (:116) é o de série. A lista de fatores vem de useEngagementTaxonomy (useEngagement.ts:85).
- **Escopo, fazer:**
  1. Dar a usePulseTrend um parâmetro opcional de fator, repassado como _factor_id e incluído nas dependências do efeito.
  2. Em PulseSurveysTab.tsx, acrescentar o seletor 'Fator' com a opção 'Média geral' e os fatores de useEngagementTaxonomy; ocultar se não houver fatores.
  3. Ajustar clima-pulse-tab.test.tsx: trocar de fator chama o hook com o id escolhido.
- **Escopo, NÃO fazer:** Não alterar a função do banco nem o gráfico; sem fatores cadastrados a tela continua como hoje.
- **Arquivos/objetos esperados:** src/hooks/usePulseTrend.ts; src/components/clima/PulseSurveysTab.tsx; src/test/regressions/clima-pulse-tab.test.tsx
- **Checklist de conclusão:**
  - [ ] `rg -n "_factor_id: null" src/hooks/usePulseTrend.ts` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/clima-pulse-tab.test.tsx` → passa, com caso novo de troca de fator
  - [ ] Em produção (após a E158): aba de pulso em Clima, escolher um fator → chamada get_pulse_trend com _factor_id preenchido (log de rede)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: RM-008 → resolvido (E149)
- **Evidência a anexar:** Saída do vitest e log de rede da chamada com fator.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E150. Incluir os novos tipos de pergunta numérica na pontuação por pilar

- **Rastreio:** RM-015
- **Onda / ordem:** Onda 6 · depois de E147 · paralelizável com E148, E149, E151
- **Objetivo de negócio:** Respostas de NPS e de régua deslizante passam a contar na nota por pilar; hoje são ignoradas sem aviso.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A versão em vigor de get_engagement_scores está em supabase/migrations/20260727100305_....sql: os CASE de :27-31 e :66-70 só convertem enps e scale; o resto vira NULL. Os tipos nps e slider vieram depois (20260728130000) e gravam numeric_value. O slider usa min e max das opções, padrão 0 a 10 (src/lib/survey-config.ts:62-69).
- **Escopo, fazer:**
  1. Criar migration nova com CREATE OR REPLACE de get_engagement_scores, copiando a versão de 20260727100305 e mudando só os dois CASE.
  2. nps: mesma conversão do enps (0 a 10 para 1 a 5). slider: converter de min e max das opções da pergunta (padrão 0 a 10) para 1 a 5.
  3. Deixar matrix, ranking, date e boolean fora da nota e dizer isso em comentário na migration.
  4. Validar no banco descartável com respostas de enps, scale, nps e slider ligadas a um fator.
- **Escopo, NÃO fazer:** Não editar a migration antiga, não mudar o mínimo de 3 respostas nem o formato do retorno e não aplicar em produção aqui (E158).
- **Arquivos/objetos esperados:** supabase/migrations/<nova>_engagement_scores_novos_tipos.sql (novo)
- **Checklist de conclusão:**
  - [ ] Banco descartável: 3 respostas nps de valor 10 ligadas a um fator → score do fator = 5.00
  - [ ] Banco descartável: 3 respostas slider de valor 5 em pergunta de 0 a 10 → score = 3.00; com só 2 respostas → suppressed true
  - [ ] `rg -n "_min_n CONSTANT INTEGER := 3" <migration nova>` → 1 ocorrência
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E158
  - [ ] Inventário atualizado: RM-015 → em andamento
- **Evidência a anexar:** Log do banco descartável com os casos de nps, slider e supressão.
- **Rollback:** Migration inversa: CREATE OR REPLACE com o corpo de 20260727100305.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E151. Criar a marcação de pergunta obrigatória

- **Rastreio:** RM-013
- **Onda / ordem:** Onda 6 · paralelizável com E149, E150, E153
- **Objetivo de negócio:** O RH passa a poder dizer quais perguntas da pesquisa são obrigatórias, em vez de o sistema exigir todas.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D19
- **Contexto mínimo:** survey_questions não tem coluna de obrigatoriedade (tabela criada em supabase/migrations/20260418013707_....sql:258-266). A regra está fixa na tela: SurveyResponseDialog.tsx:36-45 exige todas, menos as de texto (OPTIONAL_TYPES em src/lib/survey-config.ts:13). Depende da decisão D19.
- **Escopo, fazer:**
  1. Condição: só executar se a D19 aprovar a obrigatoriedade por pergunta.
  2. Criar migration nova que adiciona a survey_questions a coluna is_required boolean NOT NULL DEFAULT true, só se ainda não existir.
  3. No mesmo bloco, e só quando a coluna for criada, marcar is_required = false nas perguntas de tipo text (comportamento de hoje).
  4. Aplicar 2 vezes no banco descartável. A regeração de types.ts vem depois da aplicação em produção (E158).
- **Escopo, NÃO fazer:** Não criar validação no banco para resposta faltante e não mexer nas telas (é a E152).
- **Arquivos/objetos esperados:** supabase/migrations/<nova>_survey_questions_is_required.sql (novo)
- **Checklist de conclusão:**
  - [ ] Banco descartável: `SELECT column_default, is_nullable FROM information_schema.columns WHERE table_name='survey_questions' AND column_name='is_required'` → true, NO
  - [ ] Banco descartável, logo após aplicar: `SELECT count(*) FROM survey_questions WHERE type = 'text' AND is_required` → 0
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E158
  - [ ] Inventário atualizado: RM-013 → em andamento
- **Evidência a anexar:** Log das duas aplicações no banco descartável.
- **Rollback:** Migration inversa: ALTER TABLE survey_questions DROP COLUMN is_required.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E152. Usar a pergunta obrigatória no editor e na resposta

- **Rastreio:** RM-013
- **Onda / ordem:** Onda 6 · depois de E151 · paralelizável com E149, E150, E154 · sequencial com E153 (mesmo arquivo)
- **Objetivo de negócio:** O RH marca no editor quais perguntas são obrigatórias e o colaborador consegue enviar a pesquisa deixando as opcionais em branco.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D19
- **Contexto mínimo:** QuestionEditor.tsx não tem campo de obrigatoriedade e useClimate.ts:465 insere a pergunta sem ele. SurveyResponseDialog.tsx:36-45 calcula allAnswered exigindo tudo, menos texto. types.ts só terá a coluna depois de a migration da E151 ser aplicada e o arquivo regerado.
- **Escopo, fazer:**
  1. Condição: só mergear depois da E151 aplicada em produção (E158) e de types.ts regerado; o merge publica sozinho.
  2. No QuestionEditor, acrescentar a caixa 'Obrigatória' (marcada por padrão; tipo texto começa desmarcado) e enviar o valor na criação.
  3. Em SurveyResponseDialog, trocar a regra fixa por is_required e sinalizar as obrigatórias com texto, não só com cor.
  4. Atualizar survey-question-types.test.ts e criar o caso: pergunta opcional sem resposta não bloqueia o envio.
- **Escopo, NÃO fazer:** Não editar types.ts à mão e não mudar o formato das respostas gravadas.
- **Arquivos/objetos esperados:** src/components/clima/QuestionEditor.tsx; src/components/clima/SurveyResponseDialog.tsx; src/hooks/useClimate.ts; src/test/regressions/survey-question-types.test.ts
- **Checklist de conclusão:**
  - [ ] `rg -l "is_required" src/components/clima/QuestionEditor.tsx src/components/clima/SurveyResponseDialog.tsx` → os 2 arquivos
  - [ ] `npx vitest run src/test/regressions/survey-question-types.test.ts` → passa
  - [ ] Em produção: criar pergunta opcional e responder sem preenchê-la → envio aceito (captura e log de rede)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: RM-013 → em andamento
- **Evidência a anexar:** Saída do vitest, captura do editor e log de rede do envio.
- **Rollback:** Reverter a PR (a coluna pode ficar; o padrão true mantém o comportamento anterior).
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
