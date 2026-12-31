# Onda 5: etapas E139 a E145

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 5: Fazer os testes automáticos reprovarem de verdade, testar permissão, reduzir vulnerabilidades e endurecer a publicação.

### E139. Eliminar a dependência de script inline na política de segurança

- **Rastreio:** LB-019, LC-017
- **Onda / ordem:** Onda 5 · depois de E138 · paralelizável com E136, E137, E140
- **Objetivo de negócio:** A proteção do navegador contra script injetado passa a valer de fato, sem a exceção que hoje libera qualquer script embutido na página.
- **Tipo:** codigo-front · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D37
- **Contexto mínimo:** index.html:27 mantém 'unsafe-inline' em script-src porque o script embutido de :28-53 aplica tema e alto contraste antes do React (docs/estado/12, Parte 1, linha 5). É o único <script> sem src do arquivo. Depois da E138 a política existe em dois lugares: <meta> e vercel.json.
- **Escopo, fazer:**
  1. Mover o conteúdo de index.html:28-53 para um arquivo em public/ e carregá-lo com <script src> no mesmo ponto do <head>, sem defer nem async.
  2. Retirar 'unsafe-inline' de script-src no <meta> e no vercel.json, mantendo as duas políticas idênticas.
  3. Validar na pré-visualização do Vercel antes do merge: tema escuro e alto contraste sem piscar, e login funcionando.
  4. Pedir aprovação do dono (se um script legítimo for barrado, a tela fica em branco).
- **Escopo, NÃO fazer:** Não mexer em style-src nem nas origens permitidas e não alterar a lógica do script de tema.
- **Arquivos/objetos esperados:** index.html; public/pre-hydration.js (novo; ⚠ confirmar nome); vercel.json
- **Checklist de conclusão:**
  - [ ] `rg -n "script-src[^;]*unsafe-inline" index.html vercel.json` → 0 ocorrências
  - [ ] `rg -n "<script>" index.html` → 0 ocorrências (nenhum script sem src)
  - [ ] Em produção: abrir com tema escuro salvo e fazer login → sem piscar de tema e 0 erro de política no console (captura)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: LB-019, LC-017 → resolvido (E139)
- **Evidência a anexar:** Capturas do console em produção e do tema aplicado na primeira pintura.
- **Rollback:** Reverter a PR e confirmar a nova publicação.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E140. Medir o pacote inicial, carregar gráficos sob demanda e registrar um orçamento

- **Rastreio:** LC-021
- **Onda / ordem:** Onda 5 · depois de E095 · paralelizável com E138, E139, E142 · sequencial com E122, E123, E124, E125, E145 (mesmo arquivo)
- **Objetivo de negócio:** A primeira abertura do sistema fica mais leve no celular e passa a existir um limite registrado para o tamanho do pacote inicial.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** vite.config.ts:18-21 só define chunkSizeWarningLimit 700. A divisão manual de pacotes foi tentada e removida. O pacote inicial foi informado em cerca de 697 kB e não foi medido hoje. 27 arquivos importam recharts. docs/slo.md não tem meta de tamanho e nenhum workflow mede.
- **Escopo, fazer:**
  1. Rodar `npm run build` na main (depois da E095) e registrar o tamanho do arquivo de entrada e os 5 maiores.
  2. ⚠ confirmar na execução quais gráficos entram no pacote inicial e carregar esses sob demanda (lazy e Suspense), sem divisão manual.
  3. Medir de novo e criar em docs/slo.md uma seção de tamanho com o valor medido, a data e o orçamento do pacote inicial.
