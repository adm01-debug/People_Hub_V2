# Onda 4: etapas E109 a E115

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 4: Decidir cada peça construída e não ligada: ligar as baratas, remover as sem uso.

### E109. Limpar o temporizador do anúncio de sucesso ao sair da tela

- **Rastreio:** UI-003
- **Onda / ordem:** Onda 4 · paralelizável com E107, E108, E110
- **Objetivo de negócio:** O anúncio de sucesso para leitor de tela deixa de disparar depois que a pessoa já saiu da tela.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Em `src/components/a11y/LiveAnnouncer.tsx:86`, o `setTimeout` do atraso de `announceSuccess` não é guardado. A limpeza das linhas 65-70 só cancela `politeTimer` e `assertiveTimer`. Se o componente sair antes do atraso, o anúncio ainda tenta atualizar a tela.
- **Escopo, fazer:**
  1. Guardar os ids dos `setTimeout` de `announceSuccess` numa `ref` (pode haver mais de um anúncio pendente).
  2. Cancelar os pendentes no retorno do `useEffect` de limpeza (:65-70).
  3. Acrescentar teste: chamar `announceSuccess`, desmontar antes do prazo, avançar o relógio e verificar que nada é anunciado.
- **Escopo, NÃO fazer:** Não mudar o atraso padrão de 120 ms, o caso de atraso 0 nem a assinatura de `announceSuccess`.
- **Arquivos/objetos esperados:** src/components/a11y/LiveAnnouncer.tsx; src/test/a11y/live-announcer.test.tsx
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/test/a11y/live-announcer.test.tsx src/test/regressions/announce-success-delay-param.test.tsx` → passa, com o caso novo de desmontagem
  - [ ] `rg -c "clearTimeout" src/components/a11y/LiveAnnouncer.tsx` → 5 ou mais (hoje são 4)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: UI-003 → resolvido (E109)
- **Evidência a anexar:** Saída dos testes com o caso novo.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E110. Usar uma única função para montar o conteúdo assinado do espelho de ponto

- **Rastreio:** AP-031
- **Onda / ordem:** Onda 4 · paralelizável com E108, E109, E112
- **Objetivo de negócio:** O espelho de ponto assinado e o verificador passam a usar a mesma regra, sem risco de um espelho válido ser recusado por descuido.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O conteúdo que gera o hash do espelho é montado duas vezes com o mesmo `JSON.stringify({userId, period, entries})`: `SignedMirrorCard.tsx:147-151` (emissão) e `MirrorVerifierCard.tsx:85-89` (verificação). Cada arquivo também tem sua cópia de `sha256Hex` (:38 e :32). Se uma cópia mudar, os PDFs já emitidos deixam de validar.
- **Escopo, fazer:**
  1. Antes de mexer, calcular com o código atual o texto canônico e o hash de um conjunto fixo de marcações e guardar os valores para o teste.
  2. Criar em `src/lib/ponto/` um módulo com a montagem do conteúdo canônico e `sha256Hex`, copiando o formato atual sem nenhuma mudança.
  3. Trocar os dois cartões para usar o módulo e apagar as cópias locais.
  4. Criar o teste que compara o texto e o hash com os valores guardados.
- **Escopo, NÃO fazer:** Não mudar ordem de chaves, nomes de campo, formato do período nem o algoritmo: qualquer mudança invalida os espelhos já emitidos.
- **Arquivos/objetos esperados:** src/lib/ponto/mirrorCanonical.ts (novo); src/lib/ponto/__tests__/mirrorCanonical.test.ts (novo); src/components/ponto/SignedMirrorCard.tsx; src/components/ponto/MirrorVerifierCard.tsx
- **Checklist de conclusão:**
  - [ ] `rg -n "async function sha256Hex|JSON\.stringify" src/components/ponto/SignedMirrorCard.tsx src/components/ponto/MirrorVerifierCard.tsx` → 0 ocorrências
  - [ ] `npx vitest run src/lib/ponto/__tests__/mirrorCanonical.test.ts` → passa
  - [ ] Em produção: um espelho emitido antes da mudança valida no verificador, e um emitido depois também (evidência: duas capturas)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: AP-031 → resolvido (E110)
- **Evidência a anexar:** Saída do teste e as duas capturas do verificador.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E111. Usar uma única função para a consolidação mensal do ponto

- **Rastreio:** AP-032
- **Onda / ordem:** Onda 4 · depois de E110 · paralelizável com E109, E112, E113
- **Objetivo de negócio:** O relatório mensal e o espelho assinado do ponto passam a sair da mesma conta, sem risco de mostrarem totais diferentes.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `MonthlyReportCard.tsx:53-125` e `SignedMirrorCard.tsx:62-143` buscam as mesmas marcações, ausências e feriados, e cada um percorre o mês no próprio componente (mapas de ausência e de feriado, meta do dia, totais). Em comum só usam `todaysWorkedMinutes`. Correção feita em um não chega ao outro.
- **Escopo, fazer:**
  1. Antes de mexer, gravar em teste o resultado atual dos dois cartões para um mês de exemplo com feriado, ausência e fim de semana.
  2. Extrair para `src/lib/ponto/` uma função pura: recebe marcações, ausências, feriados, meta diária e data de referência; devolve dias e totais.
  3. Fazer os dois cartões usarem a função; cada um continua formatando a própria saída (CSV e PDF).
  4. Se os dois cartões divergirem hoje no mesmo mês, registrar a diferença e perguntar ao dono qual vale antes de unificar.
- **Escopo, NÃO fazer:** Não mudar colunas do CSV, layout do PDF nem o conteúdo assinado tratado na E110.
- **Arquivos/objetos esperados:** src/lib/ponto/monthlyConsolidation.ts (novo); src/lib/ponto/__tests__/monthlyConsolidation.test.ts (novo); src/components/ponto/MonthlyReportCard.tsx; src/components/ponto/SignedMirrorCard.tsx
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/lib/ponto/__tests__/monthlyConsolidation.test.ts` → passa, com os valores gravados antes da extração
  - [ ] `rg -n "absenceByDate|holidayByDate" src/components/ponto/MonthlyReportCard.tsx src/components/ponto/SignedMirrorCard.tsx` → 0 ocorrências
  - [ ] Em produção: CSV mensal e espelho do mesmo mês mostram o mesmo total trabalhado e a mesma meta (evidência: os dois arquivos)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: AP-032 → resolvido (E111)
