# Onda 2: etapas E057 a E064

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 2: Tirar das telas a informação que não é verdadeira e o erro que hoje aparece como lista vazia ou zero.

### E057. Fazer a aba Organização gravar os dados da empresa

- **Rastreio:** UI-024
- **Onda / ordem:** Onda 2 · paralelizável com E055, E056, E058
- **Objetivo de negócio:** O administrador passa a gravar o nome e os dados da empresa na aba Organização, em vez de um botão que só diz 'em breve'.
- **Tipo:** codigo-front · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje na main: OrganizationTab.tsx:90 tem 'Empresa LTDA' fixo e :94 só mostra 'em breve'. A PR #86 (branch copilot/feat-org-settings-261231-0700, 1 commit, base anterior à #88) traz tela, hook useOrganizationSettings, tipos, teste e a migration 20270106130000 (tabela organization_settings com RLS).
- **Escopo, fazer:**
  1. Se a #86 já entrou: fechar como 'resolvido por terceiros' com o número do merge e a leitura da tabela. Senão, revisar o diff sem escrever na branch.
  2. Validar a migration em Postgres descartável e pedir ao dono aprovação por escrito (tabela nova; leitura para logados; escrita só de admin).
  3. Com CI verde e aprovação: merge por squash e, logo depois, o dono aplica a migration (ordem de docs/agentes/banco.md) e regenera types.ts.
  4. Se a PR estiver quebrada ou em conflito com a main, avisar o dono e abrir PR própria só com tela, hook, teste e migration.
