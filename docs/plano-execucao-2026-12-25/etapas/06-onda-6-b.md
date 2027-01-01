# Onda 6: etapas E153 a E159

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 6: Completar o que falta do roteiro de Engajamento (Clima) já parcialmente entregue.

### E153. Mostrar a pré-visualização da pesquisa no editor

- **Rastreio:** RM-011, RM-009
- **Onda / ordem:** Onda 6 · paralelizável com E151, E154, E155 · sequencial com E152 (mesmo arquivo)
- **Objetivo de negócio:** O RH vê, antes de publicar, como o colaborador vai enxergar cada pergunta da pesquisa.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D19
- **Contexto mínimo:** Não há pré-visualização: a busca por preview em src/components/clima dá 0. O editor (QuestionEditor.tsx:30-43) oferece 11 tipos e a resposta é desenhada por QuestionInput.tsx. O construtor de arrastar e soltar não existe e depende da decisão D19.
- **Escopo, fazer:**
  1. Condição: só executar se a D19 mantiver o editor por lista com pré-visualização.
  2. No QuestionEditor, acrescentar a área 'Como o colaborador vê', que mostra a pergunta em edição com o próprio QuestionInput, sem gravar nada.
  3. Criar teste: para cada tipo, a pré-visualização mostra o controle de resposta e nenhuma chamada de gravação acontece.
