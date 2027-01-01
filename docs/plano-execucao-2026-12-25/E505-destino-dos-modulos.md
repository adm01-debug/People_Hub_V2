# E505 - Destino dos modulos do People Hub V2 frente ao Departamento Pessoal V3

Data: 2027-01-31 - Base: main `07ba31e8f65f69c70c73f7e234c4f04ecdc834a7`. Branch: `copilot/feat-destino-modulos-e505-270101-1445`.
Autor: `copilot/dcef14a6` (ordem `PLANO-MESTRE/ORDENS/People_Hub_V2/E505.md`).

## Situacao

**Parcial.** Os 12 modulos listados na ordem foram localizados no repositorio, contados em producao (somente leitura, sem dado pessoal) e comparados ao Departamento Pessoal V3 (DP V3). **Nenhum item tem decisao do dono** ("levar" ou "descartar"), e os dois lados estao bloqueados:

- **E232 nao concluida** (`etapas.jsonl`: `E232 | pendente | Departamento_Pessoal_V3 | depende de E048, E224, E231`). A ordem E505 pede para fazer os passos 3-9 e **nao iniciar construcao**.
- **O DP V3 e outro repositorio** (`adm01-debug/Departamento_Pessoal_V3`, clone local `~/projetos/Departamento_Pessoal_V3`, ultimo commit `915ae2deef`). Pela ordem, o passo 10 manda entregar o documento e registrar `DEPENDE E505 | construcao no repositorio do DP: <itens>`. Nada foi escrito no DP.
- **Pendencia do dono sobre o futuro dos dois sites** (N52, `PENDENCIAS-2026-12-26.md:205`): "People Hub e My Place dentro do DP V3 - DEPENDE DO DONO". A fonte do catalogo (`itens-pessoas.jsonl:65`, "absorcao") diz: "Cada modulo com tela e dado no DP ou descarte aprovado pelo dono".
- **Vercel pausado** por contencao de gastos: nada foi publicado nem verificado em producao desde a pausa.

Nenhuma tela, migration ou dado do People Hub V2 foi alterado; nenhum dado foi apagado.

## Os 12 modulos

Recomendacao e sugestao tecnica; **nao vale como aval do dono**. A coluna "Decisao do dono" fica "aguardando o dono" para todos os itens. "Registros" = contagem obtida em producao pela funcao de leitura `consulta.py People_Hub_V2 "SELECT count(*) FROM public.<tabela>"` em 2027-01-31 (projeto `hncgwjbzdajfdztqgefe`); batem com a listagem completa de tabelas obtida no mesmo dia.