- **Escopo, NÃO fazer:** Não aplicar SQL em produção sem a aprovação registrada nem editar a branch de outro agente.
- **Arquivos/objetos esperados:** src/components/configuracoes/OrganizationTab.tsx; src/hooks/useOrganizationSettings.ts (vem na #86); supabase/migrations/20270106130000_organization_settings.sql (vem na #86); src/integrations/supabase/types.ts; src/test/regressions/organization-settings-tab.test.tsx (vem na #86)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/test/regressions/organization-settings-tab.test.tsx` → passa
  - [ ] Em produção, após aplicar: `select count(*) from public.organization_settings` → 5; `select relrowsecurity from pg_class where relname='organization_settings'` → true
  - [ ] Em produção: admin troca o nome da empresa, salva e recarrega → o nome novo permanece; usuário comum vê os campos bloqueados (evidência: capturas de tela)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: UI-024 → resolvido (E057)
- **Evidência a anexar:** Número da PR e do merge, aprovação do dono, saída das consultas e capturas da aba.
- **Rollback:** Reverter a PR e aplicar migration inversa: DROP da tabela organization_settings e da função do gatilho.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E058. Usar a data local, não UTC, nos filtros e no arquivo exportado do ponto

- **Rastreio:** LB-023, LB-025
- **Onda / ordem:** Onda 2 · paralelizável com E056, E057, E059
- **Objetivo de negócio:** Entre 21h e meia-noite, o ponto deixa de usar a data do dia seguinte no arquivo exportado e no limite do pedido de ajuste.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: history.ts:482 monta o nome do arquivo com new Date().toISOString().slice(0, 10), que é UTC; NewAdjustmentDialog.tsx:108 usa o mesmo padrão como max do campo de data; CompensationRulesCard.tsx:31-32 usa-o no intervalo de feriados. O helper certo é toLocalDateString (src/lib/dates.ts:26).
- **Escopo, fazer:**
  1. Trocar os 4 usos por toLocalDateString(...) de @/lib/dates: history.ts:482, NewAdjustmentDialog.tsx:108 e CompensationRulesCard.tsx:31 e :32.
  2. Criar teste com relógio simulado às 22h de Brasília: exportFileBase devolve a data local do dia, não a do dia seguinte.
  3. Seguir no teste o molde de src/lib/__tests__/toLocalDateString-iso-utc.test.ts para fixar fuso e relógio.
- **Escopo, NÃO fazer:** Não mexer em datas com hora (timestamptz) nem nos outros arquivos exportados (são da E059).
- **Arquivos/objetos esperados:** src/lib/ponto/history.ts; src/components/ponto/NewAdjustmentDialog.tsx; src/components/ponto/CompensationRulesCard.tsx; src/lib/ponto/__tests__/exportFileBase-local-date.test.ts (novo)
- **Checklist de conclusão:**
  - [ ] `rg -n "toISOString\(\)\.slice\(0, 10\)" src/lib/ponto src/components/ponto/NewAdjustmentDialog.tsx src/components/ponto/CompensationRulesCard.tsx` → 0 ocorrências
  - [ ] `npx vitest run src/lib/ponto/__tests__/exportFileBase-local-date.test.ts` → passa
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: LB-023, LB-025 → resolvido (E058)
- **Evidência a anexar:** Saída do rg e do teste.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E059. Usar a data local no nome dos arquivos exportados (seis usos)

- **Rastreio:** LB-026
- **Onda / ordem:** Onda 2 · paralelizável com E057, E058, E061 · sequencial com E043, E062 (mesmo arquivo)
- **Objetivo de negócio:** Arquivos exportados à noite deixam de sair com a data do dia seguinte no nome.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje há 6 usos de new Date().toISOString().slice(0, 10) em nomes de arquivo: Metas.tsx:65, ReportRunner.tsx:177, NotificacoesHistorico.tsx:83, people-analytics/exportAnalytics.ts:81, CompensationAlertsHistoryCard.tsx:219 e DataPrivacyTab.tsx:53 (este entrou depois da auditoria).
- **Escopo, fazer:**
  1. Trocar os 6 usos por toLocalDateString(new Date()) de @/lib/dates, incluindo o de DataPrivacyTab.tsx:53, que a auditoria não listava.
  2. Conferir com rg que, em src fora de testes, o padrão só sobra no comentário de src/lib/dates.ts:98 (as outras 4 ocorrências saem na E058).
- **Escopo, NÃO fazer:** Não alterar o conteúdo dos arquivos exportados nem as funções de servidor, que têm o mesmo padrão e ficam de fora.
- **Arquivos/objetos esperados:** src/pages/Metas.tsx; src/pages/ReportRunner.tsx; src/pages/NotificacoesHistorico.tsx; src/pages/people-analytics/exportAnalytics.ts; src/components/ponto/CompensationAlertsHistoryCard.tsx e src/components/configuracoes/DataPrivacyTab.tsx
- **Checklist de conclusão:**
  - [ ] `rg -n "toISOString\(\)\.slice\(0, 10\)" src/pages src/components/configuracoes src/components/ponto/CompensationAlertsHistoryCard.tsx` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/lgpd-privacy-tab.test.tsx` → passa (o teste existente da aba Privacidade segue verde)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: LB-026 → resolvido (E059)
- **Evidência a anexar:** Saída do rg e do teste.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E060. Fazer o lint barrar data em UTC cortada à mão

- **Rastreio:** LB-024
- **Onda / ordem:** Onda 2 · depois de E058, E059 · paralelizável com E057, E061, E062
- **Objetivo de negócio:** O lint passa a barrar código novo que corte data em UTC à mão, para o erro da data do dia seguinte não voltar.
- **Tipo:** ci · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: eslint.config.js:50-57 só barra new Date(x.start_date|end_date|due_date); o padrão toISOString().slice(0, 10) passa livre. Depois da E058 e da E059 ele ainda existe em testes (ex.: src/lib/__tests__/toLocalDateString-iso-utc.test.ts) e em supabase/functions, que ficam fora do alvo.
- **Escopo, fazer:**
  1. Em eslint.config.js, acrescentar a no-restricted-syntax um seletor para .toISOString().slice(0, 10), com mensagem apontando toLocalDateString.
  2. Limitar a regra a src/**, com isenção para src/lib/dates.ts e para testes (*.test.*, __tests__); supabase/functions fica fora.
  3. Um bloco novo de no-restricted-syntax substitui o anterior nos mesmos arquivos: repetir os seletores existentes ou isentar por bloco.
  4. Provar a regra: inserir o padrão num arquivo de src, rodar o lint (deve falhar) e desfazer antes do commit.
- **Escopo, NÃO fazer:** Não alterar workflows do GitHub nem corrigir o padrão nas funções de servidor.
- **Arquivos/objetos esperados:** eslint.config.js
- **Checklist de conclusão:**
  - [ ] `npx eslint src` → 0 erros (com a E058 e a E059 já mergeadas)
  - [ ] Arquivo temporário em src com `new Date().toISOString().slice(0, 10)` → `npx eslint <arquivo>` acusa no-restricted-syntax; arquivo removido antes do commit
  - [ ] `npx eslint src/lib/dates.ts src/lib/__tests__/toLocalDateString-iso-utc.test.ts` → 0 erros de no-restricted-syntax
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: LB-024 → resolvido (E060)
- **Evidência a anexar:** Saída dos três comandos de lint (o que falha e os que passam).
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E061. Tirar o botão de simulação e consertar o botão Ver nas telas de diagnóstico

- **Rastreio:** AP-011, AP-013
- **Onda / ordem:** Onda 2 · paralelizável com E059, E060, E062 · sequencial com E040 (mesmo arquivo)
- **Objetivo de negócio:** A tela de auditoria deixa de ter um botão de teste que troca dados reais por simulados, e o botão Ver passa a funcionar por conta própria.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: RateLimitHitsSummaryCard.tsx:20-25 guarda simulateMissingProfile e apaga nome e e-mail do destinatário real; o botão 'Simular perfil inexistente' fica em :284-293, com textos de simulação em :257 e :280-282. ExplainHistoryCard.tsx:103 tem <Button>Ver</Button> sem onClick; só funciona pelo clique da linha (:79).
- **Escopo, fazer:**
  1. RateLimitHitsSummaryCard: remover o estado simulateMissingProfile (:20-25), o botão de simulação e os textos de simulação.
  2. Manter a lista de diagnóstico de leitura; o card passa a usar direto o topRecipient devolvido pelo hook.
  3. ExplainHistoryCard.tsx:103: dar ao botão onClick={(ev) => { ev.stopPropagation(); onOpenEntry(e); }}.
  4. Criar teste: o card não tem o botão de simulação; clicar em 'Ver' chama onOpenEntry uma única vez.
- **Escopo, NÃO fazer:** Não trocar o useMemo de recarga (é a E040) nem mexer nas verificações do diagnóstico de leitura.
- **Arquivos/objetos esperados:** src/components/audit/RateLimitHitsSummaryCard.tsx; src/components/audit/cleanup-diagnostics/ExplainHistoryCard.tsx; src/test/regressions/audit-diagnostics-buttons.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg -n "simulateMissingProfile|Simular perfil inexistente|FlaskConical" src/components/audit` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/audit-diagnostics-buttons.test.tsx` → passa
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: AP-011, AP-013 → resolvido (E061)
- **Evidência a anexar:** Saída do rg e do teste.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E062. Abrir Ausências, execução de relatório e sinalizadores com menu e cabeçalho

- **Rastreio:** PR-002, PR-016
- **Onda / ordem:** Onda 2 · paralelizável com E060, E061, E063 · sequencial com E059 (mesmo arquivo)
- **Objetivo de negócio:** Ausências, execução de relatório e sinalizadores passam a abrir com menu lateral, cabeçalho, busca e sino, como as outras telas.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: AusenciasWorkflow.tsx:51, ReportRunner.tsx:203 e AdminFeatureFlags.tsx:93 devolvem um container cru, sem AppLayout (rg --files-without-match AppLayout src/pages/*.tsx lista as três). O ReportRunner tem ainda retornos antecipados sem layout (:192-195). Sem PR aberta nesses arquivos.
- **Escopo, fazer:**
  1. Envolver o conteúdo das três páginas em <AppLayout> (import de @/components/layout), como em Organizacao.tsx:52.
  2. No ReportRunner, envolver também os retornos antecipados de :192-195 (carregando, não encontrado e o seguinte).
  3. Tirar do container interno o espaçamento que duplicar o do AppLayout (comparar com Organizacao.tsx).
  4. Criar teste: cada uma das três páginas renderiza dentro do AppLayout (menu lateral presente).
- **Escopo, NÃO fazer:** Não tocar em AdminIntegracoes.tsx (a PR #81 altera esse arquivo; é a E090) nem em Auth, ResetPassword, NotFound e Demo.
- **Arquivos/objetos esperados:** src/pages/AusenciasWorkflow.tsx; src/pages/ReportRunner.tsx; src/pages/AdminFeatureFlags.tsx; src/test/regressions/pages-with-app-layout.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg --files-without-match AppLayout src/pages/AusenciasWorkflow.tsx src/pages/ReportRunner.tsx src/pages/AdminFeatureFlags.tsx` → nenhuma linha
  - [ ] `npx vitest run src/test/regressions/pages-with-app-layout.test.tsx` → passa
  - [ ] Em produção: abrir /ausencias e /admin/feature-flags → menu lateral e cabeçalho visíveis (evidência: uma captura de cada tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: PR-002, PR-016 → resolvido (E062)
- **Evidência a anexar:** Saída do rg e do teste; capturas das telas com menu.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E063. Pedir confirmação no botão que reenvia os alertas de prazo

- **Rastreio:** PR-022
- **Onda / ordem:** Onda 2 · paralelizável com E060, E061, E062
- **Objetivo de negócio:** O administrador confirma antes de reenviar os alertas de prazo de treinamento, e o botão deixa de se apresentar como ferramenta de teste.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D28
- **Contexto mínimo:** Hoje: VisaoGeralHeader.tsx:28-38 mostra a admins o botão 'Reprocessar notificações de prazo' com title que termina em 'útil para testes' e onClick direto em onFire; useFireAlerts.ts:19-22 invoca a função notify-training-deadlines. Decisão D28, recomendação (A): manter com confirmação.
- **Escopo, fazer:**
  1. Condição: vale para D28 = (A) ou sem resposta. Se o dono escolher (B), remover o botão do cabeçalho em vez de pedir confirmação.
  2. Em VisaoGeralHeader, abrir um AlertDialog (src/components/ui/alert-dialog.tsx) no clique; onFire só roda ao confirmar.
  3. O diálogo diz que todos os alertas de prazo serão reprocessados e que isso pode gerar avisos aos colaboradores.
  4. Tirar 'útil para testes' do title (:34) e criar teste: clicar não chama onFire; confirmar chama uma única vez.
- **Escopo, NÃO fazer:** Não alterar a função notify-training-deadlines nem a regra de quem vê o botão; o conserto da função é outra etapa.
- **Arquivos/objetos esperados:** src/pages/treinamentos-visao-geral/VisaoGeralHeader.tsx; src/test/regressions/training-fire-alerts-confirm.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg -n "útil para testes" src/pages/treinamentos-visao-geral` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/training-fire-alerts-confirm.test.tsx` → passa
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: PR-022 → resolvido (E063)
- **Evidência a anexar:** Saída do rg e do teste; decisão D28 registrada.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E064. Verificação da Onda 2 em produção

- **Rastreio:** PR-012, HK-007, AP-020, UI-024
- **Onda / ordem:** Onda 2 · depois de E033, E034, E035, E036, E037, E042, E057, E062
- **Objetivo de negócio:** Confirmar em produção que as telas da Onda 2 dizem a verdade: erro aparece como erro, a meta segue a jornada e a Organização grava.
- **Tipo:** verificacao · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha a Onda 2 depois das etapas E033 a E037, E042, E057 e E062. Merge na main publica sozinho em produção (Vercel, projeto people-hub-v2). O roteiro é feito no navegador, com usuário comum e com administrador, sem escrever no banco além do teste de nome da empresa.
- **Escopo, fazer:**
  1. Confirmar que a publicação de produção corresponde ao último commit da main e entrar com usuário comum e com administrador.
  2. Percorrer /ponto, /, /relatorios/desenvolvimento, a aba Organização e /ausencias conforme os checks, com uma evidência por tela.
  3. Para os erros: bloquear no navegador (bloqueio de requisição do DevTools) a consulta indicada, recarregar e registrar a mensagem.
  4. Se todos passarem → fechar a onda e seguir para a E065; se algum falhar → reabrir a etapa de origem e não fechar o item.
- **Escopo, NÃO fazer:** Não corrigir nada nesta etapa nem alterar dados reais além do teste de gravação da Organização, desfeito ao final.
- **Arquivos/objetos esperados:** nenhum arquivo é alterado (roteiro em produção)
- **Checklist de conclusão:**
  - [ ] /ponto: sem selo 'Ativado'; com localização bloqueada não há 'Geolocalização ativa' em verde; consulta de time_entries sem limit=200 (registrar captura e log de rede)
  - [ ] / com /rest/v1/feedbacks bloqueado → aviso de erro, sem KPIs zerados; o mesmo em /relatorios/desenvolvimento com training_enrollments bloqueado (registrar capturas)
  - [ ] Organização: admin salva o nome, recarrega e o valor permanece; /ausencias abre com menu e cabeçalho (registrar capturas e restaurar o nome original)
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: PR-012, HK-007, AP-020, UI-024 → em andamento
- **Evidência a anexar:** Uma captura por tela, os logs de rede e a tabela passou ou falhou por item.
- **Rollback:** Não se aplica (só leitura); restaurar o nome da empresa alterado no teste.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
