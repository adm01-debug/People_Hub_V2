# Onda 3: etapas E072 a E078

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 3: Religar o que deveria rodar sozinho: lembretes, alertas, webhooks, API pública e avisos do pulso.

### E072. Agendar a manutenção semanal de estatísticas que a documentação anuncia

- **Rastreio:** BE-008, EA-039, VM-013, AP-005
- **Onda / ordem:** Onda 3 · depois de E004 · paralelizável com E070, E071, E073
- **Objetivo de negócio:** As estatísticas do banco passam a ser renovadas toda semana, como a documentação e a tela de Auditoria já afirmam.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D45
- **Contexto mínimo:** docs/architecture.md:64 e o comentário em 20260712221351:36-37 dizem que o job `analyze-hot-tables-weekly` existe; nenhuma migration o agenda. O cartão AnalyzeHotTablesCard.tsx:10 procura esse nome e a fixture do teste usa a agenda `15 3 * * 0`. É só SQL: não usa o segredo. Em produção, só a E004 diz se ele existe.
- **Escopo, fazer:**
  1. Só com D45 = sim. Ler na E004 se o job existe em produção e com qual agenda.
  2. Se não existe: migration nova e idempotente agenda `analyze-hot-tables-weekly` em `15 3 * * 0` para executar a função de 20260712221351:2.
  3. Se existe só em produção: a migration versiona a agenda lida, com guarda `WHERE NOT EXISTS` pelo nome do job.
  4. Se D45 = não: não criar migration; a correção do texto fica na E178 e a do cartão na E050.
- **Escopo, NÃO fazer:** Não mexer no cartão nem no documento aqui (E050 e E178); não alterar a lista de tabelas da função.
- **Arquivos/objetos esperados:** supabase/migrations/<timestamp novo>_<nome>.sql (novo); supabase/migrations/20260712221351_b0828f03-98f6-4538-b27b-01267d174cdd.sql (só leitura)
- **Checklist de conclusão:**
  - [ ] Descartável, aplicar 2 vezes → `select count(*) from cron.job where jobname = 'analyze-hot-tables-weekly'` = 1
  - [ ] No descartável: executar uma vez a função de estatísticas de 20260712221351:2 → termina sem erro
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E074
  - [ ] Inventário atualizado: BE-008, EA-039, VM-013, AP-005 → resolvido (E072)
- **Evidência a anexar:** Leitura da E004 sobre o job e a saída das duas consultas no banco descartável.
- **Rollback:** Migration inversa que desagenda `analyze-hot-tables-weekly`.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E073. Agendar o lembrete de bater ponto

- **Rastreio:** EA-012, BE-017, VM-009
- **Onda / ordem:** Onda 3 · depois de E022 · paralelizável com E071, E072, E075
- **Objetivo de negócio:** O colaborador passa a receber o lembrete de bater ponto na entrada e na saída.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D03
- **Contexto mínimo:** O cabeçalho de ponto-reminders/index.ts:2 diz que a função roda a cada 5 minutos e nenhuma migration da main a agenda. A PR #82 (tratada na E022) traz 20270106100000_ponto_reminders_cron.sql, que agenda `ponto-reminders-every-5min` com o segredo do cofre e só desagenda esse mesmo nome.
- **Escopo, fazer:**
  1. Confirmar que a E022 fechou e que a migration da PR #82 está na main. Não escrever na branch alheia.
  2. Com a leitura da E004, procurar job criado à mão para essa função com outro nome.
  3. Se houver: migration nova que desagenda o nome encontrado, para o lembrete não sair em dobro.
  4. Incluir no lote da E074, depois de a função da PR #82 estar publicada.
