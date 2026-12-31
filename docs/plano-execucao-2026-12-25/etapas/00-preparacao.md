# Preparação: etapas E001 a E005

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da fase: Saber em que pé estão a main, as PRs abertas e o banco de produção antes de mexer em qualquer coisa.

### E001. Revalidar a main, as PRs abertas e o resultado dos checks antes de começar

- **Rastreio:** BE-035, PR-028, AG-032
- **Onda / ordem:** Preparação · sem dependência
- **Objetivo de negócio:** O dono e os agentes partem de um retrato conferido do sistema, sem refazer o que outro agente já entregou.
- **Tipo:** verificacao · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A auditoria é de 16/08/2026 e não rodou a suíte de testes. Em 31/12/2026 a main estava em `3314c61`, com checks verdes, e havia 7 PRs abertas (#81, #82, #83, #85, #86, #87, #89). O `ci.yml:26-27` roda `npm run test`. A branch `contexto` não foi lida.
- **Escopo, fazer:**
  1. Registrar o HEAD da main e o estado de cada uma das 7 PRs (aberta, mergeada ou fechada), com data.
  2. Ler o passo Test da última execução do `ci.yml` na main e anotar arquivos, testes passados e pulados.
  3. Ler a data do último commit da branch `contexto` e se o `00-INDEX.md` dela traz a fonte do banco.
  4. Fluxo: PR que já entrou → marcar os itens dela como resolvido por terceiros. Main vermelha → parar e avisar o dono.
- **Escopo, NÃO fazer:** Não corrigir nada, não mergear PR e não escrever em branch alheia nesta etapa.
- **Arquivos/objetos esperados:** .github/workflows/ci.yml; .github/workflows/contexto.yml; AGENTS.md
- **Checklist de conclusão:**
  - [ ] `git rev-parse --short origin/main` → hash registrado; se não for `3314c61`, anexar `git log 3314c61..origin/main --oneline`
  - [ ] Consulta à API do GitHub das PRs #81, #82, #83, #85, #86, #87 e #89 → estado de cada uma registrado, uma por linha
  - [ ] Log do passo Test da última execução do CI na main → números de arquivos, testes passados e pulados registrados
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: BE-035, AG-032 → resolvido (E001)
- **Evidência a anexar:** Tabela com HEAD, estado das 7 PRs, números da suíte e data da branch contexto.
- **Rollback:** Não se aplica: etapa somente de leitura.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E002. Confirmar os acessos que o plano exige: banco em leitura, painel, Vercel e segredos do GitHub

- **Rastreio:** EA-074, AG-001, AG-012, DB-009, LB-002
- **Onda / ordem:** Preparação · depois de E001
- **Objetivo de negócio:** O dono sabe, antes de qualquer mudança, quais acessos existem e quais etapas ficam paradas por falta deles.
- **Tipo:** verificacao · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D01
- **Contexto mínimo:** Ninguém leu o banco de produção. O guia `docs/agentes/banco.md` diz que não há conector de SQL do projeto e que o dono aplica SQL à mão. O job do banco em `types-sync.yml:110-124` sai só com aviso quando falta o secret `SUPABASE_DB_URL`. Depende da decisão D01.
- **Escopo, fazer:**
  1. Perguntar ao dono (D01) o que foi liberado: leitura do banco, painel do Supabase, Vercel e segredos do GitHub.
  2. Para cada acesso liberado, fazer uma leitura inofensiva que prove que funciona e registrar o resultado, nunca o valor.
  3. Fluxo: sem leitura do banco → marcar E003, E004, E005 e dependentes como bloqueadas e avisar o dono. Com leitura → seguir.
- **Escopo, NÃO fazer:** Não criar usuário, chave nem secret: só confirmar o que o dono liberou. Nunca registrar valor de credencial.
- **Arquivos/objetos esperados:** docs/agentes/banco.md; docs/agentes/contexto-ia.md; .github/workflows/types-sync.yml; scripts/supabase_snapshot/README.md
- **Checklist de conclusão:**
  - [ ] `SELECT 1` no banco oficial com o acesso liberado → 1 linha; nome do usuário de conexão registrado, sem senha
  - [ ] Última execução agendada do `types-sync.yml` → registrado se o job do banco gerou os tipos ou saiu com o aviso de secret ausente
  - [ ] Dono confirma por escrito, item a item, os 4 acessos (banco em leitura, painel, Vercel, segredos do GitHub) → registro com data
  - [ ] Acesso de leitura autorizado pelo dono registrado (quem/quando) antes de consultar
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: EA-074, AG-001, AG-012 → resolvido (E002)
- **Evidência a anexar:** Tabela acesso × liberado (sim ou não) × prova de leitura, com data e quem confirmou.
- **Rollback:** Não se aplica: etapa somente de leitura.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E003. Ler no banco de produção se as 49 funções têm permissão de execução para usuário logado

- **Rastreio:** EA-006, EA-092, VB-003, PR-026, HK-026
- **Onda / ordem:** Preparação · depois de E002
- **Objetivo de negócio:** Fica provado se colaboradores e gestores estão com telas quebradas em produção ou se o banco difere do repositório.
- **Tipo:** verificacao · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D01
- **Contexto mínimo:** Pelas migrations, 49 funções terminam sem permissão de execução para usuário logado (`docs/estado/11-verificacao-banco.md`, seção A5), entre elas `has_role` (`20260723153721_*.sql:4-8`). O site chama 23 delas. Ninguém consultou produção.
- **Escopo, fazer:**
  1. Recalcular a lista das 49 funções, com assinatura, lendo GRANT e REVOKE das migrations em ordem cronológica.
  2. Rodar em produção, só leitura, `has_function_privilege('authenticated', <assinatura>, 'EXECUTE')` para cada uma.
  3. Conferir também se existem e com que permissão `create_api_token`, `get_my_competency_radar` e `get_okr_metrics`.
  4. Fluxo: `has_role` sem permissão → telas quebradas, priorizar E013. Com permissão → produção diverge; E012 a E014 versionam.
- **Escopo, NÃO fazer:** Não executar GRANT, REVOKE nem qualquer escrita. Não chamar as funções: só consultar o catálogo.
- **Arquivos/objetos esperados:** docs/estado/11-verificacao-banco.md; supabase/migrations/20260723153721_0470eb19-a51b-4fdb-a5a8-f4b319d0a58c.sql; supabase/migrations/20260514211540_38d93f60-1eab-41aa-92a5-0269e0aed4a7.sql
- **Checklist de conclusão:**
  - [ ] `SELECT has_function_privilege('authenticated','public.has_role(uuid, app_role)','EXECUTE')` em produção → valor registrado
  - [ ] Mesma consulta para as 49 funções, com `to_regprocedure` para não abortar → tabela de 49 linhas: true, false ou ausente
  - [ ] `SELECT to_regprocedure(...)` das 3 funções citadas no passo 3 → existência e permissão registradas
  - [ ] Acesso de leitura autorizado pelo dono registrado (quem/quando) antes de consultar
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: EA-006, EA-092, VB-003, PR-026 → resolvido (E003)
- **Evidência a anexar:** Tabela das 49 funções com o resultado em produção e a data da consulta.
- **Rollback:** Não se aplica: etapa somente de leitura.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E004. Ler no banco e no painel as tarefas agendadas, os segredos existentes e as funções publicadas

- **Rastreio:** EA-016, EA-075, DB-008, BE-058, VM-020, BE-057, BE-059, AG-024, VM-013
- **Onda / ordem:** Preparação · depois de E002
- **Objetivo de negócio:** O dono sabe quais rotinas automáticas existem e rodam de fato, e quais funções de servidor estão no ar.
- **Tipo:** verificacao · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D01
- **Contexto mínimo:** As migrations da main agendam 6 tarefas e 4 PRs abertas agendam mais 4; há indício de tarefas criadas direto no banco. São 14 pastas em `supabase/functions` e nenhum workflow as publica. Nada disso foi visto em produção.
- **Escopo, fazer:**
  1. Ler `cron.job` (nome, agenda, ativo) e o último resultado por tarefa em `cron.job_run_details`; comparar com as migrations.
  2. No painel: listar as funções publicadas, a data de atualização e o `verify_jwt` de cada uma; comparar com as 14 pastas.
  3. Conferir só a existência de `CRON_SECRET`, `LOVABLE_API_KEY`, `RESEND_API_KEY`, `TRAINING_SECONDARY_OFFSETS` e `cron_secret` (Vault).
  4. Fluxo: tarefa fora das migrations (ex.: `analyze_hot_tables`) → anotar para a Onda 3. Função publicada sem pasta → avisar o dono.
- **Escopo, NÃO fazer:** Não registrar valor de segredo nem o texto do comando das tarefas. Não agendar, desagendar nem publicar nada.
- **Arquivos/objetos esperados:** supabase/functions/; supabase/config.toml; supabase/migrations/ (chamadas `cron.schedule`); docs/agentes/lovable.md
- **Checklist de conclusão:**
  - [ ] `SELECT jobname, schedule, active FROM cron.job ORDER BY jobname` → lista registrada e comparada com as 6 tarefas das migrations
  - [ ] `SELECT jobid, status, max(end_time) FROM cron.job_run_details GROUP BY 1,2` → último resultado por tarefa registrado
  - [ ] Painel: tabela função × publicada × data × `verify_jwt` com as 14 pastas; segredos só por nome (existe ou não existe)
  - [ ] Acesso de leitura autorizado pelo dono registrado (quem/quando) antes de consultar
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: EA-016, DB-008, BE-058, VM-020, BE-057, AG-024 → resolvido (E004)
- **Evidência a anexar:** Três tabelas: tarefas agendadas, funções publicadas e segredos por nome (existe ou não).
- **Rollback:** Não se aplica: etapa somente de leitura.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E005. Ler no banco quais migrations estão aplicadas e o estado real de RLS, sobrecargas, buckets e dados de demonstração

- **Rastreio:** DB-025, AG-009, DB-021, DB-022, DB-026, VB-001, DB-017
- **Onda / ordem:** Preparação · depois de E002
- **Objetivo de negócio:** O dono sabe o que do repositório está de fato aplicado no banco e se os dados pessoais estão protegidos.
- **Tipo:** verificacao · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D01
- **Contexto mínimo:** Há 174 migrations na main e nenhum registro confiável de aplicação (`docs/agentes/banco.md`). 8 tabelas `employee_*` recebem RLS por SQL dinâmico (`20260717114339_*.sql:168-192`). O gatilho `seed_first_user_data` cria dados de demonstração no primeiro cadastro.
- **Escopo, fazer:**
  1. Ler `supabase_migrations.schema_migrations`; se não existir, comparar por objeto (tabelas, funções, policies) com as migrations.
  2. Ler `relrowsecurity` e a contagem de policies das 8 tabelas `employee_*`, e as sobrecargas de `get_security_audit_log`.
  3. Ler buckets e policies de Storage; contar perfis marcados `(demo)` para saber se o gatilho de dados fictícios já disparou.
  4. Fluxo: tabela `employee_*` sem RLS → avisar o dono no mesmo dia e abrir migration corretiva. Demonstração > 0 → E016 vale.
- **Escopo, NÃO fazer:** Não listar dado pessoal: só contagens e nomes de objeto. Não aplicar migration nem alterar nada.
- **Arquivos/objetos esperados:** supabase/migrations/20260717114339_004c34fa-1046-4e8e-a3fb-40c6d25d2bf3.sql; supabase/migrations/20260717115558_3c9363f8-09d2-45c5-a04b-32d35b706b9e.sql; docs/agentes/banco.md; scripts/supabase_snapshot/snapshot.py
- **Checklist de conclusão:**
  - [ ] `SELECT relname, relrowsecurity FROM pg_class WHERE relkind='r' AND relname LIKE 'employee%'` → as 8 da lista (`:172-174`) com `true`, 3 policies cada
  - [ ] `SELECT count(*) FROM pg_proc WHERE proname='get_security_audit_log'` → número registrado (2 indica versão antiga sobrando)
  - [ ] `SELECT count(*) FROM public.profiles WHERE full_name LIKE '%(demo)%'` → número registrado; 0 = gatilho não disparou
  - [ ] Acesso de leitura autorizado pelo dono registrado (quem/quando) antes de consultar
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: DB-025, DB-021, DB-026 → resolvido (E005)
- **Evidência a anexar:** Lista de migrations aplicadas × pendentes e as contagens de RLS, sobrecargas, buckets e demonstração.
- **Rollback:** Não se aplica: etapa somente de leitura.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
