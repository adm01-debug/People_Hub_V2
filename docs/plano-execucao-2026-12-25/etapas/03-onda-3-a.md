# Onda 3: etapas E065 a E071

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 3: Religar o que deveria rodar sozinho: lembretes, alertas, webhooks, API pública e avisos do pulso.

### E065. Criar o segredo dos agendamentos no cofre do banco e nas funções

- **Rastreio:** BE-059, DB-012, LC-006
- **Onda / ordem:** Onda 3 · depois de E004 · paralelizável com E067, E068, E069 · sequencial com E066 (mesmo arquivo)
- **Objetivo de negócio:** Os avisos automáticos ganham a credencial que hoje falta; sem ela nenhum lembrete chega a colaborador ou gestor.
- **Tipo:** operacional · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D03
- **Contexto mínimo:** As migrations de agendamento (a de abril reescrita na PR #70, linhas 29-38, e as das PRs #81, #82, #83 e #85) leem o segredo dos agendamentos no cofre e abortam se ele faltar. As funções comparam o cabeçalho com uma variável de ambiente (notify-training-deadlines/index.ts:133). Ninguém confirmou se os dois existem em produção.
- **Escopo, fazer:**
  1. Só com D03 = sim. Ler o resultado da E004: se o segredo já existe no cofre e nas funções, fechar a etapa com essa prova.
  2. Agente prepara o roteiro: valor longo e aleatório, gerado fora de chat, PR e issue; nomes exatos lidos na migration (linha 31) e na função.
  3. Dono cria os dois com o mesmo valor pelo painel (tela do cofre e tela de segredos das funções) e confirma por escrito.
  4. Agente confere só a existência e registra data e quem confirmou. Avisar: trocar o valor depois exige reagendar todos os jobs.
- **Escopo, NÃO fazer:** Não escrever o valor em arquivo, commit, PR, issue, chat ou consulta salva; não ler o valor decifrado; não agendar nada aqui.
- **Arquivos/objetos esperados:** nenhum arquivo do repositório (painel do banco: cofre e segredos das funções); supabase/migrations/20260422111634_14cf3e7e-d0b6-4591-95e9-be0289f1c2e5.sql (só leitura, linhas 29-38)
- **Checklist de conclusão:**
  - [ ] `select count(*) from vault.decrypted_secrets where name = '<nome lido em 20260422111634:31>'` → 1 (só a contagem, nunca a coluna do valor)
  - [ ] Painel, segredos das funções: o nome lido em notify-training-deadlines/index.ts:133 aparece na lista (evidência: captura só dos nomes, sem valores)
  - [ ] Confirmação escrita do dono, com data, de que cofre e funções têm o mesmo valor
  - [ ] Aprovação humana registrada (quem/quando) antes de executar
  - [ ] Estado anterior ou backup registrado antes de alterar
  - [ ] Inventário atualizado: BE-059 → resolvido (E065)
- **Evidência a anexar:** Contagem do cofre, captura dos nomes dos segredos das funções e a confirmação do dono.
- **Rollback:** Dono remove o segredo do cofre e das funções; jobs já agendados com ele são desagendados antes.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E066. Reagendar por migration nova os lembretes de prazo de treinamento e de 1:1

- **Rastreio:** EA-007, EA-008, EA-067, BE-001, VB-004, AG-005
- **Onda / ordem:** Onda 3 · depois de E004 · paralelizável com E067, E068, E070 · sequencial com E065, E069, E077 (mesmo arquivo)
- **Objetivo de negócio:** Colaboradores e gestores voltam a receber o lembrete de prazo de treinamento e o de reunião 1:1.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D03
- **Contexto mínimo:** A PR #70 corrigiu os dois agendamentos reescrevendo a migration de abril (20260422111634, linhas 41-70: endereço do projeto oficial e segredo lido do cofre). Migration antiga não roda de novo em produção, e a regra 2 de docs/agentes/banco.md proíbe editar migration aplicada. Falta uma migration nova que reagende.
- **Escopo, fazer:**
  1. Criar migration nova, com timestamp maior que o da última, no molde da PR #85: validar o segredo do cofre antes de desagendar.
  2. Desagendar os 5 nomes de 20260422111634:19-23 e reagendar os 2 jobs com a mesma agenda, o mesmo endereço e o cabeçalho do segredo.
  3. Não tocar no arquivo de abril: voltar à versão antiga recolocaria uma credencial no repositório. Registrar a divergência em banco.md.
  4. Atualizar docs/agentes/banco.md:70-76 e regras-dominio.md:83-85: corrigido no arquivo, aplicação em produção pendente (E074).
- **Escopo, NÃO fazer:** Não aplicar em produção aqui (E074); não editar migration antiga; não escrever o valor do segredo nem o comando final do job.
- **Arquivos/objetos esperados:** supabase/migrations/<timestamp novo>_<nome>.sql (novo); docs/agentes/banco.md; docs/agentes/regras-dominio.md; supabase/migrations/20260422111634_14cf3e7e-d0b6-4591-95e9-be0289f1c2e5.sql (só leitura)
- **Checklist de conclusão:**
  - [ ] Postgres descartável com pg_cron e cofre, sem o segredo: aplicar → erro de segredo ausente (molde em 20260422111634:34-38) e `select count(*) from cron.job` igual ao de antes
  - [ ] Com segredo de teste, aplicar 2 vezes → `select jobname, schedule from cron.job where jobname like 'notify-%'` devolve 2 linhas: `0 12 * * *` e `0 * * * *`
  - [ ] `git diff --name-only origin/main...HEAD` → não lista 20260422111634_14cf3e7e-d0b6-4591-95e9-be0289f1c2e5.sql
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E074
  - [ ] Inventário atualizado: EA-067, VB-004, AG-005 → resolvido (E066)
- **Evidência a anexar:** Saída das aplicações no banco descartável (sem e com segredo de teste) e o diff da PR.
- **Rollback:** Migration inversa que desagenda os 2 jobs pelo nome; reverter a PR dos documentos.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E067. Agendar o alerta de banco de horas crítico

- **Rastreio:** EA-009, BE-011, VM-007
- **Onda / ordem:** Onda 3 · depois de E004 · paralelizável com E065, E066, E068
- **Objetivo de negócio:** Gestor e colaborador passam a receber o alerta quando o banco de horas chega ao nível crítico.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D03
- **Contexto mínimo:** notify-compensation-alerts valida o segredo (index.ts:130-131) e nenhum agendamento a chama. A PR #83 traz 20270106110000_compensation_alerts_cron.sql: valida o segredo do cofre, desagenda dois nomes possíveis e agenda `notify-compensation-alerts-daily` em dias úteis às 22:00 UTC.
- **Escopo, fazer:**
  1. Se a PR #83 já entrou: fechar como resolvido por terceiros, com o número do merge. Não escrever na branch alheia.
  2. Com a leitura da E004, conferir se há job criado à mão para essa função com nome fora dos dois que a migration desagenda.
  3. Revisar o diff (1 arquivo, 53 linhas), pedir aprovação do dono (R3) e mergear com CI verde.
  4. Se houver job com outro nome ou a PR estiver quebrada: avisar o dono e abrir PR própria só com o necessário.
- **Escopo, NÃO fazer:** Não aplicar em produção aqui (E074); não alterar a função; não mudar a agenda sem pedido do dono.
- **Arquivos/objetos esperados:** supabase/migrations/20270106110000_compensation_alerts_cron.sql (vem da PR #83)
- **Checklist de conclusão:**
  - [ ] `git ls-files supabase/migrations | rg compensation_alerts_cron` na main → 1 arquivo
  - [ ] Leitura da E004: `select jobname from cron.job where command like '%notify-compensation-alerts%'` → 0 linhas ou só nomes que a migration desagenda; registrado
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E074
  - [ ] Inventário atualizado: BE-011, VM-007 → resolvido (E067)
- **Evidência a anexar:** Número do merge da PR #83 e os nomes de job lidos (sem o texto do comando).
- **Rollback:** Reverter a PR. Se já aplicada: migration inversa que desagenda `notify-compensation-alerts-daily`.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E068. Agendar o aviso de falha de tarefa agendada

- **Rastreio:** EA-010, BE-012, VM-008
- **Onda / ordem:** Onda 3 · depois de E004 · paralelizável com E066, E067, E069
- **Objetivo de negócio:** O administrador passa a ser avisado quando uma tarefa agendada falha.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D03
- **Contexto mínimo:** notify-cron-failures valida o segredo (index.ts:36-46) e nenhum agendamento a chama; o job `notify-cron-failures-every-5min` só aparece na fixture de job-history-view.test.tsx. A PR #85 traz 20270106120000_notify_cron_failures_cron.sql: valida o segredo do cofre, desagenda o homônimo e agenda a cada 5 minutos.
- **Escopo, fazer:**
  1. Se a PR #85 já entrou: fechar como resolvido por terceiros, com o número do merge. Não escrever na branch alheia.
  2. Com a leitura da E004, conferir se já existe em produção job para essa função, criado à mão, com outro nome.
  3. Revisar o diff (1 arquivo, 46 linhas), pedir aprovação do dono (R3) e mergear com CI verde.
  4. Se houver job com outro nome: PR própria com migration que o desagenda, para o aviso não sair em dobro.
- **Escopo, NÃO fazer:** Não aplicar em produção aqui (E074); não alterar a função nem a fixture do teste; não remover a função.
- **Arquivos/objetos esperados:** supabase/migrations/20270106120000_notify_cron_failures_cron.sql (vem da PR #85)
- **Checklist de conclusão:**
  - [ ] `git ls-files supabase/migrations | rg notify_cron_failures_cron` na main → 1 arquivo
  - [ ] Leitura da E004: `select jobname from cron.job where command like '%notify-cron-failures%'` → 0 linhas ou só o homônimo; resultado registrado
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E074
  - [ ] Inventário atualizado: BE-012, VM-008 → resolvido (E068)
- **Evidência a anexar:** Número do merge da PR #85 e os nomes de job lidos (sem o texto do comando).
- **Rollback:** Reverter a PR. Se já aplicada: migration inversa que desagenda `notify-cron-failures-every-5min`.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E069. Agendar o alerta de rajada de ações sensíveis

- **Rastreio:** EA-011, BE-014
- **Onda / ordem:** Onda 3 · depois de E004 · paralelizável com E067, E068, E071 · sequencial com E066, E070, E077, E079, E084, E090 (mesmo arquivo)
- **Objetivo de negócio:** Os administradores passam a ser avisados quando alguém faz muitas ações sensíveis em poucos minutos.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D04
- **Contexto mínimo:** notify-sensitive-action-bursts existe, valida o segredo (index.ts:48-64) e ninguém a chama: nenhuma migration nem PR aberta a agenda. A janela padrão de detecção é de 10 minutos (index.ts:39). O destino depende da decisão D04.
- **Escopo, fazer:**
  1. Se D04 = sim: migration nova no molde da PR #85 (segredo do cofre validado antes), job `notify-sensitive-action-bursts-every-5min`.
  2. Agenda sugerida `*/5 * * * *`, que cobre a janela de 10 minutos sem buraco; confirmar a frequência com o dono antes do merge.
  3. Se D04 = não: remover a pasta da função, o teste em hardening-lote3-contracts.test.ts:36-41 e a menção em docs/agentes/banco.md.
  4. Sem decisão registrada: não fazer nada e manter a etapa bloqueada.
- **Escopo, NÃO fazer:** Não aplicar em produção aqui (E074); não mudar os limiares do alerta; não remover funções de banco.
- **Arquivos/objetos esperados:** supabase/migrations/<timestamp novo>_<nome>.sql (novo, se D04 = sim); supabase/functions/notify-sensitive-action-bursts/ (remover só se D04 = não); src/test/regressions/hardening-lote3-contracts.test.ts (só se D04 = não); docs/agentes/banco.md (só se D04 = não)
- **Checklist de conclusão:**
  - [ ] D04 = sim: descartável com segredo de teste, aplicar 2 vezes → `select count(*) from cron.job where jobname = 'notify-sensitive-action-bursts-every-5min'` = 1
  - [ ] D04 = não: `rg -l 'notify-sensitive-action-bursts' supabase src` → 0 arquivos e `npx vitest run src/test/regressions/hardening-lote3-contracts.test.ts` → passa
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E074
  - [ ] Inventário atualizado: BE-014 → resolvido (E069)
- **Evidência a anexar:** Decisão D04 registrada e a saída do check correspondente.
- **Rollback:** Migration inversa que desagenda o job pelo nome; ou reverter a PR de remoção.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E070. Fazer as funções de aviso responderem erro em JSON e tirar a variável sem uso

- **Rastreio:** BE-013, BE-015
- **Onda / ordem:** Onda 3 · paralelizável com E068, E071, E072 · sequencial com E069, E078, E079, E084, E090 (mesmo arquivo)
- **Objetivo de negócio:** Quando um aviso automático falha de forma inesperada, o erro fica registrado e legível para quem investiga.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Quatro funções de aviso não têm try/catch global: notify-cron-failures, notify-one-on-one-reminders, notify-sensitive-action-bursts e notify-training-deadlines. O molde está em notify-compensation-alerts/index.ts:142,266-269. Na de rajada, `anonKey` é lida na linha 50 e descartada na linha 60.
- **Escopo, fazer:**
  1. Envolver o corpo de cada handler, depois da checagem de credencial, em try/catch que registra o erro e devolve 500 em JSON.
  2. Em notify-sensitive-action-bursts/index.ts, remover as linhas 50 e 60 (`anonKey`). Pular esta função se a E069 a removeu.
  3. Acrescentar teste de contrato por leitura de fonte, no molde de hardening-lote3-contracts.test.ts, exigindo o catch nas funções.
- **Escopo, NÃO fazer:** Não mudar regra de negócio, mensagens, credencial nem respostas de sucesso; não refatorar as funções.
- **Arquivos/objetos esperados:** supabase/functions/notify-cron-failures/index.ts; supabase/functions/notify-one-on-one-reminders/index.ts; supabase/functions/notify-sensitive-action-bursts/index.ts; supabase/functions/notify-training-deadlines/index.ts; src/test/regressions/hardening-lote3-contracts.test.ts
- **Checklist de conclusão:**
  - [ ] `rg -cF 'catch (' supabase/functions/notify-*/index.ts` → 1 ou mais em cada uma das funções de aviso
  - [ ] `rg -n 'anonKey' supabase/functions/notify-sensitive-action-bursts/index.ts` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/hardening-lote3-contracts.test.ts` → passa
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Função publicada em produção (data de atualização registrada)
  - [ ] Inventário atualizado: BE-013, BE-015 → resolvido (E070)
- **Evidência a anexar:** Saída dos dois rg e do teste de contrato.
- **Rollback:** Reverter a PR e publicar de novo a versão anterior das funções alteradas.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E071. Desagendar a limpeza duplicada de limite de notificações

- **Rastreio:** DB-020
- **Onda / ordem:** Onda 3 · depois de E004 · paralelizável com E069, E070, E072
- **Objetivo de negócio:** A limpeza do limite de notificações deixa de rodar em dobro e o painel de limpeza para de mostrar registros duplicados.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Dois jobs chamam a mesma limpeza: `cleanup-notification-rate-limits`, a cada 10 minutos (20260420171042:13-17), e `cleanup-rate-limits-every-15min` (20260712212750:2-9), que registra log. Nenhuma migration desagenda o primeiro. Se os dois coexistem em produção, só a leitura da E004 diz.
- **Escopo, fazer:**
  1. Ler na E004 quais dos dois jobs existem em produção. Se só o de 15 minutos existe, fechar o item com essa prova.
  2. Criar migration nova e idempotente que desagenda `cleanup-notification-rate-limits` se existir, sem tocar no job de 15 minutos.
  3. Incluir a migration no lote da E074.
- **Escopo, NÃO fazer:** Não alterar a função de limpeza nem o job de 15 minutos; não editar as duas migrations antigas.
- **Arquivos/objetos esperados:** supabase/migrations/<timestamp novo>_<nome>.sql (novo)
- **Checklist de conclusão:**
  - [ ] Descartável com os 2 jobs, aplicar 2 vezes → `select jobname from cron.job where jobname ilike '%cleanup%rate%limit%'` devolve só `cleanup-rate-limits-every-15min`
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E074
  - [ ] Inventário atualizado: DB-020 → em andamento
- **Evidência a anexar:** Saída da consulta no banco descartável antes e depois da migration.
- **Rollback:** Migration inversa: reagendar `cleanup-notification-rate-limits` como em 20260420171042:13-17.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