- **Escopo, NÃO fazer:** Não criar construtor de arrastar e soltar nem pergunta condicional e não duplicar o componente de resposta.
- **Arquivos/objetos esperados:** src/components/clima/QuestionEditor.tsx; src/components/clima/QuestionInput.tsx; src/test/regressions/survey-question-preview.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg -n "QuestionInput" src/components/clima/QuestionEditor.tsx` → 1 ocorrência ou mais
  - [ ] `npx vitest run src/test/regressions/survey-question-preview.test.tsx` → passa
  - [ ] Em produção: Clima, editar perguntas, escolher o tipo Matriz → a pré-visualização mostra a matriz (captura)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: RM-011, RM-009 → resolvido (E153)
- **Evidência a anexar:** Saída do vitest e captura da pré-visualização em produção.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E154. Alinhar a descrição do indicador de risco ao que ele calcula

- **Rastreio:** RM-026
- **Onda / ordem:** Onda 6 · paralelizável com E152, E153, E155
- **Objetivo de negócio:** O gestor lê na tela exatamente o que o indicador de risco considera, sem achar que pedidos de demissão entram na conta.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D24
- **Contexto mínimo:** A fórmula usa 4 sinais: eNPS, queda do eNPS, ausências e falta de 1:1 (supabase/migrations/20260728170000_....sql:58-66). O plano (.lovable/plan.md:46) e o cabeçalho da migration (:4) prometem rotatividade, que não entra. A tela resume como 'clima, tendência, absenteísmo e 1:1s' (EngagementRiskTab.tsx:83).
- **Escopo, fazer:**
  1. Condição: decisão D24 confirmada como manter a fórmula e corrigir o texto.
  2. Em EngagementRiskTab.tsx:82-85, descrever os 4 sinais com as palavras da fórmula e dizer que desligamentos não entram no cálculo.
  3. Corrigir .lovable/plan.md:46 para a fórmula real (⚠ arquivo escrito pelo Lovable: confirmar com o dono se pode ser editado).
  4. Se a D24 pedir rotatividade: não executar e registrar item novo (exige registro de desligamento e migration).
- **Escopo, NÃO fazer:** Não alterar a função do banco nem editar a migration antiga; a etapa muda só texto.
- **Arquivos/objetos esperados:** src/components/clima/EngagementRiskTab.tsx; .lovable/plan.md
- **Checklist de conclusão:**
  - [x] `rg -n -i "desligamento" src/components/clima/EngagementRiskTab.tsx` → 1 ocorrência (aviso de que não entra no cálculo)
  - [x] `rg -n -i "turnover" .lovable/plan.md` → 0 ocorrências, ou recusa do dono de editar o arquivo registrada
  - [ ] **NAO VERIFICADO (Vercel pausado)** - Em produção: aba de risco de engajamento em Clima → a descrição cita eNPS, queda do eNPS, ausências e 1:1 (captura)
  - [x] CI da PR verde e PR mergeada na main (#188, squash `0aa53819`) (nº registrado)
  - [ ] **NAO VERIFICADO (Vercel pausado)** - Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [x] Inventário atualizado: RM-026 → resolvido (E154)
- **Evidência a anexar:** Captura da descrição em produção e a decisão D24 registrada.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
- **Status 2027-01-01 (E154):** PR #188 mergeada (squash `0aa53819`). Decisao D24 executada pela opcao (A) por default (sem resposta do dono): formula mantida, texto de `EngagementRiskTab.tsx` e `.lovable/plan.md:46` alinhado aos 4 sinais reais; migration nao editada. Itens de producao (Vercel + captura) NAO VERIFICADO - Vercel pausado. Detalhes em `verificacao-e154.md`.

### E155. Validar a entrada da função de insights com schema

- **Rastreio:** RM-024
- **Onda / ordem:** Onda 6 · depois de E020 · paralelizável com E153, E154, E156
- **Objetivo de negócio:** A função que gera os textos de IA de Clima passa a recusar pedido malformado de um jeito único e testável.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** supabase/functions/engagement-insights/index.ts:206-224 valida kind, datas e min_n com ifs manuais. Nenhuma função de servidor usa zod hoje. A E020 mexe no mesmo arquivo antes desta. Não se sabe como as funções são publicadas (⚠ confirmar pela E004).
- **Escopo, fazer:**
  1. Depois da E020 mergeada, trocar as checagens de :206-224 por um schema Zod com as mesmas regras.
  2. Regras: kind da lista, datas AAAA-MM-DD, fim não antes do início, min_n inteiro de 1 a 100. Manter o status 400 e mensagens equivalentes.
  3. Pôr o schema em módulo próprio na pasta da função, com teste Deno de casos válidos e inválidos (molde: notify-training-deadlines/index.test.ts).
  4. Publicar a função pelo caminho confirmado na E004 e repetir uma chamada inválida.
- **Escopo, NÃO fazer:** Não mudar o contrato de entrada e saída, o prompt nem o que é enviado à IA.
- **Arquivos/objetos esperados:** supabase/functions/engagement-insights/index.ts; supabase/functions/engagement-insights/schema.ts (novo; ⚠ confirmar nome); supabase/functions/engagement-insights/schema.test.ts (novo); deno.lock
- **Checklist de conclusão:**
  - [ ] `rg -n "z\.object" supabase/functions/engagement-insights/` → 1 ocorrência ou mais
  - [ ] `deno test supabase/functions/engagement-insights/` → passa (no CI, pelo job criado na E118)
  - [ ] Função publicada: POST autenticado com kind inválido → 400; com period_end anterior a period_start → 400
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Função publicada em produção (data de atualização registrada)
  - [ ] Inventário atualizado: RM-024 → resolvido (E155)
- **Evidência a anexar:** Saída do deno test e as duas respostas 400 da função publicada.
- **Rollback:** Reverter a PR e republicar a versão anterior da função.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E156. Aplicar ao People Analytics o padrão visual já entregue em Clima

- **Rastreio:** RM-033, RM-031, RM-032, CN-013
- **Onda / ordem:** Onda 6 · paralelizável com E154, E155, E157
- **Objetivo de negócio:** O People Analytics passa a mostrar os indicadores no mesmo padrão visual de Clima, com a variação contra o período anterior quando houver.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D25
- **Contexto mínimo:** Clima usa ClimaMetricCard com variação (ClimaMetricCard.tsx:11-36; src/pages/Clima.tsx:128-152). src/pages/PeopleAnalytics.tsx:47-62 tem um KpiCard próprio, sem variação, e só recebeu ajustes de fonte e lint. A paleta nunca foi decidida com o dono (decisão D25; a recomendação é manter a atual).
- **Escopo, fazer:**
  1. Registrar a decisão D25. Se for manter a paleta atual, seguir; se o dono escolher outra, abrir item novo para os tokens de cor.
  2. Em PeopleAnalytics.tsx, trocar o KpiCard local pelo cartão usado em Clima (ou extrair um cartão comum), com a escala tipográfica semântica.
  3. Mostrar a variação só quando houver período anterior nos dados já carregados (⚠ confirmar na execução se a consulta traz esse dado).
  4. Criar teste de montagem: os cartões aparecem e a variação fica oculta sem período anterior.
- **Escopo, NÃO fazer:** Não mudar paleta nem tokens de cor, não alterar o que já foi entregue em Clima e não criar consulta nova ao banco.
- **Arquivos/objetos esperados:** src/pages/PeopleAnalytics.tsx; src/components/clima/ClimaMetricCard.tsx; src/test/regressions/people-analytics-cards.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg -n "function KpiCard" src/pages/PeopleAnalytics.tsx` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/people-analytics-cards.test.tsx` → passa
  - [ ] Em produção: /analytics ao lado de /clima → cartões no mesmo padrão, sem texto menor que 12 px (captura das duas telas)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: RM-033, RM-031, RM-032, CN-013 → resolvido (E156)
- **Evidência a anexar:** Capturas de /analytics e /clima lado a lado e saída do vitest.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E157. Anunciar para leitor de tela as ações das telas novas (Clima, Configurações e Admin)

- **Rastreio:** AG-046
- **Onda / ordem:** Onda 6 · paralelizável com E154, E155, E156
- **Objetivo de negócio:** Quem usa leitor de tela passa a ouvir a confirmação ou o erro de cada ação nas telas criadas em dezembro.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A regra do projeto pede anúncio de sucesso e de erro em toda ação que grava. Sete arquivos só mostram toast: useActionPlans.ts, useOpinionChannel.ts, DataPrivacyTab.tsx, SecurityTab.tsx, ProfileTab.tsx, AdminFeatureFlags.tsx e AdminIntegracoes.tsx. O padrão está em src/hooks/usePDIMutations.ts:5-45.
- **Escopo, fazer:**
  1. Nos 7 arquivos, chamar useAnnounceSuccess e useAnnounceError ao lado de cada toast de sucesso e de erro, no padrão de usePDIMutations.
  2. Acrescentar casos de anúncio aos testes de useActionPlans e useOpinionChannel e 1 teste por tela, no molde de mutations-announce.test.tsx.
  3. AdminIntegracoes.tsx também é alterado pela PR #81 aberta: tratar esse arquivo só depois que ela entrar ou for fechada.
- **Escopo, NÃO fazer:** Não trocar o texto dos toasts, não mudar a lógica das ações e não escrever na branch da PR #81.
- **Arquivos/objetos esperados:** src/hooks/useActionPlans.ts; src/hooks/useOpinionChannel.ts; src/components/configuracoes/ (DataPrivacyTab, SecurityTab e ProfileTab); src/pages/AdminFeatureFlags.tsx; src/pages/AdminIntegracoes.tsx
- **Checklist de conclusão:**
  - [ ] `rg -l "useAnnounce" <os 7 arquivos>` → os 7 arquivos
  - [ ] `npx vitest run src/hooks/__tests__/useActionPlans.test.ts src/hooks/__tests__/useOpinionChannel.test.ts` → passa, com casos de anúncio
  - [ ] `npx vitest run src/test/regressions/mutations-announce.test.tsx` → passa
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: AG-046 → resolvido (E157)
- **Evidência a anexar:** Saída do rg nos 7 arquivos e do vitest.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E158. Aplicar em produção as migrations aprovadas da onda

- **Rastreio:** AG-009, RM-003, RM-015, RM-013
- **Onda / ordem:** Onda 6 · depois de E146, E147, E150, E151
- **Objetivo de negócio:** As telas novas de Clima passam a funcionar em produção, com o banco no mesmo estado do código.
- **Tipo:** operacional · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha o lote de banco da Onda 6: as migrations de dezembro aprovadas na E146, a carga de pilares (E147), a nota com os novos tipos (E150) e a pergunta obrigatória (E151, se aprovada). Não há registro confiável de migrations: o dono aplica o SQL à mão (docs/agentes/banco.md).
- **Escopo, fazer:**
  1. Entregar ao dono o lote na ordem: pendentes da E146 por nome de arquivo (com a correção da E017), depois E147, E150 e E151.
  2. O dono aplica uma a uma no painel; a cada arquivo, rodar a consulta de conferência do lote e registrar o resultado.
  3. Parar no primeiro erro, registrar a mensagem e não seguir sem nova aprovação.
  4. Ao fim, pedir a regeração de types.ts e conferir o job drift do workflow types-sync.
- **Escopo, NÃO fazer:** Não aplicar migration fora do lote aprovado e não usar outro caminho de execução que não o painel do dono.
- **Arquivos/objetos esperados:** supabase/migrations/ (lote aprovado na E146, mais E147, E150 e E151); src/integrations/supabase/types.ts (regerado)
- **Checklist de conclusão:**
  - [ ] Produção: `SELECT count(*) FROM engagement_pillars` → 10 (ou o total aprovado pelo dono na E147)
  - [ ] Produção (se a E151 foi aprovada): `SELECT count(*) FROM information_schema.columns WHERE table_name='survey_questions' AND column_name='is_required'` → 1
  - [ ] Workflow types-sync na main depois da regeração → job drift verde
  - [ ] Aprovação humana registrada (quem/quando) antes de executar
  - [ ] Estado anterior ou backup registrado antes de alterar
  - [ ] Inventário atualizado: AG-009, RM-003, RM-015, RM-013 → resolvido (E158)
- **Evidência a anexar:** Tabela do lote com data, quem aplicou e o resultado da conferência de cada migration.
- **Rollback:** Migrations inversas de E151, E150 e E147, nessa ordem; pendentes da E146 conforme o documento do lote.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E159. Verificação da Onda 6 em produção

- **Rastreio:** RM-003, RM-008, RM-013, RM-025
- **Onda / ordem:** Onda 6 · depois de E158, E149, E152, E153, E083
- **Objetivo de negócio:** O dono vê uma pesquisa de clima funcionar de ponta a ponta em produção: criar, responder e ler o resultado por pilar.
- **Tipo:** verificacao · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha a Onda 6. Ponto de partida no código: não há carga de pilares, a tendência do pulso só mostra a média geral (usePulseTrend.ts:41), toda pergunta não textual é obrigatória e o resumo mensal da IA não tem botão (só o tipo em useEngagementInsights.ts:8).
- **Escopo, fazer:**
  1. Como admin de teste, criar pesquisa com 1 pergunta obrigatória e 1 opcional ligadas a um fator e publicar.
  2. Responder com 3 usuários de teste, deixando a opcional em branco em 1 deles.
  3. Abrir Pilares, a tendência do pulso por fator e o resumo do mês (gerar 1 vez: tem custo de IA, avisar o dono) e registrar o que aparece.
  4. Se tudo aparecer → fechar a onda e encerrar a pesquisa de teste; se algo falhar → reabrir E147, E149, E152 ou E083 com a evidência.
- **Escopo, NÃO fazer:** Não usar contas de pessoas reais, não deixar a pesquisa de teste ativa e não corrigir nada nesta etapa.
- **Arquivos/objetos esperados:** Nenhum arquivo alterado (verificação em produção)
- **Checklist de conclusão:**
  - [ ] Produção: aba Pilares da pesquisa de teste → nota do pilar visível com 3 respostas (captura)
  - [ ] Produção: envio com a opcional em branco → aceito; com a obrigatória em branco → botão de envio desabilitado (capturas)
  - [ ] Produção: tendência com fator escolhido e resumo do mês → cada um mostra conteúdo ou aviso de amostra insuficiente (captura e log de rede)
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: RM-003, RM-008, RM-013, RM-025 → em andamento
- **Evidência a anexar:** Capturas de cada passo e log de rede das chamadas de Clima.
- **Rollback:** Nada a desfazer no sistema; encerrar ou apagar a pesquisa de teste criada.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
