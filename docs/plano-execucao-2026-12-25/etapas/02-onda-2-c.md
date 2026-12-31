# Onda 2: etapas E049 a E056

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 2: Tirar das telas a informação que não é verdadeira e o erro que hoje aparece como lista vazia ou zero.

### E049. Corrigir três textos fixos: versão no 404, legenda de treinamento e limite de fixados

- **Rastreio:** PR-017, PR-018, UI-014
- **Onda / ordem:** Onda 2 · paralelizável com E047, E048, E050 · sequencial com E035 (mesmo arquivo)
- **Objetivo de negócio:** Três textos deixam de afirmar coisas falsas: a versão no 404, a legenda dos treinamentos no Dashboard e o limite de fixados na ajuda.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: NotFound.tsx:40 mostra 'RH360 Enterprise · v2.7' e o package.json:4 diz 0.0.0; Dashboard.tsx:89 põe 'Treinamento Interno' em todo item; KeyboardShortcutsDialog.tsx:115 cita 'limite de 10 fixados', mas o limite é configurável (usePinnedLimit). Sem PR aberta.
- **Escopo, fazer:**
  1. NotFound.tsx:40: deixar só 'RH360 Enterprise', sem número de versão.
  2. Dashboard.tsx:89: remover a description fixa; tornar description opcional em FeatureCardItem (FeatureCard.tsx:14) e não renderizar vazia (:126).
  3. KeyboardShortcutsDialog.tsx:115: trocar por 'quando o limite de fixados é atingido', sem número.
