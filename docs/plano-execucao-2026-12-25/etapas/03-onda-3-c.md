# Onda 3: etapas E079 a E085

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 3: Religar o que deveria rodar sozinho: lembretes, alertas, webhooks, API pública e avisos do pulso.

### E079. Responder erro, e não sucesso, quando a consulta da API pública falha

- **Rastreio:** EA-068, EA-088, BE-018, AG-010
- **Onda / ordem:** Onda 3 · paralelizável com E077, E078, E081 · sequencial com E069, E070, E084, E090 (mesmo arquivo)
- **Objetivo de negócio:** Quem integra pela API pública recebe erro quando a consulta falha, em vez de sucesso com dado vazio.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A coluna errada foi corrigida na PR #47 (public-api/index.ts:42). As 3 consultas (linhas 40, 47 e 51) ainda fazem `const { data }` sem ler o erro: falha do banco sai como 200 com dado nulo e o registro de auditoria grava 200 (linhas 62-70). O catch da linha 57 transforma qualquer exceção em 403.
- **Escopo, fazer:**
  1. Ler `error` nas 3 consultas; se houver, definir status 500 e corpo com mensagem genérica, sem lançar exceção (o catch atual viraria 403).
  2. Manter a gravação em api_audit_log, agora com o status real.
  3. Acrescentar teste de contrato por leitura de fonte em hardening-lote3-contracts.test.ts: nenhuma consulta ignora `error`.