- **Escopo, NÃO fazer:** Não recriar manualChunks (já piorou a carga) e não criar bloqueio de tamanho no CI sem aprovação do dono.
- **Arquivos/objetos esperados:** docs/slo.md; vite.config.ts; ⚠ confirmar na execução: componentes de gráfico que entram no pacote inicial
- **Checklist de conclusão:**
  - [ ] `npm run build` antes e depois → arquivo de entrada menor ou igual ao de antes; os dois números registrados na PR
  - [ ] `rg -n -i "pacote inicial" docs/slo.md` → seção com valor medido, data e orçamento
  - [ ] `rg -n "manualChunks" vite.config.ts` → 0 ocorrências
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: LC-021 → resolvido (E140)
- **Evidência a anexar:** Tabela antes e depois do build (entrada e 5 maiores arquivos).
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E141. Rodar a prova do contrato de tipos contra o banco oficial

- **Rastreio:** LB-002, HK-026
- **Onda / ordem:** Onda 5 · depois de E002
- **Objetivo de negócio:** O dono passa a saber se o contrato que as telas usam bate com o banco oficial, em vez de descobrir a diferença por erro em produção.
- **Tipo:** verificacao · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D01
- **Contexto mínimo:** .github/workflows/types-sync.yml tem dois jobs. O job drift roda sem credencial. O job banco (a partir de :93) só roda na main e precisa do segredo de conexão; sem ele, o disparo manual falha (:117-123). types.ts declara hoje 127 tabelas, 19 views e 77 funções. Não há registro de execução com o segredo.
- **Escopo, fazer:**
  1. Confirmar pela E002 se o segredo de conexão do job banco existe no GitHub (só a existência, nunca o valor) e se é de leitura.
  2. Com aprovação do dono, disparar o workflow types-sync manualmente na main e aguardar o job banco.
  3. Registrar o resultado: em dia, ou divergente com a PR automation/types-sync aberta pelo próprio workflow.
  4. Se divergir → avisar o dono e registrar cada diferença como item novo; senão → fechar LB-002 e HK-026.
- **Escopo, NÃO fazer:** Não criar nem alterar o segredo, não editar types.ts à mão e não mergear a PR de sincronização nesta etapa.
- **Arquivos/objetos esperados:** Nenhum arquivo alterado (leitura de .github/workflows/types-sync.yml e src/integrations/supabase/types.ts)
- **Checklist de conclusão:**
  - [ ] Execução manual de types-sync na main → job banco com conclusão success, sem o aviso de segredo não definido
  - [ ] Resumo do job banco → texto 'types.ts em dia com o banco oficial.' OU bloco de diferenças; registrar qual dos dois e o link
  - [ ] Acesso de leitura autorizado pelo dono registrado (quem/quando) antes de consultar
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: LB-002, HK-026 → resolvido (E141)
- **Evidência a anexar:** Link da execução e cópia do resumo do job banco.
- **Rollback:** Nada a desfazer (leitura). Se a PR de sincronização abrir, fica aberta para decisão do dono.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E142. Definir o endereço de acesso dos colaboradores

- **Rastreio:** AG-029
- **Onda / ordem:** Onda 5 · paralelizável com E139, E140, E143 · sequencial com E128, E138 (mesmo arquivo)
- **Objetivo de negócio:** O colaborador comum passa a ter um endereço que abre o sistema sem pedir conta da Vercel.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D38
- **Contexto mínimo:** docs/agentes/vercel-deploy.md:10-11 lista só endereços *.vercel.app e registra proteção por login da Vercel ligada, exceto em domínio próprio. ⚠ Não confirmado hoje se segue ligada. O aviso de projeto pausado (:16-21) está desatualizado: a main publica em produção (conferido em 31/12/2026).
- **Escopo, fazer:**
  1. Abrir o endereço de produção em janela anônima e registrar se aparece o login do sistema ou a tela de login da Vercel.
  2. Preparar para o dono as duas opções da decisão D38, com o efeito de cada uma: domínio próprio ou desligar a proteção só em produção.
  3. O dono executa a opção escolhida no painel da Vercel (e no DNS, se for domínio próprio).
  4. Atualizar docs/agentes/vercel-deploy.md: endereço oficial, estado da proteção e retirada do aviso de pausa.