- **Evidência a anexar:** Saída do teste e os dois arquivos gerados em produção.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E112. Marcar sozinho, no checklist de tempo real, os passos que só conferem estado de canal

- **Rastreio:** AP-036
- **Onda / ordem:** Onda 4 · paralelizável com E110, E111, E113
- **Objetivo de negócio:** O administrador vê o passo de conexão do checklist de tempo real marcado pelo próprio sistema, em vez de marcar tudo à mão.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/components/status/RealtimeTestChecklist.tsx` tem 8 passos marcados à mão e guardados no navegador (:8). `src/pages/Status.tsx:13` já lê os canais com `useRealtimeMonitor`, mas monta o checklist (:33) sem passar nada. Só o passo `login` depende apenas do estado dos canais (ao menos 1 canal inscrito).
- **Escopo, fazer:**
  1. Passar `channels` de `Status.tsx` para `RealtimeTestChecklist` por prop.
  2. Marcar sozinho o passo `login` quando houver ao menos 1 canal inscrito; ⚠ confirmar na execução se `log-baseline` e `reconnect` (:36-69) também cabem.
  3. Mostrar nesses passos um selo de conferido pelo sistema e não deixar o clique desmarcá-los; os demais continuam manuais.
  4. Testar o componente com canais simulados: sem canal inscrito o passo fica aberto; com 1 inscrito fica marcado.
- **Escopo, NÃO fazer:** Não gravar o progresso em banco nem alterar `useRealtimeMonitor`.
- **Arquivos/objetos esperados:** src/components/status/RealtimeTestChecklist.tsx; src/pages/Status.tsx; src/components/status/RealtimeTestChecklist.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg -n "<RealtimeTestChecklist channels=" src/pages/Status.tsx` → 1 ocorrência
  - [ ] `npx vitest run src/components/status` → passa
  - [ ] Em produção (admin): abrir /realtime-status com canal conectado → passo Login bem-sucedido já aparece marcado (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: AP-036 → resolvido (E112)
- **Evidência a anexar:** Saída do teste e captura de /realtime-status.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E113. Derivar a janela das regras de compensação do prazo configurado

- **Rastreio:** AP-023
- **Onda / ordem:** Onda 4 · paralelizável com E111, E112, E114
- **Objetivo de negócio:** Quem tem prazo de compensação maior que seis meses passa a ter os feriados de todo o período considerados no saldo.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/components/ponto/CompensationRulesCard.tsx:31` busca feriados dos últimos 6 meses fixos, mas a janela de compensação vem da configuração (`compensationWindowDays`, padrão 180, :38). Com prazo configurado acima de 6 meses, parte do período é calculada sem feriados.
- **Escopo, fazer:**
  1. Calcular `fromISO` a partir de `config?.compensationWindowDays` (padrão 180), em meses arredondados para cima, com mínimo de 6.
  2. Extrair o cálculo da data inicial para função pura em `src/lib/ponto/compensation.ts` e testar com 90, 180 e 365 dias.
  3. Manter `toISO` e o resto do cartão como estão.
- **Escopo, NÃO fazer:** Não alterar as regras de compensação, a quantidade de marcações recebidas pelo cartão nem `computeHoursBank`.
- **Arquivos/objetos esperados:** src/components/ponto/CompensationRulesCard.tsx; src/lib/ponto/compensation.ts; src/lib/ponto/__tests__/compensation.test.ts
- **Checklist de conclusão:**
  - [ ] `rg -n "getMonth\(\) - 6" src/components/ponto/CompensationRulesCard.tsx` → 0 ocorrências
  - [ ] `npx vitest run src/lib/ponto/__tests__/compensation.test.ts` → passa, com os casos de 90, 180 e 365 dias
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: AP-023 → resolvido (E113)
- **Evidência a anexar:** Saída da busca e do teste.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E114. Marcar um único item ativo no menu lateral em Configurações

- **Rastreio:** UI-007
- **Onda / ordem:** Onda 4 · depois de E101 · paralelizável com E111, E112, E113
- **Objetivo de negócio:** Em Configurações, o menu lateral destaca só a página em que a pessoa está, inclusive para quem usa leitor de tela.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/components/layout/AppSidebar.tsx:186-189` marca como ativo todo item cujo caminho é prefixo da URL. Em `/configuracoes/favoritos`, os itens Favoritos (:130) e Configurações (:132) recebem `aria-current` e realce juntos (:255, :308). A PR #87 altera o mesmo arquivo; por isso esta etapa vem depois da E101.
- **Escopo, fazer:**
  1. Trocar `isActive` para marcar só o item de caminho mais longo que casa com a URL (igual, ou prefixo seguido de `/`), mantendo a regra de `/`.
  2. Acrescentar casos em `AppSidebar.test.tsx`: em `/configuracoes/favoritos` só Favoritos tem `aria-current`; em `/configuracoes` só Configurações.
- **Escopo, NÃO fazer:** Não mudar itens, rótulos, ordem nem estilos do menu.
- **Arquivos/objetos esperados:** src/components/layout/AppSidebar.tsx; src/components/layout/AppSidebar.test.tsx
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/components/layout/AppSidebar.test.tsx` → passa, com os dois casos novos
  - [ ] Em produção: abrir /configuracoes/favoritos → exatamente 1 item do menu lateral com `aria-current="page"` (evidência: captura do inspetor)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: UI-007 → resolvido (E114)
- **Evidência a anexar:** Saída do teste e captura do inspetor em produção.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E115. Verificação da Onda 4

- **Rastreio:** EA-055, EA-058, EA-061, HK-016
- **Onda / ordem:** Onda 4 · depois de E093, E095, E101, E100, E103, E111
- **Objetivo de negócio:** O dono recebe a prova de que a limpeza da Onda 4 não quebrou nada e de que o cancelamento de ausência funciona.
- **Tipo:** verificacao · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha a Onda 4 (E093 a E114). No início da onda a main tinha `src/schemas/`, 10 dependências sem uso, o provedor de tradução montado e o cancelamento de ausência sem tela. Esta etapa só lê e registra.
- **Escopo, fazer:**
  1. Na main atualizada, rodar `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test` e `npm run build`; registrar o tamanho de `dist/assets`.
  2. Conferir que cada etapa de E093 a E114 está mergeada, cancelada por decisão ou adiada com motivo, e que o inventário reflete isso.
  3. Em produção, com usuário de teste: criar e cancelar um pedido em /ausencias (se D29 = ligar) e conferir a rede da página inicial.
  4. Se tudo passar → seguir para a Onda 5 (E116); se algo falhar → abrir correção na etapa de origem e repetir esta verificação.
- **Escopo, NÃO fazer:** Não corrigir nada dentro desta etapa: falha encontrada volta para a etapa de origem.
- **Arquivos/objetos esperados:** nenhum (somente leitura)
- **Checklist de conclusão:**
  - [ ] `test -e src/schemas` → código 1; `rg -n "embla-carousel|input-otp" package.json` → 0 ocorrências
  - [ ] `npm run test && npm run build` → sem erro; tamanho total de `dist/assets` registrado ao lado do valor medido na E095
  - [ ] Em produção, se D29 = ligar: pedido criado em /ausencias aparece como cancelado após o clique em Cancelar (evidência: captura de tela)
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: EA-055, EA-058, EA-061, HK-016 → em andamento
- **Evidência a anexar:** Tabela etapa × PR × estado, tamanhos do pacote e capturas de produção.
- **Rollback:** Não se aplica: a etapa não altera nada.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