| # | Modulo | Tela e arquivo de origem (PH, `07ba31e8`) | Tabelas | Registros | Equivalente no DP V3 e evidencia (commit `915ae2deef`) | Recomendacao e motivo | Decisao do dono, data e local | Situacao |
|---|---|---|---|---|---|---|---|---|
| 1 | 1:1 (reunioes individuais) | Rota `/one-on-one/*` (`src/App.tsx:121`-132); `src/pages/OneOnOne.tsx` (359 linhas); componentes `src/components/oneonone/*` (`OneOnOneForm.tsx:38`, `OneOnOneCard.tsx`, `TopicsList.tsx`, `ActionsList.tsx`, `MeetingNotesEditor.tsx`, `ConfirmAttendanceButton.tsx`, `AgendaView.tsx`, `AgendaWeekGrid.tsx`, `AgendaDayList.tsx`, `AgendaMeetingChip.tsx`); hooks `useOneOnOneMutations.ts`, `useOneOnOnesList.ts` (janela de 12 meses, liderados diretos, KPI, realtime, RPC `get_one_on_one_metrics`), `useAgenda.ts`, `useOneOnOne.ts`; tipos `src/hooks/oneonone.types.ts` | `one_on_ones`, `one_on_one_topics`, `one_on_one_actions` | 1 / 0 / 0 | **Nenhum.** `src/App.tsx` do DP (linhas 211-943) nao tem rota de 1:1; nenhuma migration do DP (`supabase/migrations/`, ate `20261229130000_situacao_de_acesso.sql`) cria tabela `one_on_one*`; `types.ts` do DP (613 tabelas) nao as lista | **Levar.** Anexo do manual §8: nao absorvido. A rotina de 1:1 semanal existe para SDR e Closer (`DOMINIO/03-PESSOAS-E-ACESSOS.md:273,385`). Lacuna de regra: nao ha regra de visibilidade das anotacoes | aguardando o dono, local: ficha de decisao (mural) | Pendente - aguardando decisao do dono; nao iniciar construcao (E232 pendente; DP em outro repositorio) |
| 2 | Metas / OKR | Rotas `/metas/*`; `src/pages/Metas.tsx` (313 linhas); `src/components/objectives/*`; `src/lib/okr.ts`; hooks `useObjectivesList`, `useObjectiveMutations`, `useActionPlans` | `objectives`, `key_results`, `key_result_updates` (mais `action_plans`, `action_plan_tasks`) | 3 / 7 / 0 | **Absorvido conforme o manual §8** ("aba metas"). `types.ts` do DP tem `metas_okrs`. Falta conferir em campo o que a aba do DP cobre frente a OKR do PH (objetivo, resultado-chave, atualizacoes de progresso, planos de acao) - **nao verificado** | **Levar (complementar):** conferir o que falta na aba Metas do DP antes de portar. Decisao do dono pendente sobre marcar metas como nao medidas (`DECISOES.md` D-1 linha 313) | aguardando o dono | Pendente - aguardando decisao do dono; conferencia do DP nao verificada |
| 3 | PDI (plano de desenvolvimento individual) | Rotas `/pdi` e `/pdi/employee/:employeeId`; `src/pages/PDI.tsx` (225 linhas), `src/pages/PDIEmployee.tsx`; `src/components/pdi/*`; hooks `usePDIList`, `usePDIByEmployee`, `usePDIMutations` | `pdi_plans`, `pdi_actions` | 1 / 3 | **Absorvido conforme o manual §8.** O DP tem `pdi_plano_desenvolvimento` e `pdis` nos types e a migration `20261205090000_pdi_progresso.sql` (+ `verify`). Falta conferir o que a tela do DP cobre frente a acoes do PDI do PH - **nao verificado** | **Levar (conferir):** confirmar paridade antes de qualquer descarte | aguardando o dono | Pendente - aguardando decisao do dono; conferencia do DP nao verificada |
| 4 | Calibracao (sessoes, participantes, itens) | Rota `/avaliacao/*`; `src/pages/Avaliacao.tsx` (124 linhas); `src/components/calibration/*` (`CalibrationItemsTable.tsx`); hooks `useCalibration.ts`, `useEvaluationsList`, `useNineBox` | `calibration_sessions`, `calibration_participants`, `calibration_items`; relacionados do PH: `evaluation_cycles`, `evaluations`, `evaluation_ratings` (0/0/0), `nine_box_configs` (1), `nine_box_placements` (0) | 0 / 0 / 0 | **Parcial: so o nine-box.** O DP absorveu o nine-box (`vw_matriz_nine_box`, `ninebox_permissoes_homologacao`, rota `/avaliacao/ninebox-preview`, migrations `20261020090000_ninebox_edicao_feedback.sql`, `20261022090000_ninebox_conclusao_feedback_autorizada.sql`; `ciclos_avaliacao`, `competencias_matriz`, `competencias_config`, `feedbacks_360*`). **Calibracao nao existe** no DP: sem tabela `calibration_*` nem rota | **Levar a calibracao** (parte que nao existe no DP), mantendo o nine-box do DP | aguardando o dono | Pendente - aguardando decisao do dono; calibracao nao existe no DP |
| 5 | Sucessao | Rota `/sucessao` (`src/App.tsx`); `src/pages/Sucessao.tsx` (268 linhas); `src/components/succession/*` (`SuccessionPlanForm.tsx:33`, `SuccessionCandidateForm.tsx:40`, `SuccessionCandidatesList.tsx:20`, `TalentPoolsPanel.tsx:42`); hook `useSuccession.ts` (176 linhas; `handleSave` e CRUD completo) | `succession_plans`, `succession_candidates` | 0 / 0 | **Nenhum.** Sem rota, tabela ou migration de sucessao no DP; a palavra aparece so 2 vezes em seu texto/migrations | **Levar.** Anexo do manual §8. Lacunas de regra: quem pode ser indicado sucessor e quem ve a indicacao | aguardando o dono | Pendente - aguardando decisao do dono; dep E232 |
| 6 | Plano de carreira | Rota `/plano-carreira`; `src/pages/PlanoCarreira.tsx` (325 linhas; le `user_career_progress` e `career_steps`, `toggleRequirement` :105-130 inclui `requirements_status`); `src/hooks/useCareerProgress.ts`; `src/components/career/EvolutionCard.tsx` (le `user_career_progress` e `career_paths`) | `career_paths`, `career_steps`, `user_career_progress` | 2 / 10 / 1 | **Nenhum.** O `/cargos-salarios` do DP e PCS (`pcs_planos`, `pcs_avaliacoes_cargo`, `pcs_pesquisa_salarial`, `cargo_faixas_salariais`); `/treinamentos` e `treinamento_*` - assuntos distintos. Sem rota/tabela `career_*` no DP | **Levar.** Anexo do manual §8. Lacuna de regra: criterios de progressao de carreira (o PH hoje usa requisitos marcados a mao). O dado ficticio de carreira e os defeitos do inventario antigo foram corrigidos na main (PRs #42/#45, ver abaixo) | aguardando o dono | Pendente - aguardando decisao do dono; dep E232 |
| 7 | Banco de talentos | `src/components/succession/TalentPoolsPanel.tsx:42` dentro de `/sucessao`; hook `useSuccession.ts` (talent pools) | `talent_pools`, `talent_pool_members` | 0 / 0 | **Nenhum.** Sem tabela ou rota `talent*` no DP (`competencias_matriz` e outra coisa) | **Levar.** Anexo do manual §8. Lacunas de regra: quem entra no banco de talentos, por quanto tempo e com que consentimento | aguardando o dono | Pendente - aguardando decisao do dono; dep E232 |
| 8 | Reconhecimento / kudos | Rota `/reconhecimento`; `src/pages/Reconhecimento.tsx` (181 linhas); `src/components/recognition/*` (`RecognitionForm.tsx:34` grava em `recognitions` com pontuacao padrao 10 e faixa :45,:131-138; `RecognitionCard.tsx:21` grava/apaga `recognition_reactions` :326-328; `RecognitionLeaderboard.tsx:12` chama `rpc("get_recognition_metrics")`; `CompanyValuesPanel.tsx:39` le/grava `company_values`); hook `useRecognition.ts` (224 linhas) | `recognitions`, `recognition_reactions`, `company_values` (e `profiles`) | 0 / 0 / 5 | **Nenhum.** O `/premiacoes` do DP e remuneracao variavel (`variable_compensation`), nao reconhecimento entre colegas. Sem `recognition*` no DP | **Levar.** Anexo do manual §8. Lacuna de regra: limite de pontos que cada pessoa pode dar (`DECISOES.md:254`) | aguardando o dono | Pendente - aguardando decisao do dono |
| 9 | Patrimonio com o colaborador (devolucao de equipamentos) | **Origem: My Place `/patrimonio`** (manual §8). No PH nao ha pagina nem hook: `assets` e `asset_assignments` so aparecem em `src/integrations/supabase/types.ts` (declaradas, sem uso). `usePIM.ts` = dados pessoais (dependentes, enderecos, documentos), **nao e patrimonio** | `assets`, `asset_assignments` (so declaradas) | 0 / 0 | **Nenhum.** O manual §8 registra so a etapa "devolucao de equipamentos" no desligamento. `EPIsPage`/`AdminEpisFichasPage` do DP e EPI (conceito diferente) | **Levar se houver uso real; senao descartar com aval.** Importancia de uso **NAO VERIFICADA**. Ha 19 propostas sem resposta que incluem parametros do patrimonio (`06-REGRAS-E-DECISOES.md:800`) | aguardando o dono | Pendente - aguardando decisao do dono; fonte e My Place |
| 10 | Reserva de salas de reuniao | **Origem: My Place `/reservas`.** No PH: sem tabela e sem rota | Nenhuma | Tabela inexistente no PH | **Nenhum.** Sem tabela/rota de reservas no DP | **Nao construir agora, conforme DD-138**, registrada em 08/12 ("Reserva de sala de reuniao: nao se constroi agora", `06-REGRAS-E-DECISOES.md:109`). O anexo de 13/12 a recoloca como "esperando" (§6, X-03). **DD-138 nao e aval formal do dono para a E505**; o item continua aguardando decisao | aguardando o dono | Pendente - aguardando decisao do dono; DD-138 vigente, anexo pendente |
| 11 | Chamados (suporte interno) | **Origem: My Place `/chamados`.** No PH: sem tabela e sem rota | Nenhuma | Tabela inexistente no PH | **Nenhum.** O `/canal-etica` e `/notificacoes` do DP nao sao helpdesk | **Levar se houver uso real; senao descartar com aval.** Importancia e uso **NAO VERIFICADOS**; tambem nao foi verificado o volume no My Place | aguardando o dono | Pendente - aguardando decisao do dono; fonte e My Place |
| 12 | Banco de ideias | **Origem: My Place `/ideias`.** No PH: sem tabela e sem rota proprios. Existe o **canal de opiniao** (`src/hooks/useOpinionChannel.ts`: `opinion_channel_messages/replies/authors`, `converted_plan_id`, categorias "Ambiente de trabalho", "Lideranca", "Processos"; migration `20270107120000_opinion_channel_fix_role.sql`), mas ele **nao tem rota** em `src/App.tsx` e **nao foi confirmado como equivalente** ao banco de ideias | Nenhuma para banco de ideias. Canal de opiniao: `opinion_channel_messages`, `opinion_channel_replies`, `opinion_channel_authors` | Tabela inexistente no PH para banco de ideias. Canal de opiniao: as tabelas aparecem na listagem de producao, mas a contagem respondeu `ERROR 42P01: relation "public.opinion_channel_messages" does not exist` (idem replies/authors) - **nao obtido**; a checar | **Nenhum.** O servidor "Pipeline - Programa Ideias" do DP tem so cabecalho | **Levar se houver uso real; senao descartar com aval.** Importancia e uso **NAO VERIFICADOS**. Antes de decidir, esclarecer a relacao com o canal de opiniao do PH (nao confirmada) | aguardando o dono | Pendente - aguardando decisao do dono; fonte e My Place; canal de opiniao a esclarecer |

Resumo: **12 itens, todos aguardando o dono** - levados: 0/12; descartados com aval: 0/12. Recomendacao tecnica: levar 1:1, calibracao (parte ausente do DP), sucessao, plano de carreira, banco de talentos, reconhecimento; conferir o que falta em Metas e PDI; tratar patrimonio, chamados e banco de ideias conforme uso real a confirmar; reserva de salas tem DD-138 vigente.

## Mapeamento provisorio (so para os itens recomendados como levar)

Nada foi construido; este quadro orienta quando o dono decidir e o acesso ao repositorio do DP for dado.

- **Chave que identifica o colaborador:** no PH o dono do registro e `profiles.id` (usuario autenticado do Supabase, `auth.users`); nas tabelas do PH as chaves sao `created_by`/`user_id`/`employee_id`/`manager_id` para `profiles`. No DP o colaborador e `colaboradores` (coluna `colaborador_id`, e `empresa_id` por empresa). **A ligacao entre `profiles.id` (PH) e `colaboradores.id` (DP) NAO FOI VERIFICADA** - pode nao existir correspondencia 1:1 hoje. Os dois sistemas usam projetos Supabase diferentes; logo, a absorcao exige tabela de correspondencia ou a mesma pessoa de autenticacao, decisao de arquitetura do dono.
- **Campos (colunas do PH; equivalente no DP ainda nao verificado):**
  - 1:1 - `one_on_ones` (funcionario, lider, data/hora, status, `confirmed_at`), `one_on_one_topics` (tema, ordem, feito), `one_on_one_actions` (acao, responsavel, prazo, status).
  - Calibracao - `calibration_sessions` (ciclo, data, estado), `calibration_participants` (sessao, pessoa, papel), `calibration_items` (pessoa avaliada, posicao/ajuste, justificativa).
  - Sucessao - `succession_plans` (cargo/posicao alvo, estado), `succession_candidates` (plano, candidato, prontidao).
  - Plano de carreira - `career_paths` (nome), `career_steps` (trilha, nivel, `requirements`, `evolution_tips`, `expected_next_step_date`), `user_career_progress` (pessoa, passo, `requirements_status`, `started_at`).
  - Banco de talentos - `talent_pools` (nome), `talent_pool_members` (pool, pessoa).
  - Reconhecimento - `recognitions` (de quem, para quem, valor/empresa, pontos, comentario), `recognition_reactions` (reconhecimento, pessoa, tipo), `company_values` (nome, descricao). A pontuacao e um RPC `get_recognition_metrics`.
- **Permissoes:** o PH usa RLS nas tabelas e as telas sao protegidas por sessao/papeis; o DP usa `PermissionRoute permission="<recurso>.<acao>"` (ex.: `colaboradores.read`, `colaboradores.create`, `src/App.tsx:248,256`) e `exigirMfa`. Regras de acesso por modulo **nao existem** nos documentos de dominio consultados: `DOMINIO/regras/07-REGRAS-DE-NEGOCIO.md` e `10-ACESSO-E-SEGURANCA.md` nao existem fisicamente; em `DOMINIO/06-REGRAS-E-DECISOES.md` e `03-PESSOAS-E-ACESSOS.md` nao ha regra por modulo para estes 6 itens. Conforme a ordem (E506): **adotar o mais restritivo e registrar a pendencia**. Fala o RH - Gestao de Talentos sem titular proprio (`03-PESSOAS-E-ACESSOS.md:48,101`).
- **Contagem esperada a migrar:** igual a coluna "Registros" (PH): 1:1 = 1 sessao (+0 topicos, +0 acoes); calibracao = 0; sucessao = 0; carreira = 2 trilhas, 10 passos, 1 progresso; talentos = 0; reconhecimento = 0 registros, 5 valores da empresa. Conferir depois com `SELECT count(*)` origem x destino.

## Banco e versao

- **Versao declarada do PH:** ultima migration do repositorio `supabase/migrations/20270108090000_medical_certificates.sql` (rollback em `supabase/_superseded/rollback/20270108090000_medical_certificates.down.sql`; antes: `20270107120000_opinion_channel_fix_role.sql`, `20270106140000_i18n_translations_seed.sql`, `20270106130000_organization_settings.sql`, `20270106120000_notify_cron_failures_cron.sql`).
- **Versao efetiva em producao:** **NAO VERIFICADA** - a consulta de leitura nao acessa o historico de migrations aplicadas (`schema_migrations`); todas as tabelas acima existem em `information_schema.tables` (schema `public`), o que confirma as criacoes.
- **Achados fora do escopo dos 12** (anotados para a frente Bitrix24): existem em producao `bitrix24_config` e `bitrix24_sync_logs`, que **nao estao** declaradas em `src/integrations/supabase/types.ts`. Nao alterados.
- Proprio do schema PH consultado tambem contem tabelas do DP/outros (`admissao_tokens`, `admissoes`, `govbr_auth_state`, `autogov_br_sessions`, `rate_limits`, `idempotency_cache`).

## Inventario antigo reconferido (`07ba31e8`)

Os tres defeitos apontados nos inventarios antigos (`docs/estado/01-paginas-e-rotas.md:92-94,110`, `02-hooks-e-logica.md:36`) **ja estao corrigidos na main** (conforme `EXCLUIDOS.md`: EA-033/EA-084/HK-004 resolvido no PR #45; TS-008 acessibilidade de Metas e 1:1 no PR #42; TS-027 no PR #45):

- `OneOnOne.tsx`: `handleOpenMeeting` real (:144-150, usado em :236) - nao existe mais o handler vazio.
- `useCareerProgress.ts`: `EMPTY_PROGRESS` zerado (:17-27), `requirementsCompleted` calculado (:118), `countRequirements` real - sem "Junior II"/"Pleno I"/65%/184 dias/"Engenharia de Software" fixos e sem "fallback dinamico para demo".
- `PlanoCarreira.tsx`: usa `expected_next_step_date` para "Desde"/"Previsao" (:71-75,:185-187) e mostra o cargo real (:209) - nao ha mais "Definido"/"Requisito para o proximo" ou descricao fixa.

Nenhum outro defeito foi aberto por esta verificacao.

## Como a situacao foi conferida (casos de teste)

Todos com dados ficticios ou so contagem agregada; nenhum dado pessoal consultado.

| Caso | Resultado |
|---|---|
| Documento (12 linhas com evidencia e situacao) | 12 linhas no quadro acima, cada uma com tela/arquivo, tabelas, registros, equivalente no DP e situacao |
| Normal | Recomendacoes e evidencias de codigo e de tipos do DP registradas |
| Erro | Contagens que falharam: `opinion_channel_messages/replies/authors` -> `ERROR 42P01 relation does not exist` (registrado como "nao obtido"); nenhuma conclusao tirada delas |
| Vazio | Tabela inexistente no PH (salas, chamados, banco de ideias) registrada como "Tabela inexistente no PH", nao como zero |
| Limite | Contagem feita uma tabela por chamada, somente leitura; linhas de codigo citadas por numero |
| Sem permissao | Sem escrita no DP (outro repositorio) e sem escrita em producao; consultei apenas leitura |
| Repetido | Documento nao existia (`git grep E505 docs` vazio antes); nada duplicado |
| Dois ao mesmo tempo | Nenhum outro agente editou este documento nem o worktree; worktree criado por esta sessao a partir de `origin/main` |

## Lacunas de regra (nao criar regra que nao exista)

1:1 - visibilidade das anotacoes; plano de carreira - criterios de progressao; sucessao - quem pode ser indicado e quem ve; banco de talentos - entrada, prazo e consentimento; reconhecimento - limite de pontos (`DECISOES.md:254`); patrimonio - parametros e custodia (`06-REGRAS-E-DECISOES.md:800`); reserva de salas - DD-138. Tambem ficou sem dono formal o sistema de destino de cada item quando a absorcao for feita no repo do DP.

## Decisao pedida ao dono

Em uma linha no mural, item a item (pode ser uma linha so com todos): para cada um dos 12, **"levar"** (para o DP V3, construindo no repositorio do DP quando liberado) ou **"descartar"** (com o aval explicito). Silencio nao e aprovacao. A recomendacao tecnica esta na coluna "Recomendacao", mas nao substitui o aval.

## Testes e verificacoes

Documento somente leitura - sem codigo, sem migration.

| Comando | Saida |
|---|---|
| `git diff --check` | sem erros de espaco em branco |
| As verificacoes aplicaveis | ver saida na PR |

Nao verificado: build/testes nao foram necessarios (so documento); publicacao no Vercel (pausado); historico de migrations em producao; correspondencia `profiles.id` x `colaboradores.id`; uso real em producao dos itens originados no My Place; paridade de Metas e PDI no DP.

## Proxima etapa

Dependencias registradas no mural: `DEPENDE E505 | decisao do dono sobre os 12 itens / conclusao da E232 / acesso e definicao de construcao no repositorio do DP (Departamento_Pessoal_V3, outro repositorio)`. A construcao comeca pelo 1:1 (passo 11 da ordem), um modulo por vez, apenas depois do aval do dono e da E232 concluida.