- **Escopo, NÃO fazer:** O agente não altera proteção, domínio nem DNS; só prepara o roteiro e registra o que o dono fez.
- **Arquivos/objetos esperados:** docs/agentes/vercel-deploy.md
- **Checklist de conclusão:**
  - [ ] Janela anônima no endereço escolhido → tela de login do RH360, não a da Vercel (captura com data)
  - [ ] `rg -n "VERCEL PAUSADO" docs/agentes/vercel-deploy.md` → 0 ocorrências, e a tabela traz o endereço oficial
  - [ ] Confirmação do dono registrada na PR, com a opção escolhida
  - [ ] Aprovação humana registrada (quem/quando) antes de alterar
  - [ ] PR mergeada na main, quando houver arquivo alterado (nº registrado)
  - [ ] Inventário atualizado: AG-029 → resolvido (E142)
- **Evidência a anexar:** Captura da janela anônima e texto do dono com a opção escolhida.
- **Rollback:** Dono restaura a configuração anterior registrada; reverter a PR do guia.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E143. Conferir backup diário e recuperação por horário e registrar no runbook

- **Rastreio:** AG-043, AG-045, AG-044
- **Onda / ordem:** Onda 5 · paralelizável com E139, E140, E142
- **Objetivo de negócio:** A empresa passa a saber, com data, se existe cópia diária do banco e se dá para voltar a um horário específico depois de um acidente.
- **Tipo:** operacional · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D40
- **Contexto mínimo:** docs/runbook-restore.md:7-9 afirma backup diário, retenção de 7 dias e recuperação por horário 'se habilitada', sem conferência registrada. O passo 4 (:23-24) manda rodar `bun run test` (o projeto usa npm) e olhar uma tela de auditoria. A seção 3 exige simulação trimestral e não há nenhum registro.
- **Escopo, fazer:**
  1. Preparar o roteiro: o dono abre o painel do Lovable Cloud e confirma backups diários, retenção e se a recuperação por horário está ligada.
  2. Registrar na seção 1 do runbook a linha 'Conferido em <data>' com o que o dono viu.
  3. Reescrever :23-24: `npm run test` e 3 consultas de leitura (total de profiles, última entry_at de time_entries, última climate_surveys).
  4. Seção 3: só simular a restauração se a D40 aprovar e houver projeto de teste; senão, ajustar o texto conforme a decisão.
- **Escopo, NÃO fazer:** Não acionar restauração em produção e não criar projeto de teste sem aprovação expressa do dono.
- **Arquivos/objetos esperados:** docs/runbook-restore.md
- **Checklist de conclusão:**
  - [ ] `rg -n "bun run" docs/runbook-restore.md` → 0 ocorrências
  - [ ] `rg -n "Conferido em" docs/runbook-restore.md` → 1 linha com data, backup diário (sim ou não) e recuperação por horário (sim ou não)
  - [ ] Confirmação do dono registrada na PR
  - [ ] Aprovação humana registrada (quem/quando) antes de executar
  - [ ] Estado anterior ou backup registrado antes de alterar
  - [ ] Inventário atualizado: AG-043, AG-045, AG-044 → resolvido (E143)
- **Evidência a anexar:** Texto do dono com o que viu no painel e a data; diff do runbook.
- **Rollback:** Reverter a PR do runbook; nada foi alterado no painel.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E144. Executar o roteiro de fumaça em produção e o roteiro de duas abas