- **Escopo, NÃO fazer:** Não devolver a mensagem interna do banco ao chamador; não mudar escopos, colunas nem a validação do token.
- **Arquivos/objetos esperados:** supabase/functions/public-api/index.ts; src/test/regressions/hardening-lote3-contracts.test.ts
- **Checklist de conclusão:**
  - [ ] `rg -nF 'const { data } = await' supabase/functions/public-api/index.ts` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/hardening-lote3-contracts.test.ts` → passa
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Função publicada em produção (data de atualização registrada)
  - [ ] Inventário atualizado: EA-068, EA-088, BE-018, AG-010 → resolvido (E079)
- **Evidência a anexar:** Saída do rg e do teste de contrato.
- **Rollback:** Reverter a PR e publicar de novo a versão anterior da função.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E080. Verificar em banco descartável se criar e validar token de API funciona

- **Rastreio:** DB-010
- **Onda / ordem:** Onda 3 · sem dependência
- **Objetivo de negócio:** Saber, antes de qualquer correção, se o administrador consegue criar token de API e se a API pública consegue validá-lo.
- **Tipo:** verificacao · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** create_api_token e verify_api_token (20260717115813:26-53) chamam gen_random_bytes e digest sem schema, com search_path só em public. Nenhuma migration declara pgcrypto; no Supabase a extensão costuma ficar em outro schema. Se a chamada falhar, a API pública responde 401 a todo token (public-api/index.ts:29-31).
- **Escopo, fazer:**
  1. Subir o Postgres descartável com a imagem do Supabase (`pg-descartavel subir`) e criar nele a tabela api_tokens e as duas funções.
  2. Registrar em que schema está a pgcrypto e executar as consultas dos checks.
  3. Se a E002 liberou leitura de produção: registrar lá o schema da pgcrypto e a contagem de api_tokens (só o número).
  4. Fluxo: se alguma consulta falhar por função inexistente, seguir para a E081; senão, fechar DB-010 como não reproduzido.
- **Escopo, NÃO fazer:** Não escrever em produção; não criar token em produção para testar; não corrigir nada nesta etapa.
- **Arquivos/objetos esperados:** supabase/migrations/20260717115813_cb6b8070-56fb-4438-815c-8eb4978a660c.sql (só leitura)
- **Checklist de conclusão:**
  - [ ] `select n.nspname from pg_extension e join pg_namespace n on n.oid = e.extnamespace where e.extname = 'pgcrypto'` → registrar o schema (ou 0 linhas)
  - [ ] `select count(*) from public.verify_api_token('teste')` → 0 sem erro (passa) ou erro de função `digest` inexistente (falha): registrar
  - [ ] `begin; set local search_path = public; select length(gen_random_bytes(4)); rollback;` → 4 (passa) ou erro (falha): registrar
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: DB-010 → em andamento
- **Evidência a anexar:** Saída das 3 consultas e a versão da imagem usada no banco descartável.
- **Rollback:** Nada a desfazer: `pg-descartavel apagar <nome>` ao terminar.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E081. Se a verificação falhar: qualificar as chamadas de hash dos tokens de API

- **Rastreio:** DB-010
- **Onda / ordem:** Onda 3 · depois de E080 · paralelizável com E079, E082, E083
- **Objetivo de negócio:** O administrador volta a conseguir criar token de API e a API pública volta a aceitar token válido.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Condicional: só existe se a E080 registrou falha. As duas funções estão em 20260717115813:26-53 e não foram redefinidas depois. As permissões atuais vêm de 20260723153615 e 20260723162807 (verify_api_token só para o papel de serviço).
- **Escopo, fazer:**
  1. Condição: a E080 registrou falha. Se passou, fechar esta etapa como não aplicável.
  2. Migration nova: recriar as duas funções com o mesmo corpo, qualificando gen_random_bytes e digest com o schema lido na E080.
  3. Manter assinatura, SECURITY DEFINER e search_path; não repetir GRANT (CREATE OR REPLACE preserva as permissões).
  4. Antes de aprovar, se houver leitura de produção: comparar o corpo de lá (`pg_get_functiondef`) com o do repositório.
- **Escopo, NÃO fazer:** Não mover nem recriar a extensão; não mexer em permissões nem na tabela api_tokens; não aplicar em produção aqui (E091).
- **Arquivos/objetos esperados:** supabase/migrations/<timestamp novo>_<nome>.sql (novo); supabase/migrations/20260717115813_cb6b8070-56fb-4438-815c-8eb4978a660c.sql (só leitura)
- **Checklist de conclusão:**
  - [ ] Descartável, aplicar 2 vezes → `select count(*) from public.verify_api_token('teste')` = 0 sem erro
  - [ ] Descartável, sessão de administrador simulada: `select public.create_api_token('teste')` → JSON com `token` e `prefix`
  - [ ] `select has_function_privilege('authenticated', 'public.verify_api_token(text)', 'execute')` no descartável → false (permissão não mudou)
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E091
  - [ ] Inventário atualizado: DB-010 → em andamento
- **Evidência a anexar:** Saída das 3 consultas no banco descartável, antes e depois da migration.
- **Rollback:** Migration inversa: recriar as duas funções com o corpo de 20260717115813:26-53.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E082. Avisar os colaboradores sorteados em cada rodada do pulso

- **Rastreio:** RM-007, CN-001, RM-005
- **Onda / ordem:** Onda 3 · depois de E015 · paralelizável com E081, E083, E084
- **Objetivo de negócio:** O colaborador sorteado para a rodada do pulso passa a ser avisado de que tem uma pesquisa para responder.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** generate_pulse_occurrence (20260727130747:31-141) insere os sorteados e não avisa ninguém. O job diário a chama sem sessão de usuário. Lido hoje: notify_user (20260421173634:18) recusa chamada sem sessão e sem papel de serviço, então chamá-la direto pode abortar a rodada. ⚠ confirmar na execução, em banco descartável.
- **Escopo, fazer:**
  1. No descartável, chamar notify_user sem sessão, como o job faz, e registrar se aceita ou recusa.
  2. Migration nova (CREATE OR REPLACE com o mesmo corpo): após inserir os sorteados, avisar cada um com tipo `climate` e link `/clima`.
  3. O aviso tem de sair pelo job e pelo botão do administrador, e falha de aviso não pode desfazer a rodada.
  4. Se isso exigir alterar notify_user: parar e pedir decisão do dono. Incluir a migration no lote da E091.
- **Escopo, NÃO fazer:** Não mudar o sorteio, a cadência nem as permissões; não enviar e-mail; não alterar notify_user sem aprovação própria.
- **Arquivos/objetos esperados:** supabase/migrations/<timestamp novo>_<nome>.sql (novo); supabase/migrations/20260727130747_65422719-0fbc-406d-9027-3b5819e88279.sql (só leitura); supabase/migrations/20260421173634_6d6c2d63-0963-491a-b5dc-5d06f274e08c.sql (só leitura)
- **Checklist de conclusão:**
  - [ ] Descartável, sem sessão: `select public.generate_pulse_occurrence('<pulso de teste>')` → devolve id e `notifications` ganha 1 linha `climate` por sorteado
  - [ ] Mesma chamada repetida → devolve NULL e a contagem de `notifications` não muda
  - [ ] Descartável, sessão de administrador simulada: mesma função com `_force` = true → rodada criada e avisos gravados
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E091
  - [ ] Inventário atualizado: CN-001, RM-005 → resolvido (E082)
- **Evidência a anexar:** Saída das 3 chamadas no banco descartável e o resultado do teste de notify_user sem sessão.
- **Rollback:** Migration inversa: recriar generate_pulse_occurrence com o corpo de 20260727130747:31-141.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E083. Ligar o resumo mensal de engajamento que já existe na função de IA

- **Rastreio:** RM-025, CN-012, RM-023
- **Onda / ordem:** Onda 3 · depois de E019, E020 · paralelizável com E081, E082, E084
- **Objetivo de negócio:** O RH passa a gerar, com um clique, o resumo mensal de engajamento por time que a função de IA já sabe produzir.
- **Tipo:** codigo-front · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D23
- **Contexto mínimo:** engagement-insights aceita `monthly_summary` (index.ts:25,284,305) e nenhuma tela o pede: em src só existe o tipo (useEngagementInsights.ts:8). As abas de Risco e Liderança já usam `useGenerateInsight` (EngagementRiskTab.tsx:49-71). O retorno traz título, leitura por time e recomendações (useEngagementInsights.ts:49-56).
- **Escopo, fazer:**
  1. Só depois de E019 e E020. Criar o cartão `Resumo do mês` na aba Visão Geral de Clima, visível só para administrador, como as abas de IA.
  2. O botão chama `generate('monthly_summary', period)` e mostra o retorno; tratar carregando, erro e amostra insuficiente.
  3. Teste do componente com o hook simulado: o clique pede `monthly_summary`; a resposta `sem_amostra` mostra o aviso.
  4. Se D23 = automático mensal: parar e pedir nova especificação (custo recorrente de IA); não agendar nada aqui.
- **Escopo, NÃO fazer:** Não criar agendamento nem tabela; não mudar a função de servidor; não mostrar o cartão a quem não é administrador.
- **Arquivos/objetos esperados:** src/components/clima/<cartão novo>.tsx (novo); src/pages/Clima.tsx; src/test/regressions/<novo teste>.test.tsx
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/test/regressions/<novo teste>.test.tsx` → passa
  - [ ] `rg -n 'monthly_summary' src/components src/pages` → 1 ou mais ocorrências
  - [ ] Em produção, como administrador: Clima, Visão Geral, gerar o resumo → resumo exibido ou aviso de amostra insuficiente (evidência: captura e log de rede 200)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: RM-025, CN-012, RM-023 → resolvido (E083)
