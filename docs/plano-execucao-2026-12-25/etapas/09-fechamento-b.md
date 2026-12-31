# Fechamento: etapas E196 a E200

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da fase: Corrigir os documentos de estado, reconciliar o inventário e medir de novo só o que foi tocado.

### E196. Atualizar o retrato do banco declarado com os números de depois do plano

- **Rastreio:** DB-002, VB-002, VB-004
- **Onda / ordem:** Fechamento · depois de E189 · paralelizável com E194, E195, E198
- **Objetivo de negócio:** O retrato do banco no repositório passa a mostrar os números de depois do plano, e não os de agosto.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** docs/estado/07 (:20-41) descreve 164 migrations, 121 tabelas, 87 funções, 5 agendamentos e 13 enums. Em 31/12/2026 a main tinha 174 migrations, 127 tabelas, 96 funções, 6 agendamentos e 16 enums. O doc 11 mediu 49 funções sem permissão de execução para usuário logado, 23 delas chamadas pelas telas.
- **Escopo, fazer:**
  1. Refazer as contagens com os comandos dos checks sobre a main do dia, depois da E189.
  2. Acrescentar ao docs/estado/07 um adendo datado com os números novos e a lista das migrations criadas desde 16/08/2026. Não mexer na tabela antiga.
  3. Repetir a medição de permissões do doc 11 (funções sem EXECUTE e quantas as telas chamam) e registrar o número novo em adendo no doc 11.
  4. Registrar no adendo o estado dos 2 agendamentos corrigidos: repositório certo desde a PR #70 e produção conforme a E074.
- **Escopo, NÃO fazer:** Não reescrever os documentos 07 e 11. O retrato antigo fica; entra só o adendo datado.
- **Arquivos/objetos esperados:** docs/estado/07-banco-de-dados-declarado.md; docs/estado/11-verificacao-banco.md; supabase/migrations/ (leitura)
- **Checklist de conclusão:**
  - [ ] `ls supabase/migrations | wc -l` e `rg -o "cron\.schedule" -I supabase/migrations | wc -l` → iguais aos números do adendo
  - [ ] `rg -oi "create table (if not exists )?(public\.)?(\w+)" -r '$3' -I supabase/migrations | sort -u | wc -l` → igual ao número de tabelas do adendo
  - [ ] `rg -c -i "adendo" docs/estado/07-banco-de-dados-declarado.md docs/estado/11-verificacao-banco.md` → 1 ou mais em cada
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: DB-002, VB-002, VB-004 → em andamento
- **Evidência a anexar:** Saída dos comandos de contagem, o adendo e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E197. Reconciliar o inventário: todo ID aberto vira resolvido, bloqueado ou descartado com motivo

- **Rastreio:** EA-096, TS-007, DB-009
- **Onda / ordem:** Fechamento · depois de E191, E192, E194, E195
- **Objetivo de negócio:** Nenhum item do inventário fica sem destino: cada um termina resolvido, bloqueado ou descartado, com o motivo escrito.
- **Tipo:** verificacao · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O plano publicado em docs/plano-execucao-2026-12-25/ traz o inventário com um ID por lacuna, a matriz de rastreabilidade (ID para etapa) e o CSV das 200 etapas. Três itens pedem atenção: EA-096 (roteiro de Engajamento), TS-007 (hooks sem teste) e DB-009 (objetos criados direto no banco, só verificável com leitura de produção).
- **Escopo, fazer:**
  1. Percorrer matriz_rastreabilidade.md linha a linha e dar o estado final de cada ID: resolvido (etapa e PR), bloqueado (decisão) ou descartado (motivo).
  2. Atualizar a coluna de estado do plano_200_etapas.csv e de cada arquivo em etapas/. ⚠ Confirmar o nome da coluna no cabeçalho do CSV.
  3. DB-009: resolvido só se a E005 comparou o banco com as migrations; sem acesso de leitura, fica bloqueado pela D01.
  4. Fluxo: ID sem estado ou resolvido sem prova → voltar à etapa de origem; tudo fechado → seguir para E198 e E199.
