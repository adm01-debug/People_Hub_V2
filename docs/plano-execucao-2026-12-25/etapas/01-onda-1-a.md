# Onda 1: etapas E006 a E012

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 1: Fechar o que expõe o sistema e o que já quebra para o colaborador: acesso indevido, permissões do banco e telas que falham sem avisar.

### E006. Fazer o formulário de objetivos aceitar os trimestres de 2027 em diante

- **Rastreio:** CN-006
- **Onda / ordem:** Onda 1 · depois de E001 · paralelizável com E007, E008, E009
- **Objetivo de negócio:** Gestores e colaboradores conseguem cadastrar objetivos dos trimestres de 2027 e dos anos seguintes.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/components/objectives/ObjectiveForm.tsx:15` tem uma lista fixa de 8 períodos (2025 e 2026) e a linha 37 inicia o campo em "Q1 2026". A partir de 01/01/2027 o formulário não oferece o trimestre corrente. Nenhuma PR aberta cobre.
- **Escopo, fazer:**
  1. Criar função pura que devolve os trimestres do ano anterior, do atual e do seguinte a partir de uma data, no formato "Q1 2027".
  2. Usar a função no lugar da lista fixa e iniciar o campo no trimestre da data atual.
  3. Escrever teste da função com as datas 31/12/2026, 01/01/2027 e 15/07/2028.
- **Escopo, NÃO fazer:** Não mudar o formato do período gravado, o banco nem o filtro da página de Metas.
- **Arquivos/objetos esperados:** src/components/objectives/ObjectiveForm.tsx; src/lib/okr.ts (⚠ confirmar: ou arquivo novo ao lado do formulário); src/lib/okr.test.ts (⚠ confirmar o local do teste)
- **Checklist de conclusão:**
  - [ ] `rg -n '"Q[1-4] 202[56]"' src/components/objectives/ObjectiveForm.tsx` → 0 ocorrências
  - [ ] `npx vitest run <teste da função>` → passa, com "Q1 2027" na lista gerada para 01/01/2027
  - [ ] Em produção: Metas, novo objetivo → o campo Ciclo de Entrega lista os 4 trimestres de 2027 (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: CN-006 → resolvido (E006)
- **Evidência a anexar:** Captura do campo Ciclo de Entrega com 2027 e saída do teste.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E007. Resíduo de migração reintroduzido depois da auditoria: obter a especificação com o dono e confirmar o estado em produção

- **Rastreio:** AG-004, BE-020, DB-001
- **Onda / ordem:** Onda 1 · depois de E004 · paralelizável com E006, E010, E011
- **Objetivo de negócio:** O dono confirma se um utilitário temporário de migração está no ar e o retira, encerrando um risco aberto.
- **Tipo:** operacional · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D02
- **Contexto mínimo:** Um resíduo de migração, removido antes da auditoria, voltou ao repositório depois dela. Detalhe técnico omitido no documento público, enviado ao dono em privado; reconfirmar antes de mexer. Não se sabe se está publicado em produção. Depende da decisão D02.
- **Escopo, fazer:**
  1. Pedir ao dono a especificação privada do item (o que é e onde está) e a decisão D02.
  2. Preparar o roteiro: o dono confere no painel se o utilitário está publicado e, se estiver, o despublica.
  3. Registrar a data e o resultado (publicado ou não); a especificação recebida fica fora do repositório público.
  4. Fluxo: estava publicado → E009 vira urgente. Não estava → seguir para E008 e manter E009 conforme D02.
- **Escopo, NÃO fazer:** Não escrever em lugar público caminho, nome, mecanismo nem valor. Não chamar o utilitário para testar.
- **Arquivos/objetos esperados:** os caminhos informados pelo dono
- **Checklist de conclusão:**
  - [ ] Dono confirma por escrito, com data, que o utilitário não está publicado em produção ou que foi despublicado nesta etapa
  - [ ] Lista de funções publicadas lida no painel depois da ação → o item informado pelo dono não aparece
  - [ ] Aprovação humana registrada (quem/quando) antes de executar
  - [ ] Estado anterior ou backup registrado antes de alterar
  - [ ] Inventário atualizado: AG-004, BE-020, DB-001 → em andamento
- **Evidência a anexar:** Confirmação escrita do dono com data e a lista de funções publicadas depois da ação.
- **Rollback:** Não há retorno desejado. Se algo legítimo dependia do item, o dono define a alternativa.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E008. Remover do repositório o resíduo de migração e a configuração associada

- **Rastreio:** AG-004, BE-020, DB-001
- **Onda / ordem:** Onda 1 · depois de E007 · paralelizável com E006, E009, E010 · sequencial com E011, E012, E031 (mesmo arquivo)
- **Objetivo de negócio:** O repositório deixa de carregar o utilitário temporário, e ele não volta a ser publicado por engano.
- **Tipo:** limpeza · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D02
- **Contexto mínimo:** Mesmo item da E007. Detalhe técnico omitido no documento público, enviado ao dono em privado; reconfirmar antes de mexer. O guia `docs/agentes/banco.md` cita o utilitário e precisa ser atualizado na mesma PR.
- **Escopo, fazer:**
  1. Com a especificação do dono (E007), abrir PR só de remoção: os caminhos informados e a configuração associada.
  2. Atualizar em `docs/agentes/banco.md` as frases que citam o utilitário e registrar que ele não deve ser recriado.
  3. Pedir a aprovação do dono na PR antes do merge.
  4. Sete dias depois do merge, repetir a busca na main para confirmar que o editor visual não recriou o item.
- **Escopo, NÃO fazer:** Não incluir nenhuma outra mudança na PR. No texto da PR, descrever só a remoção, sem explicar o mecanismo.
- **Arquivos/objetos esperados:** os caminhos informados pelo dono; docs/agentes/banco.md
- **Checklist de conclusão:**
  - [ ] Busca pelo identificador informado pelo dono em todo o repositório (`rg -n "<identificador>" .`) → 0 ocorrências
  - [ ] `node scripts/ci/check-claude-md-integrity.mjs` → termina com código 0 depois da edição do guia
  - [ ] Sete dias depois do merge: a mesma busca na main → 0 ocorrências
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: BE-020, DB-001 → resolvido (E008)
- **Evidência a anexar:** Número da PR, aprovação do dono e saída das duas buscas.
- **Rollback:** Reverter a PR só com ordem escrita do dono.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E009. Trocar as credenciais de servidor do banco e retirar do Vercel as que o site não usa

- **Rastreio:** AG-004, AG-030
- **Onda / ordem:** Onda 1 · depois de E007 · paralelizável com E008, E010, E011
- **Objetivo de negócio:** As credenciais de servidor passam a ser novas e ficam só onde são usadas, reduzindo o risco de acesso indevido aos dados.
- **Tipo:** operacional · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D02, D38
- **Contexto mínimo:** Consequência da E007 e de pendência registrada em `docs/agentes/vercel-deploy.md`: o Vercel guarda segredos de servidor que o site, que é só front, não usa. Detalhe técnico omitido no documento público; reconfirmar antes de mexer. Decisões D02 e D38.
- **Escopo, fazer:**
  1. Preparar o roteiro para o dono: quais credenciais de servidor trocar no painel e quais variáveis retirar do Vercel.
  2. O dono executa a troca, a retirada e a atualização dos segredos das funções de servidor. O agente não vê valores.
  3. Conferir depois: login no site, uma tela com dados e uma função de servidor continuam respondendo.
  4. Marcar a pendência como resolvida, com data, em `docs/agentes/vercel-deploy.md`, em PR só de documento.
- **Escopo, NÃO fazer:** Não registrar valor nenhum. O agente não executa a troca. Não mexer no `.env` versionado que o site usa.
- **Arquivos/objetos esperados:** os caminhos informados pelo dono; docs/agentes/vercel-deploy.md
- **Checklist de conclusão:**
  - [ ] Dono confirma por escrito, com data, a troca das credenciais de servidor e a retirada das variáveis sem uso no Vercel
  - [ ] Nomes das variáveis de produção no Vercel depois da ação → nenhuma das listadas como pendência em `docs/agentes/vercel-deploy.md`
  - [ ] Em produção, depois da troca: login, Painel e uma função de servidor respondem (evidência: capturas e log de rede)
  - [ ] Aprovação humana registrada (quem/quando) antes de executar
  - [ ] Estado anterior ou backup registrado antes de alterar
  - [ ] Inventário atualizado: AG-004, AG-030 → resolvido (E009)
- **Evidência a anexar:** Confirmação escrita do dono, lista de nomes de variáveis do Vercel e capturas da conferência.
- **Rollback:** Não há volta para credencial antiga. Se algo parar, o dono corrige o segredo desatualizado.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E010. Conta de teste antiga (item DB-024): confirmar com o dono se existe e desativar ou renovar o acesso

- **Rastreio:** DB-024
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E008, E009, E011
- **Objetivo de negócio:** Uma conta de teste criada no início do projeto deixa de ser um acesso esquecido.
- **Tipo:** operacional · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D17
- **Contexto mínimo:** Item DB-024, achado na reconferência do anexo 07 da auditoria. Detalhe técnico omitido no documento público, enviado ao dono em privado; reconfirmar antes de mexer. Depende da E005 e da decisão D17.
- **Escopo, fazer:**
  1. Pedir ao dono a especificação privada do item e confirmar em produção, por leitura, se a conta existe e está ativa.
  2. O dono desativa a conta ou renova o acesso dela, conforme D17. O agente não vê nenhum valor.
  3. Registrar no anexo 07 da auditoria, em nota datada, que o item DB-024 foi tratado, sem detalhe.
  4. Fluxo: conta não existe → registrar e fechar. Existe → só fechar depois da confirmação escrita do dono.
- **Escopo, NÃO fazer:** Não editar nem apagar arquivo antigo do repositório. Não escrever conta, valor nem caminho em lugar público.
- **Arquivos/objetos esperados:** os caminhos informados pelo dono; docs/estado/07-banco-de-dados-declarado.md
- **Checklist de conclusão:**
  - [ ] Dono confirma por escrito, com data, que o item DB-024 foi tratado conforme a especificação privada
  - [ ] Aprovação humana registrada (quem/quando) antes de executar
  - [ ] Estado anterior ou backup registrado antes de alterar
  - [ ] Inventário atualizado: DB-024 → resolvido (E010)
- **Evidência a anexar:** Confirmação escrita do dono com data e o número da PR do documento.
- **Rollback:** Reativar a conta só por decisão do dono.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E011. Administrador concedido por identificador fixo nas migrations: registrar a decisão do dono ou neutralizar

- **Rastreio:** EA-059, DB-018
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E009, E010, E013 · sequencial com E008, E012 (mesmo arquivo)
- **Objetivo de negócio:** O papel de administrador deixa de depender de um identificador escrito em arquivo sem dono conhecido.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D17
- **Contexto mínimo:** `supabase/migrations/20260419142059_881672e6-3dd6-4d35-bb2c-182dddcecb22.sql:1` concede o papel admin a um identificador fixo (achado 6 de `docs/estado/07`). Nenhuma migration posterior retira. Não se sabe de quem é a conta em produção. Decisão D17.
- **Escopo, fazer:**
  1. Condição: decisão D17 registrada. O dono confirma de quem é a conta, sem publicar o identificador.
  2. Se a conta deve ser admin: registrar a decisão em `docs/agentes/banco.md` e não criar migration.
  3. Se não deve: migration nova e idempotente que retira o papel admin daquele identificador; aplicação na E031.
  4. Nos dois casos: acrescentar ao guia a regra de não conceder papel por identificador fixo em migration.
- **Escopo, NÃO fazer:** Não editar a migration antiga. Não retirar o papel sem confirmar que resta outro administrador ativo.
- **Arquivos/objetos esperados:** supabase/migrations/20260419142059_881672e6-3dd6-4d35-bb2c-182dddcecb22.sql (só leitura); supabase/migrations/<nova>.sql (só se D17 mandar retirar); docs/agentes/banco.md
- **Checklist de conclusão:**
  - [ ] Decisão D17 registrada por escrito pelo dono: manter ou retirar o papel
  - [ ] Se retirar: a migration nova roda duas vezes seguidas em Postgres descartável sem erro, e a linha do papel some na primeira
  - [ ] Antes de aplicar: `SELECT count(*) FROM public.user_roles WHERE role='admin'` em produção → 2 ou mais
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E031
  - [ ] Inventário atualizado: EA-059, DB-018 → em andamento
- **Evidência a anexar:** Decisão do dono, número da PR e saída da validação.
- **Rollback:** Migration inversa: reinserir o papel admin para o identificador, com ON CONFLICT DO NOTHING.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E012. Publicar, em PR própria, as permissões das 4 consultas de Clima, do envio de notificação e a retirada do gatilho de dados fictícios

- **Rastreio:** EA-003, EA-004, DB-013, DB-016, DB-017, HK-027, CN-017, RM-019, VB-002
- **Onda / ordem:** Onda 1 · depois de E003 · paralelizável com E010, E013, E014 · sequencial com E008, E011, E031 (mesmo arquivo)
- **Objetivo de negócio:** O painel de Clima e os avisos de notificação voltam a funcionar, e novos cadastros deixam de gerar dados fictícios.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A PR #89 traz 4 migrations: permissão das 4 consultas de Clima, de `notify_user`, troca de 3 policies e retirada do gatilho `seed_first_user_data`. A terceira altera policies já removidas em `20260717120101_*.sql:3,8,14` e falha ao aplicar.
- **Escopo, fazer:**
  1. Rever o diff da #89 e avisar o dono e o autor que `20270107120200_policies_to_authenticated.sql` falha. Não escrever na branch.
  2. Se a #89 for corrigida e mergeada: fechar como resolvido por terceiros, com o número do merge.
  3. Senão: PR própria só com as 3 migrations válidas e, em `docs/agentes/banco.md`, a regra de GRANT explícito para função nova.
  4. Validar em Postgres descartável e pedir a aprovação do dono. A aplicação em produção é a E015.
- **Escopo, NÃO fazer:** Não incluir a migration das policies. Não apagar dado já semeado (isso é a E016). Não conceder nada a `anon`.
- **Arquivos/objetos esperados:** supabase/migrations/<novas>.sql (Clima, notify_user, retirada do gatilho); origin/copilot/fix-clima-rpc-grant-270104-1200 (só leitura); docs/agentes/banco.md
- **Checklist de conclusão:**
  - [ ] Descartável com todas as migrations: `has_function_privilege('authenticated','public.get_climate_metrics(uuid)','EXECUTE')` → true
  - [ ] Idem para `public.notify_user(uuid, text, text, text, text)` → true para `authenticated` e false para `anon`
  - [ ] `SELECT count(*) FROM pg_trigger WHERE tgname='seed_first_user_data_trigger'` no descartável → 0
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E015
  - [ ] Inventário atualizado: RM-019 → resolvido (E012)
- **Evidência a anexar:** Número da PR (ou do merge da #89) e saída das 3 consultas.
- **Rollback:** Migration inversa: REVOKE das 5 funções de `authenticated`. O gatilho de dados fictícios não volta.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