- **Rastreio:** EA-076, PR-028, AG-047
- **Onda / ordem:** Onda 5 · depois de E142
- **Objetivo de negócio:** O dono recebe, tela a tela, o que funciona e o que quebra no sistema publicado, coisa que nenhum teste automático mostrou até hoje.
- **Tipo:** verificacao · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Não há teste em navegador: package.json não tem playwright nem cypress. docs/qa-cmdk-sync-two-tabs.md tem 6 cenários e os 9 itens do checklist (:132-140) estão em branco. Não existe roteiro de fumaça escrito; as rotas estão em src/App.tsx:94-128.
- **Escopo, fazer:**
  1. Criar docs/qa-fumaca-producao.md com 1 linha por rota de src/App.tsx e as colunas: abriu, erro no console, ação básica, observação.
  2. Com usuários de teste indicados pelo dono, percorrer as rotas no endereço da E142 como colaborador e como admin e preencher a tabela.
  3. Executar os 6 cenários de duas abas e marcar os 9 itens do checklist com resultado e data.
  4. Para cada falha → registrar item novo com rota e evidência; sem falha → fechar EA-076, PR-028 e AG-047.
- **Escopo, NÃO fazer:** Não corrigir nada nesta etapa, não usar conta de pessoa real e não gravar dado pessoal nas capturas.
- **Arquivos/objetos esperados:** docs/qa-fumaca-producao.md (novo); docs/qa-cmdk-sync-two-tabs.md
- **Checklist de conclusão:**
  - [ ] `rg -n "^- \[ \]" docs/qa-cmdk-sync-two-tabs.md` → 0 ocorrências (cada item marcado ou anotado como falha)
  - [ ] docs/qa-fumaca-producao.md → 1 linha por rota sem parâmetro de src/App.tsx, todas com resultado e data
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: EA-076, PR-028, AG-047 → resolvido (E144)
- **Evidência a anexar:** Os dois documentos preenchidos e as capturas das telas com falha.
- **Rollback:** Reverter a PR dos documentos (nenhuma mudança de sistema).
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E145. Verificação da Onda 5

- **Rastreio:** EA-024, EA-051, TS-038, LC-003
- **Onda / ordem:** Onda 5 · depois de E116, E118, E122, E124, E131, E134, E138, E144 · sequencial com E125, E140 (mesmo arquivo)
- **Objetivo de negócio:** O dono confirma que a esteira de qualidade agora barra erro de verdade e que as proteções da onda estão ativas em produção.
- **Tipo:** verificacao · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha a Onda 5. Ponto de partida: o passo da suíte em regressions.yml:67-84 termina em `|| true`; a meta de zero vulnerabilidade crítica ou alta de docs/slo.md está violada (20 medidas em 01/01/2027); só existe 1 teste de regra de acesso; a política de segurança não vai por cabeçalho.
- **Escopo, fazer:**
  1. Abrir PR de teste com 1 asserção falsa em src/test/regressions, confirmar que o workflow de regressões fica vermelho e fechar a PR sem merge.
  2. Rodar `npm audit --omit=dev` na main e registrar o total por severidade.
  3. Conferir a última execução do job de banco descartável na main e o cabeçalho de segurança na resposta de produção.
  4. Se tudo passar → liberar a Onda 6; se algo falhar → reabrir a etapa de origem (E116, E124, E131 ou E138) com a evidência.
- **Escopo, NÃO fazer:** Não mergear a PR de teste e não corrigir falha aqui; a correção volta para a etapa de origem.
- **Arquivos/objetos esperados:** Nenhum arquivo alterado (leitura de .github/workflows/regressions.yml e docs/slo.md)
- **Checklist de conclusão:**
  - [ ] PR de teste com falha proposital → check de regressões com conclusão failure nas duas versões de Node (link registrado)
  - [ ] `npm audit --omit=dev` na main → 0 crítica e 0 alta (saída registrada)
  - [ ] `curl -sI <endereço de produção>` → cabeçalho content-security-policy com frame-ancestors; job de banco descartável verde na main
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: EA-024, EA-051, TS-038, LC-003 → em andamento
- **Evidência a anexar:** Links da PR de teste reprovada e do job de banco; saídas do npm audit e do curl.
- **Rollback:** Nada a desfazer; fechar a PR de teste e apagar a branch dela.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