- **Escopo, NÃO fazer:** Não marcar como resolvido sem PR mergeada ou evidência registrada, e não apagar linha do inventário.
- **Arquivos/objetos esperados:** docs/plano-execucao-2026-12-25/matriz_rastreabilidade.md; docs/plano-execucao-2026-12-25/plano_200_etapas.csv; docs/plano-execucao-2026-12-25/PLANO_200_ETAPAS.md; docs/plano-execucao-2026-12-25/etapas/
- **Checklist de conclusão:**
  - [ ] Contagem de IDs na matriz_rastreabilidade.md com estado vazio ou aberto → 0
  - [ ] Contagem de linhas do plano_200_etapas.csv (sem o cabeçalho) → 200, todas com estado preenchido
  - [ ] Para 10 IDs resolvidos sorteados: a PR citada existe e está mergeada → 10 de 10
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: DB-009 → resolvido (E197)
- **Evidência a anexar:** Matriz e CSV atualizados, a amostra de 10 IDs conferidos e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E198. Emitir o relatório final de cobertura do plano

- **Rastreio:** EA-087, EA-093
- **Onda / ordem:** Fechamento · depois de E197 · paralelizável com E196 · sequencial com E199 (mesmo arquivo)
- **Objetivo de negócio:** O dono recebe um relatório curto que diz, onda por onda, o que foi feito, o que ficou parado e por quê.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Depois da reconciliação (E197), a matriz e o CSV em docs/plano-execucao-2026-12-25/ têm o estado final de cada ID e de cada etapa. Dois temas atravessam ondas e precisam de resumo próprio: a documentação sincronizada (EA-087) e o destino da automação (EA-093).
- **Escopo, fazer:**
  1. Criar RELATORIO_FINAL.md (nome sugerido) na pasta do plano, com 1 tabela por onda: etapas concluídas, bloqueadas e revertidas, e IDs fechados.
  2. Acrescentar tabela com 1 linha por decisão, de D01 a D47: respondida (com data) ou pendente, e as etapas que cada pendente segura.
  3. Fechar com 2 parágrafos: documentação (o que foi alinhado nas etapas E177 a E182) e automação (o que roda em produção, com a prova da E074).
  4. Todo número do relatório sai do CSV ou da matriz. Não digitar número de memória.
- **Escopo, NÃO fazer:** Não incluir segredo, endereço de e-mail nem nome de pessoa. Não detalhar falha de segurança além do que o plano já publica.
- **Arquivos/objetos esperados:** docs/plano-execucao-2026-12-25/RELATORIO_FINAL.md (novo, nome sugerido); docs/plano-execucao-2026-12-25/plano_200_etapas.csv (leitura); docs/plano-execucao-2026-12-25/matriz_rastreabilidade.md (leitura)
- **Checklist de conclusão:**
  - [ ] Soma de concluídas, bloqueadas, revertidas e não iniciadas das tabelas do relatório → 200
  - [ ] `rg -c "^\| ?D[0-9]{2}" docs/plano-execucao-2026-12-25/RELATORIO_FINAL.md` → 47
  - [ ] Total de IDs fechados no relatório → igual à contagem de resolvidos na matriz_rastreabilidade.md
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: EA-087, EA-093 → em andamento
- **Evidência a anexar:** O relatório, o comando usado para cada total e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E199. Reauditar só os itens tocados pelo plano

- **Rastreio:** EA-002, EA-093, EA-024, TS-038
- **Onda / ordem:** Fechamento · depois de E197 · sequencial com E198 (mesmo arquivo)
- **Objetivo de negócio:** Os pontos mais críticos mexidos pelo plano são medidos de novo, do mesmo jeito da auditoria, para confirmar que a correção vale em produção.
- **Tipo:** verificacao · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A auditoria mediu cinco pontos que o plano tocou: permissão de execução das funções que as regras de acesso usam (EA-002), automação agendada (EA-093), suíte de regressão que nunca reprova por terminar em || true (regressions.yml:84), testes de permissão com 1 arquivo em src/test/rls e dependências vulneráveis.
- **Escopo, fazer:**
  1. Banco, só leitura e com a D01: has_function_privilege de authenticated nas funções de EA-002; agendamentos e últimas execuções, sem texto de comando.
  2. Repositório: conferir o fim do passo da suíte em regressions.yml (:84), contar arquivos em src/test/rls e rodar `npm audit --omit=dev`.
  3. Registrar cada medição ao lado do valor da auditoria e do valor esperado pelo plano.
  4. Fluxo: medição fora do esperado → reabrir a etapa de origem e marcar o ID como não resolvido na matriz; tudo dentro → seguir para a E200.