- **Escopo, NÃO fazer:** Não alterar a função (é a E022); não aplicar em produção aqui; não registrar o texto do comando do job.
- **Arquivos/objetos esperados:** supabase/migrations/20270106100000_ponto_reminders_cron.sql (vem da PR #82); supabase/migrations/<timestamp novo>_<nome>.sql (só se houver job com outro nome)
- **Checklist de conclusão:**
  - [ ] `git ls-files supabase/migrations | rg ponto_reminders_cron` na main → 1 arquivo
  - [ ] Leitura da E004: `select jobname from cron.job where command like '%ponto-reminders%'` → 0 linhas ou só o homônimo; resultado registrado
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E074
  - [ ] Inventário atualizado: BE-017, VM-009 → resolvido (E073)
- **Evidência a anexar:** Número do merge da PR #82 e os nomes de job lidos (sem o texto do comando).
- **Rollback:** Migration inversa que desagenda `ponto-reminders-every-5min`.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E074. Aplicar em produção o lote de agendamentos e conferir as primeiras execuções

- **Rastreio:** EA-007, EA-008, EA-009, EA-010, EA-011, EA-012, EA-093, EA-075, BE-001, DB-012, DB-020, LC-006
- **Onda / ordem:** Onda 3 · depois de E065, E066, E067, E068, E069, E071, E072, E073 · sequencial com E077 (mesmo arquivo)
- **Objetivo de negócio:** Os avisos automáticos passam a rodar de fato em produção, com prova de execução de cada um.
- **Tipo:** operacional · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D03
- **Contexto mínimo:** As migrations das etapas E066 a E073 estão na main e nenhuma foi aplicada; o dono aplica SQL à mão. Jobs esperados: notify-training-deadlines-daily, notify-one-on-one-reminders-hourly, notify-compensation-alerts-daily, notify-cron-failures-every-5min, ponto-reminders-every-5min, analyze-hot-tables-weekly e o de rajada (E069).
- **Escopo, fazer:**
  1. Pré-condição: E065 fechada, D03 aprovada, funções publicadas na versão da main. Registrar antes a lista de jobs (nome, agenda, ativo).
  2. Dono aplica na ordem dos timestamps: E066, PR #83, PR #85, E069 (se D04 = sim), E071, E072 (se D45 = sim) e a da PR #82.
  3. Conferir a lista e a primeira execução de cada job. `succeeded` só prova que o pedido saiu: o 2xx se vê no registro da função.
  4. Se vier 401: comparar com a exigência de login por função lida na E004 e avisar o dono; não trocar credencial nem cabeçalho.
- **Escopo, NÃO fazer:** Não aplicar migration fora desta lista; não copiar o comando dos jobs (ele guarda o segredo); não disparar função à mão.
- **Arquivos/objetos esperados:** nenhum arquivo novo (aplicação em produção das migrations das etapas E066 a E073); docs/agentes/banco.md (só leitura: regras de aplicação)
- **Checklist de conclusão:**
  - [ ] `select jobname, schedule, active from cron.job order by 1` → contém os jobs esperados, todos ativos, e não contém `cleanup-notification-rate-limits`
  - [ ] `select j.jobname, d.status, max(d.start_time) from cron.job_run_details d join cron.job j using (jobid) group by 1, 2` → cada job esperado com `succeeded` após a aplicação
  - [ ] Painel, registro de chamadas de cada função agendada: resposta 2xx depois do horário do job (evidência: uma captura por função)
  - [ ] Aprovação humana registrada (quem/quando) antes de executar
  - [ ] Estado anterior ou backup registrado antes de alterar
  - [ ] Inventário atualizado: EA-007, EA-008, EA-009, EA-010, EA-011, EA-012, EA-093, EA-075, BE-001, DB-012, DB-020, LC-006 → resolvido (E074)
- **Evidência a anexar:** Lista de jobs antes e depois, execuções por job e capturas das respostas 2xx.
- **Rollback:** Desagendar pelo nome os jobs criados e reagendar o de 10 minutos; a lista de antes é a referência.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E075. Ligar a fila de webhooks: produtor, entregador e reenvio pela tela

- **Rastreio:** EA-014, EA-069, VM-011
- **Onda / ordem:** Onda 3 · paralelizável com E072, E073, E077
- **Objetivo de negócio:** Sistemas externos assinantes passam a ser avisados de cadastro ou alteração de colaborador, e o administrador pode reenviar uma entrega.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** G · **Aprovação humana:** sim
- **Decisão pendente:** D06
- **Contexto mínimo:** Hoje nada enfileira nem entrega webhooks; a tela só lista. A PR #81 traz gatilho em profiles que enfileira employee.created e employee.updated, a função webhook-dispatch (assinatura HMAC, tentativas com espera crescente), job por minuto e botão de reenvio. O conteúdo enviado inclui nome e e-mail do colaborador.
- **Escopo, fazer:**
  1. Só com D06 = aprovar a fila. Se a PR #81 já entrou: fechar como resolvido por terceiros. Não escrever na branch alheia.
  2. Revisar o diff (3 arquivos, 374 linhas). Conferir se duas execuções seguidas podem entregar o mesmo registro (lote de 25, espera de 10 s cada).
  3. Confirmar com o dono que nome e e-mail podem sair para o sistema assinante. Pedir aprovação (R3) e mergear com CI verde.
  4. Se estiver quebrada ou houver entrega em dobro: avisar o dono e o autor; PR própria só com o necessário.
- **Escopo, NÃO fazer:** Não aplicar a migration nem publicar a função aqui (E076); não acrescentar eventos; não pôr layout na página (E090).
- **Arquivos/objetos esperados:** supabase/functions/webhook-dispatch/index.ts (vem da PR #81); supabase/migrations/20270106090000_webhook_circuit.sql (vem da PR #81); src/pages/AdminIntegracoes.tsx (vem da PR #81)
- **Checklist de conclusão:**
  - [ ] `git ls-files | rg 'webhook-dispatch/index.ts|webhook_circuit.sql'` na main → 2 arquivos
  - [ ] Descartável com segredo de teste: aplicar a migration, criar assinatura de employee.updated e alterar o cargo de um cadastro → `select count(*) from webhook_deliveries` = 1
  - [ ] Comentário na PR #81 com as duas respostas (entrega em dobro; envio de nome e e-mail aprovado pelo dono) → link registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Função publicada em produção (data de atualização registrada)
  - [ ] Aplicação em produção da migration associada feita em E076
  - [ ] Inventário atualizado: EA-069 → resolvido (E075)
- **Evidência a anexar:** Número do merge da PR #81, link do comentário de revisão e saída do teste no banco descartável.
- **Rollback:** Reverter a PR. Nada é aplicado em produção nesta etapa.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E076. Aplicar a migration dos webhooks, publicar a função e conferir uma entrega de teste

- **Rastreio:** EA-014, VM-011
- **Onda / ordem:** Onda 3 · depois de E075, E065 · paralelizável com E073, E077, E078
- **Objetivo de negócio:** A fila de webhooks passa a funcionar em produção, com uma entrega de teste comprovada.
- **Tipo:** operacional · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D06
- **Contexto mínimo:** Depois da E075 o código está na main e nada está em produção. A migration cria o gatilho em profiles e agenda um job por minuto que chama webhook-dispatch com o segredo do cofre. Não se sabe como as funções são publicadas neste projeto (docs/agentes/lovable.md:43-47): confirmar com o dono.
- **Escopo, fazer:**
  1. Pré-condição: E065 fechada e D06 aprovada. Registrar antes os jobs existentes e a contagem de webhook_deliveries por status.
  2. Dono publica webhook-dispatch (⚠ confirmar na execução o caminho de publicação) e só depois aplica 20270106090000_webhook_circuit.sql.
  3. Dono cria assinatura de teste para employee.updated, apontando para endereço que ele controla, e altera o cargo de um cadastro de teste.
  4. Conferir a entrega na tela Integrações & API, aba de webhooks, e desativar a assinatura de teste ao final.
- **Escopo, NÃO fazer:** Não apontar a assinatura de teste para serviço de terceiros; não alterar cadastro real; não copiar o comando do job.
- **Arquivos/objetos esperados:** nenhum arquivo novo (aplicação de supabase/migrations/20270106090000_webhook_circuit.sql e publicação de webhook-dispatch)
- **Checklist de conclusão:**
  - [ ] `select jobname, schedule, active from cron.job where jobname = 'webhook-dispatch-every-minute'` → 1 linha, ativo
  - [ ] `select count(*) from pg_trigger where tgname = 'trg_profiles_enqueue_webhook'` → 1
  - [ ] Em produção: a entrega de teste aparece como `delivered`, com código 2xx, em até 2 minutos (evidência: captura da lista Entregas recentes)
  - [ ] Aprovação humana registrada (quem/quando) antes de executar
  - [ ] Estado anterior ou backup registrado antes de alterar
  - [ ] Inventário atualizado: EA-014, VM-011 → resolvido (E076)
- **Evidência a anexar:** Saída das duas consultas e captura da entrega de teste entregue.
- **Rollback:** Desagendar `webhook-dispatch-every-minute`, remover o gatilho de profiles e desativar a assinatura.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E077. Remover a função de envio de e-mail que ninguém chama

- **Rastreio:** EA-013, BE-019, VM-010
- **Onda / ordem:** Onda 3 · paralelizável com E075, E076, E078 · sequencial com E066, E069, E074 (mesmo arquivo)
- **Objetivo de negócio:** O sistema deixa de carregar uma função de e-mail que ninguém usa e os documentos param de anunciá-la.
- **Tipo:** limpeza · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D05
- **Contexto mínimo:** send-email não tem chamador: a busca pelo nome em src, supabase, scripts/ci e .github, fora da própria pasta, devolve 0. A PR #80 só fechou a autorização. Documentos ainda a citam: docs/agentes/mapa-repo.md:32, banco.md:80,97 e lovable.md:48. As fixtures de scripts/ai-context usam o nome só como exemplo.
- **Escopo, fazer:**
  1. Só com D05 = agora não. Se o dono quiser e-mail, parar: a etapa vira ligar a 1 evento e precisa de nova especificação.
  2. Remover a pasta supabase/functions/send-email/.
  3. Corrigir mapa-repo.md:32 (lista e contagem), banco.md:80,97 e lovable.md:48 para não citar a função nem a chave do provedor de e-mail.
  4. Pedir ao dono que despublique a função e apague a chave do provedor no painel; registrar a confirmação.
- **Escopo, NÃO fazer:** Não remover tabela de banco; não mexer nas fixtures de scripts/ai-context; não editar docs/estado nem ESTADO_ATUAL.md aqui.
- **Arquivos/objetos esperados:** supabase/functions/send-email/index.ts (remover); docs/agentes/mapa-repo.md; docs/agentes/banco.md; docs/agentes/lovable.md
- **Checklist de conclusão:**
  - [ ] `rg -l 'send-email' supabase src .github scripts/ci docs/agentes` → 0 arquivos
  - [ ] `test -d supabase/functions/send-email` → falha (a pasta não existe mais)
  - [ ] Confirmação escrita do dono: função despublicada e chave removida no painel, ou registro de que nunca foi publicada
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: EA-013, BE-019, VM-010 → resolvido (E077)
- **Evidência a anexar:** Saída do rg, diff da PR e a confirmação do dono.
- **Rollback:** Reverter a PR; se quiser a função de volta, o dono a publica de novo.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E078. Fazer o reenvio de alertas de prazo funcionar para o administrador

- **Rastreio:** BE-016
- **Onda / ordem:** Onda 3 · depois de E063 · paralelizável com E076, E077, E079 · sequencial com E070 (mesmo arquivo)
- **Objetivo de negócio:** O administrador consegue reenviar na hora os alertas de prazo de treinamento pelo botão que hoje sempre falha.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D28
- **Contexto mínimo:** O botão (VisaoGeralHeader.tsx:28-39, useFireAlerts.ts:19-22) chama notify-training-deadlines com a sessão do usuário. A função só aceita o segredo dos agendamentos ou a chave de serviço (index.ts:133-143) e responde 401. O molde de validação de sessão no servidor está em gdpr-delete-user/index.ts:29-36.
- **Escopo, fazer:**
  1. Só com D28 = manter o botão. Se D28 = tirar: remover o botão e o hook useFireAlerts, sem tocar na função.
  2. Na função, quando não houver segredo nem chave de serviço: validar a sessão no servidor e exigir papel de administrador em user_roles.
  3. Responder 401 para sessão inválida e 403 para quem não é administrador; o caminho do agendador fica como está.
  4. Teste de contrato por leitura de fonte: a função valida sessão e papel antes de qualquer consulta de negócio.
- **Escopo, NÃO fazer:** Não aceitar papel vindo do corpo do pedido ou do token sem consulta ao banco; não mudar a regra dos marcadores de prazo.
- **Arquivos/objetos esperados:** supabase/functions/notify-training-deadlines/index.ts; src/test/regressions/<novo teste de contrato>.test.ts; src/pages/treinamentos-visao-geral/useFireAlerts.ts (só se D28 = tirar); src/pages/treinamentos-visao-geral/VisaoGeralHeader.tsx (só se D28 = tirar)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/test/regressions/<novo teste de contrato>.test.ts` → passa
  - [ ] Em produção, como administrador: clicar em Reprocessar notificações de prazo → aviso `Reprocessamento concluído` (evidência: captura e log de rede 200)
  - [ ] Em produção, com sessão de usuário de teste sem papel de administrador: chamada à função → 403 (evidência: log de rede)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Função publicada em produção (data de atualização registrada)
  - [ ] Inventário atualizado: BE-016 → resolvido (E078)
- **Evidência a anexar:** Saída do teste, captura do aviso de sucesso e os dois logs de rede (200 e 403).
- **Rollback:** Reverter a PR e publicar de novo a versão anterior da função.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