- **Evidência a anexar:** Saída do teste e captura do cartão em produção com o log de rede.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E084. Publicar em tempo real a tabela de insights e cruzar em teste toda tabela assinada com as publicadas

- **Rastreio:** LC-013
- **Onda / ordem:** Onda 3 · paralelizável com E082, E083, E085 · sequencial com E069, E070, E079, E090 (mesmo arquivo)
- **Objetivo de negócio:** As abas de IA de Clima passam a se atualizar sozinhas quando um resultado novo é salvo, e o defeito não volta sem o teste acusar.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** useEngagementInsights.ts:320-321 assina `ai_insights` e nenhuma das migrations que citam a tabela (20260728170000, 20261230153000) a publica em tempo real: o canal conecta e nenhum evento chega. É o defeito já corrigido para duas tabelas em 20260728120000. Hoje é a única tabela assinada fora da publicação.
- **Escopo, fazer:**
  1. Migration nova no molde de 20260728120000, com a lista `ARRAY['ai_insights']` (idempotente).
  2. Estender hardening-lote3-contracts.test.ts:10-27: extrair toda tabela assinada em src e exigir que conste em migration de publicação.
  3. O teste cobre as três formas usadas: `table:` em createRealtimeChannel, `.channel().on(...)` direto e a lista REALTIME_TABLES.
  4. Incluir a migration no lote da E091.