- **Escopo, NÃO fazer:** Não corrigir nada nesta etapa e não registrar valor de segredo nem dado pessoal lido do banco.
- **Arquivos/objetos esperados:** .github/workflows/regressions.yml (leitura); src/test/rls/ (leitura); package.json (leitura); docs/plano-execucao-2026-12-25/matriz_rastreabilidade.md
- **Checklist de conclusão:**
  - [ ] Em produção: `SELECT count(*) FROM pg_proc WHERE proname IN (<as 5 funções do item EA-002>) AND NOT has_function_privilege('authenticated', oid, 'EXECUTE')` → 0
  - [ ] `rg -c "vitest-stderr.log \|\| true" .github/workflows/regressions.yml` → 0 ocorrências, ou o motivo registrado pela etapa de CI que manteve
  - [ ] `npm audit --omit=dev --json` → 0 críticas e 0 altas, ou o número aceito na E124
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: EA-002, EA-093, EA-024, TS-038 → em andamento
- **Evidência a anexar:** Tabela com medição da auditoria, esperado e medido hoje para os 5 pontos, com a saída de cada comando.
- **Rollback:** Não se aplica: etapa só de leitura.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E200. Publicar a nova versão do documento de estado apontando para o plano executado

- **Rastreio:** EA-096, RM-036
- **Onda / ordem:** Fechamento · depois de E199, E198 · paralelizável com E196
- **Objetivo de negócio:** Quem abrir o documento de estado vê primeiro o que mudou desde a auditoria e onde está a prova: o plano executado e o relatório final.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** ESTADO_ATUAL.md abre dizendo que é a auditoria de 16/08/2026 sobre o commit 14ef1b9 (:3-10) e não cita o plano. O roteiro de Engajamento que ele trata como hipótese (.lovable/plan.md) tem o estado real registrado no documento criado na E183.
- **Escopo, fazer:**
  1. No topo de ESTADO_ATUAL.md, bloco datado: estado depois do plano, com link para a pasta docs/plano-execucao-2026-12-25/ e para o relatório final.
  2. No bloco: quantos IDs foram resolvidos, bloqueados e descartados (números da E198) e o resultado da reauditoria (E199).
  3. Apontar o documento do roteiro de Engajamento (E183) como fonte do estado de cada etapa A a H.
  4. Manter o corpo da auditoria como está. Conferir que cada link do bloco abre um arquivo que existe.
- **Escopo, NÃO fazer:** Não reescrever a auditoria de 16/08/2026 e não declarar concluído o que a E199 mediu como fora do esperado.
- **Arquivos/objetos esperados:** ESTADO_ATUAL.md; docs/plano-execucao-2026-12-25/PLANO_200_ETAPAS.md (leitura); docs/plano-execucao-2026-12-25/RELATORIO_FINAL.md (leitura, nome a confirmar); docs/estado/roteiro-engajamento-estado.md (leitura, nome a confirmar)
- **Checklist de conclusão:**
  - [ ] `rg -c "plano-execucao-2026-12-25" ESTADO_ATUAL.md` → 2 ou mais
  - [ ] `test -f docs/plano-execucao-2026-12-25/PLANO_200_ETAPAS.md && echo ok` → ok, e o mesmo para cada arquivo citado no bloco
  - [ ] `git diff origin/main -- ESTADO_ATUAL.md | rg "^-[^-]"` na branch da PR → saída vazia (só linhas acrescentadas)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: EA-096, RM-036 → em andamento
- **Evidência a anexar:** Diff de ESTADO_ATUAL.md (só acréscimo) e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
