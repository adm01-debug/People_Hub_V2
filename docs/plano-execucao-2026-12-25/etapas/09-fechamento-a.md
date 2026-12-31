# Fechamento: etapas E191 a E195

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da fase: Corrigir os documentos de estado, reconciliar o inventário e medir de novo só o que foi tocado.

### E191. Corrigir no ESTADO_ATUAL as contradições e os números vencidos

- **Rastreio:** LC-031, LC-027, LC-029, LC-001, LC-002
- **Onda / ordem:** Fechamento · depois de E190 · paralelizável com E196 · sequencial com E192, E193, E194, E195 (mesmo arquivo)
- **Objetivo de negócio:** O documento de estado para de se contradizer: quem lê encontra números que fecham e uma nota clara do que mudou desde a auditoria.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** ESTADO_ATUAL.md:321 fala em 49 RPCs sem dizer que 46 partem de src/hooks. A tabela :57-60 conta useI18n duas vezes, como o texto admite em :65-67. A linha :77 e docs/estado/08...:56 fogem do critério das outras funções. O cabeçalho de docs/estado/12 (:10-48) cita a migration errada em :17 e está vencido em 6 pontos.
- **Escopo, fazer:**
  1. ESTADO_ATUAL.md: em :321 acrescentar (46 a partir de src/hooks/); junto a :57-60, nota datada de que o correto é 44 de 295.
  2. docs/estado/02-hooks-e-logica.md:68 e docs/estado/08-backend-ci-e-documentacao.md:56: nota ao lado da classificação explicando o critério.
  3. docs/estado/12-lacunas-e-contradicoes.md:17: a publicação veio da migration 20260728120000 (PR #48). ⚠ Confirmar a aplicação em produção pela E091.
  4. Reescrever o bloco de atualização de docs/estado/12 (:10-48) com o estado da main do dia e a data real, conferindo cada linha no código.
- **Escopo, NÃO fazer:** Não reescrever o corpo da auditoria nem trocar classificação sem nota. O retrato de 16/08/2026 fica preservado.
- **Arquivos/objetos esperados:** ESTADO_ATUAL.md; docs/estado/02-hooks-e-logica.md; docs/estado/08-backend-ci-e-documentacao.md; docs/estado/12-lacunas-e-contradicoes.md
- **Checklist de conclusão:**
  - [ ] `rg -c "46 a partir de src/hooks" ESTADO_ATUAL.md` → 1
  - [ ] `rg -c "20260728120000" docs/estado/12-lacunas-e-contradicoes.md` → 1 ou mais
  - [ ] `rg -c "Falso alarme" docs/estado/12-lacunas-e-contradicoes.md` → 0 ocorrências
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: LC-031, LC-027, LC-029, LC-001, LC-002 → resolvido (E191)
- **Evidência a anexar:** Diff dos 4 arquivos, com a prova de cada linha reescrita, e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E192. Registrar errata nos anexos 01, 02 e 05 da auditoria

- **Rastreio:** PR-029, UI-028, HK-001, LC-032, LC-037, LC-038, VM-018
- **Onda / ordem:** Fechamento · depois de E190 · paralelizável com E194, E195, E196 · sequencial com E191 (mesmo arquivo)
- **Objetivo de negócio:** Os anexos da auditoria ganham errata nos pontos em que a conta não fecha, para ninguém decidir com base em número errado.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** docs/estado/01 cita o roteador antigo (:24) e erra em :98. docs/estado/02 soma 8 módulos onde são 9 (:17-19) e não diz que os 90 arquivos incluem subpastas. docs/estado/05 soma 132 sobre 129 (:21-27), fala em 18 capacidades com 19 linhas na tabela e descreve um método de busca com falso positivo (:266-272).
- **Escopo, fazer:**
  1. docs/estado/01-paginas-e-rotas.md: errata no topo (em :98, HistoricoList.tsx já importava o módulo; em :24, a versão do roteador mudou).
  2. docs/estado/02-hooks-e-logica.md: errata em :17-19 (9 módulos: 4 de tipos e 5 de pinned) e 1 linha dizendo que os 90 incluem subpastas.
  3. docs/estado/05-ui-layout-e-infra-front.md: errata com as contagens refeitas (:14-27) e aviso em :266-272 de que o método válido é o do doc 10.
  4. Refazer cada contagem com comando sobre o commit auditado (`git show 14ef1b9:<arquivo>`) antes de escrever o número.
- **Escopo, NÃO fazer:** Não reescrever tabela nem classificação dos anexos, só acrescentar errata datada. Os anexos 07 e 12 ficam com E185, E196 e E191.
- **Arquivos/objetos esperados:** docs/estado/01-paginas-e-rotas.md; docs/estado/02-hooks-e-logica.md; docs/estado/05-ui-layout-e-infra-front.md
- **Checklist de conclusão:**
  - [ ] `rg -c -i "errata" docs/estado/01-paginas-e-rotas.md docs/estado/02-hooks-e-logica.md docs/estado/05-ui-layout-e-infra-front.md` → 1 ou mais em cada um dos 3
  - [ ] `git show 14ef1b9:src/App.tsx | grep -c '<Route path'` → igual ao número de rotas escrito na errata do doc 05
  - [ ] `git diff --name-only origin/main` na branch da PR → só arquivos de docs/estado/
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: PR-029, UI-028, HK-001, LC-032, LC-037, LC-038, VM-018 → resolvido (E192)
- **Evidência a anexar:** Diff dos 3 anexos, com o comando de cada contagem, e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E193. Ler por inteiro o que a auditoria só amostrou e registrar o resultado

- **Rastreio:** LB-027, BE-062
- **Onda / ordem:** Fechamento · sequencial com E191 (mesmo arquivo)
- **Objetivo de negócio:** O que a auditoria leu só por amostragem passa a ter leitura completa registrada, para não sobrar ponto cego no retrato do sistema.
- **Tipo:** verificacao · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A auditoria declarou leitura parcial de src/lib/ponto/history.ts (485 linhas), src/lib/realtime.ts (432), src/lib/ponto/cltCompliance.ts (169) e tailwind.config.ts (160 hoje), além de 3 documentos (158, 146 e 59 linhas) e do script scripts/stderr-warnings-report.mjs (185). Ver docs/estado/06...md:384-397.
- **Escopo, fazer:**
  1. Ler por inteiro os 3 arquivos de src/lib e o tailwind.config.ts e anotar o que não bate com docs/estado/06.
  2. Ler por inteiro docs/a11y-assertive-announces.md, docs/qa-cmdk-sync-two-tabs.md, docs/repro-radar-axes.md e o script, conferindo comandos e caminhos.
  3. Registrar o resultado em nota datada em docs/estado/06 (:384-397) e docs/estado/08: lido por inteiro, com ou sem achado.
  4. Fluxo: achado novo → abrir item novo no inventário, sem corrigir aqui; sem achado → fechar LB-027 e BE-062.
- **Escopo, NÃO fazer:** Não alterar código, configuração nem os 3 documentos lidos. A etapa só lê e registra.
- **Arquivos/objetos esperados:** src/lib/ponto/history.ts, src/lib/realtime.ts e src/lib/ponto/cltCompliance.ts (leitura); tailwind.config.ts (leitura); docs/a11y-assertive-announces.md, docs/qa-cmdk-sync-two-tabs.md e docs/repro-radar-axes.md (leitura); scripts/stderr-warnings-report.mjs (leitura); docs/estado/06-lib-integracoes-e-config.md e docs/estado/08-backend-ci-e-documentacao.md
- **Checklist de conclusão:**
  - [ ] `wc -l` dos 8 arquivos → total de linhas igual ao total registrado como lido na nota
  - [ ] Cada caminho de arquivo citado nos 3 documentos: `test -e <caminho>` → registrar na nota os que não existem (lista vazia fecha o item)
  - [ ] `rg -c -i "lido por inteiro" docs/estado/06-lib-integracoes-e-config.md docs/estado/08-backend-ci-e-documentacao.md` → 1 ou mais em cada
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: LB-027, BE-062 → resolvido (E193)
- **Evidência a anexar:** Nota datada com as linhas lidas por arquivo, a lista de achados (ou vazia) e o número da PR.
- **Rollback:** Reverter a PR da nota.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E194. Registrar no documento de estado as decisões do dono e os itens aceitos como estão

- **Rastreio:** AP-002, AP-003, AP-017, AP-038, AP-033, VM-017, TS-029, LB-017, AP-006, AP-008, AP-012
- **Onda / ordem:** Fechamento · paralelizável com E192, E196 · sequencial com E191, E195 (mesmo arquivo)
- **Objetivo de negócio:** Decisões do dono e itens aceitos como estão ficam escritos no documento de estado, para ninguém reabrir o que já foi decidido.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D35, D36, D43, D46
- **Contexto mínimo:** Itens sem mudança de código que dependem de decisão: médias e p95 calculados no navegador em telas de Auditoria (JobDetailsSheet.tsx:60-96 e outros), agregação do mapa de assiduidade (useTeamAttendance.ts:44-55), onboarding sem tela, contraste desligado no teste (pages.test.tsx:19-24) e lint sem alarme de código morto.
- **Escopo, fazer:**
  1. Criar em ESTADO_ATUAL.md a seção datada Decisões do dono e itens aceitos, com tabela: ID, decisão (D35, D36, D43 ou D46), data e consequência.
  2. Preencher as 8 linhas: AP-002, AP-003, AP-017, AP-038, AP-033, VM-017, TS-029 e LB-017, com o texto da resposta do dono.
  3. Decisão ainda sem resposta: escrever pendente e manter o item como bloqueado por decisão. Não presumir a resposta.
  4. Decisão que pedir mudança (por exemplo, levar cálculo para o banco): registrar e abrir item novo; a mudança não é feita aqui.
- **Escopo, NÃO fazer:** Não alterar código, teste nem CI. Quem decidiu aparece como dono, sem nome de pessoa.
- **Arquivos/objetos esperados:** ESTADO_ATUAL.md; docs/plano-execucao-2026-12-25/matriz_rastreabilidade.md (leitura)
- **Checklist de conclusão:**
  - [ ] `rg -c "AP-002|AP-003|AP-017|AP-038|AP-033|VM-017|TS-029|LB-017" ESTADO_ATUAL.md` → 8 ou mais
  - [ ] `rg -c "D35|D36|D43|D46" ESTADO_ATUAL.md` → 4 ou mais
  - [ ] `git diff --name-only origin/main` na branch da PR → só ESTADO_ATUAL.md
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: AP-002, AP-003, AP-017, AP-038, AP-033, VM-017, TS-029, LB-017, AP-006, AP-008, AP-012 → resolvido (E194)
- **Evidência a anexar:** Respostas do dono a D35, D36, D43 e D46 (ou o registro de pendente) e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E195. Registrar o destino dos itens que ficaram só com decisão pendente

- **Rastreio:** RM-010, RM-012, RM-014, RM-017, CN-015
- **Onda / ordem:** Fechamento · paralelizável com E192, E196 · sequencial com E191, E194 (mesmo arquivo)
- **Objetivo de negócio:** Cada item que ficou só esperando decisão ganha destino escrito: decidido, adiado ou descartado, com data.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D19, D21, D32
- **Contexto mínimo:** Cinco itens não têm ação sem decisão: arrastar e soltar e seções no construtor (RM-010), pergunta condicional (RM-012), biblioteca de perguntas (RM-014), comparação por tempo de casa (RM-017) e regra de pontos de reconhecimento (CN-015, hoje livre de 0 a 100 em RecognitionForm.tsx:45 e :134-136).
- **Escopo, fazer:**
  1. Na seção de decisões de ESTADO_ATUAL.md (criada na E194), acrescentar 1 linha por item: destino, data, decisão (D19, D21 ou D32) e motivo.
  2. Destino decidido: apontar a etapa ou o item novo que vai executar. Adiado: dizer até quando. Descartado: dizer o motivo.
  3. Repetir o destino dos 4 itens RM no documento do roteiro de Engajamento criado na E183.
  4. Sem resposta do dono até a data da etapa: registrar adiado, sem resposta, e a data em que foi perguntado.
- **Escopo, NÃO fazer:** Não construir nenhuma das cinco funcionalidades nesta etapa e não presumir resposta do dono.
- **Arquivos/objetos esperados:** ESTADO_ATUAL.md; docs/estado/roteiro-engajamento-estado.md (criado na E183, nome a confirmar); docs/plano-execucao-2026-12-25/matriz_rastreabilidade.md (leitura)
- **Checklist de conclusão:**
  - [ ] `rg -c "RM-010|RM-012|RM-014|RM-017|CN-015" ESTADO_ATUAL.md` → 5 ou mais
  - [ ] Cada uma das 5 linhas tem 1 destino: `rg "RM-010|RM-012|RM-014|RM-017|CN-015" ESTADO_ATUAL.md | rg -c -i "decidido|adiado|descartado"` → 5
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: RM-010, RM-012, RM-014, RM-017, CN-015 → resolvido (E195)
- **Evidência a anexar:** Respostas do dono a D19, D21 e D32 (ou o registro de sem resposta) e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