- **Escopo, NÃO fazer:** Não mudar política de acesso de ai_insights; não publicar tabela que nenhum código assina; não editar migration antiga.
- **Arquivos/objetos esperados:** supabase/migrations/<timestamp novo>_<nome>.sql (novo); src/test/regressions/hardening-lote3-contracts.test.ts; src/hooks/useEngagementInsights.ts (só leitura)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/test/regressions/hardening-lote3-contracts.test.ts` → passa; em cópia local sem a migration nova → falha citando `ai_insights`
  - [ ] Descartável, aplicar 2 vezes → `select count(*) from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'ai_insights'` = 1
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E091
  - [ ] Inventário atualizado: LC-013 → em andamento
- **Evidência a anexar:** Saída do teste com e sem a migration e a consulta no banco descartável.
- **Rollback:** Migration inversa: `ALTER PUBLICATION supabase_realtime DROP TABLE public.ai_insights`.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E085. Confirmar a publicação da função de insights e da chave do serviço de IA

- **Rastreio:** RM-030
- **Onda / ordem:** Onda 3 · depois de E019, E020, E004 · paralelizável com E083, E084, E086
- **Objetivo de negócio:** O RH passa a ter certeza de que as análises de IA de Clima funcionam em produção, e não só no repositório.
- **Tipo:** operacional · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Não há fluxo automático que publique funções (docs/agentes/lovable.md:43-47). engagement-insights responde 500 se a chave do serviço de IA faltar (index.ts:198-199). Ninguém confirmou se a função está publicada na versão da main nem se a chave existe. Só faz sentido depois das correções de anonimato (E019 e E020).
- **Escopo, fazer:**
  1. Pré-condição: E019 e E020 mergeadas. Usar a leitura da E004 (funções publicadas e nomes dos segredos).
  2. Agente prepara o roteiro: conferir no painel a data da versão publicada de engagement-insights e o nome LOVABLE_API_KEY nos segredos.
  3. Dono executa, publica a versão da main se estiver atrás e confirma por escrito.
  4. Agente acompanha uma geração de teste pela aba Risco de engajamento e registra o resultado.
- **Escopo, NÃO fazer:** Não registrar o valor da chave; não publicar antes de E019 e E020; não gerar análises em volume (cada geração tem custo).
- **Arquivos/objetos esperados:** nenhum arquivo do repositório (painel: funções publicadas e segredos); supabase/functions/engagement-insights/index.ts (só leitura)
- **Checklist de conclusão:**
  - [ ] Painel: engagement-insights com data de publicação posterior ao merge de E019 e E020 (evidência: captura sem valores de segredo)
  - [ ] Em produção, como administrador: Clima, Risco de engajamento, gerar análise → 200, sem a mensagem `LOVABLE_API_KEY não configurada` (evidência: log de rede)
  - [ ] Aprovação humana registrada (quem/quando) antes de executar
  - [ ] Estado anterior ou backup registrado antes de alterar
  - [ ] Inventário atualizado: RM-030 → resolvido (E085)
- **Evidência a anexar:** Captura do painel (sem valores), confirmação do dono e log de rede da geração de teste.
- **Rollback:** Dono republica a versão anterior da função pelo painel; a chave fica como estava.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