- **Escopo, NÃO fazer:** Não criar variável de versão no build nem mudar o limite de fixados.
- **Arquivos/objetos esperados:** src/pages/NotFound.tsx; src/pages/Dashboard.tsx; src/components/dashboard/FeatureCard.tsx; src/components/layout/KeyboardShortcutsDialog.tsx
- **Checklist de conclusão:**
  - [ ] `rg -n "v2\.7|Treinamento Interno|limite de 10 fixados" src --glob '!*.test.*'` → 0 ocorrências
  - [ ] Em produção: abrir um endereço inexistente → rodapé sem número de versão (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: PR-017, PR-018, UI-014 → resolvido (E049)
- **Evidência a anexar:** Saída do rg; captura da página 404.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E050. Corrigir os textos fixos das telas de Auditoria (agenda dos jobs e limite de notificações)

- **Rastreio:** AP-018, AP-009, AP-005
- **Onda / ordem:** Onda 2 · paralelizável com E048, E049, E052 · sequencial com E040 (mesmo arquivo)
- **Objetivo de negócio:** As telas de Auditoria deixam de afirmar horários e limites que podem não ser os reais.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: CleanupRecentDurationCard.tsx:166 diz 'O cron roda a cada 5 min' e nenhuma migration agenda a cada 5 min; AnalyzeHotTablesCard.tsx:117 mostra 'domingos 03:15 UTC' fixo e ignora job.schedule do payload; RateLimitHitsTab.tsx:147 e :218 repetem o 20 literal. Sem PR aberta.
- **Escopo, fazer:**
  1. AnalyzeHotTablesCard.tsx:117: mostrar job.schedule (expressão do agendamento vinda de useCronJobs) no lugar de 'domingos 03:15 UTC'.
  2. CleanupRecentDurationCard.tsx:166: tirar o '5 min' do texto ('O cron roda periodicamente'), sem criar chamada de rede nova.
  3. RateLimitHitsTab.tsx: criar uma constante única para o limite (20) usada em :147 e :218, com comentário apontando a função SQL notify_user.
  4. Ajustar src/test/regressions/analyze-hot-tables-card.test.tsx para conferir que o schedule do payload ('15 3 * * 0') aparece.
- **Escopo, NÃO fazer:** Não criar nem alterar agendamento no banco e não mudar o limite real de notificações.
- **Arquivos/objetos esperados:** src/components/audit/AnalyzeHotTablesCard.tsx; src/components/audit/CleanupRecentDurationCard.tsx; src/components/audit/RateLimitHitsTab.tsx; src/test/regressions/analyze-hot-tables-card.test.tsx
- **Checklist de conclusão:**
  - [ ] `rg -n "a cada 5 min|domingos 03:15" src/components/audit` → 0 ocorrências
  - [ ] `rg -n "20 notificações" src/components/audit/RateLimitHitsTab.tsx` → 0 ocorrências (o texto passa a usar a constante)
  - [ ] `npx vitest run src/test/regressions/analyze-hot-tables-card.test.tsx` → passa
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: AP-018, AP-009 → resolvido (E050)
- **Evidência a anexar:** Saída dos dois rg e do teste.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E051. Permitir escolher a janela das execuções de jobs

- **Rastreio:** AP-004
- **Onda / ordem:** Onda 2 · depois de E050 · paralelizável com E049, E052, E053
- **Objetivo de negócio:** O administrador pode olhar as execuções de jobs da última hora, das últimas 6 horas ou do último dia.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: CronRunsTab.tsx:39 chama useCronRuns({ minutes: 60 }) e :149 escreve 'Últimos 60 min'; o hook já aceita minutes (useCronRuns.ts:16-17) e a RPC get_cron_run_details limita o valor a 1440 (migration 20260421194143:25). Depende da E050 (mesmas telas). Sem PR aberta.
- **Escopo, fazer:**
  1. Em CronRunsTab, guardar minutes em estado (padrão 60) e passar ao hook.
  2. Acrescentar um seletor com 60 min, 6 h e 24 h (NativeSelect de @/components/ui/native-select) ao lado do botão Atualizar.
  3. Derivar o texto da descrição (:149) do valor escolhido.
  4. Criar teste: escolher 24 h → a RPC get_cron_run_details é chamada com _minutes 1440 e o texto muda.
- **Escopo, NÃO fazer:** Não alterar a RPC nem criar migration; não mexer no destaque por runid.
- **Arquivos/objetos esperados:** src/components/audit/CronRunsTab.tsx; src/test/regressions/cron-runs-window.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg -n "minutes: 60|Últimos 60 min" src/components/audit/CronRunsTab.tsx` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/cron-runs-window.test.tsx` → passa
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: AP-004 → resolvido (E051)
- **Evidência a anexar:** Saída do rg e do teste.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E052. Completar os nomes das páginas nos breadcrumbs

- **Rastreio:** UI-006
- **Onda / ordem:** Onda 2 · paralelizável com E050, E051, E053
- **Objetivo de negócio:** O caminho no topo da tela passa a mostrar o nome certo de cada página, com acento e sem hífen.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: o labelMap de AppHeader.tsx:47-63 cobre 15 segmentos; os demais caem no fallback de :71 e aparecem como 'Ausencias', 'Meu-perfil', 'Plano-carreira', 'Sucessao'. As rotas estão em App.tsx:94-127. Sem PR aberta.
- **Escopo, fazer:**
  1. Listar os segmentos das rotas de App.tsx:94-127 que não estão no labelMap (ausencias, ponto, meu-perfil, plano-carreira, sucessao e outros).
  2. Acrescentar o rótulo em português de cada um, incluindo admin, integracoes, feature-flags, organizacao, visao-geral, employee, ajuda e demo.
  3. Criar teste: o cabeçalho em /plano-carreira mostra 'Plano de Carreira' e em /ausencias mostra 'Ausências'.
- **Escopo, NÃO fazer:** Não mudar rotas, o componente de breadcrumb nem a regra que pula identificadores.
- **Arquivos/objetos esperados:** src/components/layout/AppHeader.tsx; src/test/regressions/breadcrumb-labels.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/test/regressions/breadcrumb-labels.test.tsx` → passa
  - [ ] Em produção: abrir /plano-carreira e /ausencias → o caminho mostra 'Plano de Carreira' e 'Ausências' (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: UI-006 → resolvido (E052)
- **Evidência a anexar:** Saída do teste; captura do cabeçalho nas duas telas.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E053. Fazer os avisos (toasts) acompanharem o tema escolhido

- **Rastreio:** UI-005
- **Onda / ordem:** Onda 2 · paralelizável com E051, E052, E054
- **Objetivo de negócio:** Os avisos que aparecem no canto da tela passam a seguir o tema claro ou escuro escolhido pela pessoa.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: sonner.tsx:2,8 lê o tema de next-themes, biblioteca cujo provedor o app não monta; o valor cai sempre em 'system'. O tema real vem do ThemeProvider de @/hooks/useTheme (App.tsx:82) e é lido com useTheme de @/hooks/useThemeContext. next-themes só aparece aí e no package.json:70.
- **Escopo, fazer:**
  1. Em sonner.tsx, trocar o import de next-themes por useTheme de @/hooks/useThemeContext e passar resolvedTheme ao componente Sonner.
  2. Remover next-themes do package.json e atualizar o package-lock.json com npm install.
  3. Dizer na descrição da PR que a dependência next-themes foi removida.
  4. Criar teste: com tema escuro escolhido e sistema em claro, o Toaster recebe theme 'dark'.
- **Escopo, NÃO fazer:** Não mexer nos toasts do Radix (ui/toaster) nem no modo de alto contraste.
- **Arquivos/objetos esperados:** src/components/ui/sonner.tsx; package.json; package-lock.json; src/test/regressions/sonner-theme.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg -n "next-themes" src package.json package-lock.json` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/sonner-theme.test.tsx` → passa
  - [ ] Em produção: escolher tema escuro com o sistema em claro e disparar um aviso → o aviso sai escuro (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: UI-005 → resolvido (E053)
- **Evidência a anexar:** Saída do rg e do teste; captura de um aviso no tema escuro.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E054. Chamar o código do certificado pelo que ele é e parar de gravar link falso

- **Rastreio:** CN-003, HK-020
- **Onda / ordem:** Onda 2 · paralelizável com E052, E053, E055
- **Objetivo de negócio:** O certificado deixa de prometer uma verificação que não existe e o sistema para de gravar um link que não abre nada.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D30
- **Contexto mínimo:** Hoje: CertificateDialog.tsx:22 gera o código com os 8 primeiros caracteres da matrícula e o chama de 'Código de verificação' no PDF (:85) e na tela (:107); nada confere esse código. useTrainings.ts:301 grava certificate_url como cert://..., que ninguém lê. Decisão D30, recomendação (A).
- **Escopo, fazer:**
  1. Condição: vale para D30 = (A) ou sem resposta do dono. Se o dono escolher (B), não executar; abrir etapa nova para página pública e registro.
  2. CertificateDialog.tsx:85 e :107: trocar o rótulo 'Código de verificação' por 'Código do certificado'.
  3. useTrainings.ts:301: parar de gravar certificate_url (remover a linha do cert://); o PDF continua gerado na tela.
  4. Criar teste: concluir curso (progresso 100) → o update enviado não contém certificate_url com 'cert://'.
- **Escopo, NÃO fazer:** Não apagar valores cert:// já gravados no banco nem criar rota, tabela ou armazenamento de arquivo.
- **Arquivos/objetos esperados:** src/components/trainings/CertificateDialog.tsx; src/hooks/useTrainings.ts; src/test/regressions/certificate-no-fake-link.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg -n "cert://|Código de verificação" src --glob '!*.test.*'` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/certificate-no-fake-link.test.tsx` → passa
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: CN-003, HK-020 → resolvido (E054)
- **Evidência a anexar:** Saída do rg e do teste; decisão D30 registrada.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E055. Esconder a escala de avaliação configurável enquanto o formulário só trabalha de 1 a 5

- **Rastreio:** CN-004
- **Onda / ordem:** Onda 2 · paralelizável com E053, E054, E056
- **Objetivo de negócio:** Quem cria um ciclo de avaliação deixa de configurar uma escala de notas que o formulário de resposta ignora.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D31
- **Contexto mínimo:** Hoje: CycleConfigFields.tsx:66-89 tem os campos 'Nota mínima' e 'Nota máxima' (scale_min, scale_max), gravados no ciclo; EvaluationForm.tsx:15-21 e :178 trabalham fixo de 1 a 5. O padrão é 1 e 5 (evaluations.types.ts:86-87) e CycleForm.tsx:75 valida max > min. Decisão D31, recomendação (A).
- **Escopo, fazer:**
  1. Condição: vale para D31 = (A) ou sem resposta. Se o dono escolher (B), não executar; abrir etapa para o formulário ler a escala do ciclo.
  2. Remover de CycleConfigFields.tsx o bloco dos dois campos de escala (:66-89), mantendo scale_min e scale_max no valor do formulário.
  3. Conferir que CycleForm segue enviando o padrão (DEFAULT_CYCLE_CONFIG) e que a validação de :75 não impede o salvar.
  4. Criar teste: o formulário de ciclo não mostra 'Nota mínima' nem 'Nota máxima' e salva com escala 1 a 5.
- **Escopo, NÃO fazer:** Não remover as colunas scale_min e scale_max do banco nem alterar ciclos já criados.
- **Arquivos/objetos esperados:** src/components/evaluation/CycleConfigFields.tsx; src/components/evaluation/CycleForm.tsx (só conferência); src/test/regressions/cycle-form-no-scale.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg -n "scale-min|scale-max|Nota mínima|Nota máxima" src/components/evaluation/CycleConfigFields.tsx` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/cycle-form-no-scale.test.tsx` → passa
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: CN-004 → resolvido (E055)
- **Evidência a anexar:** Saída do rg e do teste; decisão D31 registrada.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E056. Tirar os botões de preferência de notificação que não gravam nada

- **Rastreio:** UI-011
- **Onda / ordem:** Onda 2 · paralelizável com E054, E055, E057
- **Objetivo de negócio:** O colaborador deixa de alternar botões de notificação que parecem funcionar e não gravam nada.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D08
- **Contexto mínimo:** Hoje: NotificationsTab.tsx:6-11 lista 4 preferências fixas e :29 usa <Switch defaultChecked />, sem estado, handler ou gravação; user_preferences só tem pinned_limit (types.ts:6070-6075). Decisão D08, recomendação (A): deixar desabilitado com aviso.
- **Escopo, fazer:**
  1. Condição: vale para D08 = (A) ou sem resposta. Se o dono escolher (B), não executar; a gravação real exige tabela e funções, em etapa própria.
  2. Em NotificationsTab.tsx:29, deixar os 4 controles desabilitados (disabled) e sem aparência de clicável.
  3. Trocar a descrição do card (:20) pelo aviso 'Ainda não é possível alterar estas preferências'.
  4. Criar teste: os 4 controles estão desabilitados e o aviso aparece.
- **Escopo, NÃO fazer:** Não criar tabela, coluna ou gravação de preferência; não remover a aba de Configurações.
- **Arquivos/objetos esperados:** src/components/configuracoes/NotificationsTab.tsx; src/test/regressions/notifications-tab-disabled.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg -c "disabled" src/components/configuracoes/NotificationsTab.tsx` → 1 ou mais
  - [ ] `npx vitest run src/test/regressions/notifications-tab-disabled.test.tsx` → passa
  - [ ] Em produção: Configurações, aba Notificações → os 4 controles não respondem ao clique e o aviso aparece (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: UI-011 → resolvido (E056)
- **Evidência a anexar:** Saída do rg e do teste; captura da aba; decisão D08 registrada.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
