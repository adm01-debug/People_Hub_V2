# Onda 7: etapas E169 a E176

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 7: Cobrir com testes os módulos de RH que hoje não têm nenhum e entregar o que depende de decisão do dono.

### E169. Testar sucessão e reconhecimento, que não têm nenhum teste

- **Rastreio:** TS-024, TS-025
- **Onda / ordem:** Onda 7 · paralelizável com E167, E168, E170
- **Objetivo de negócio:** Mapa de sucessão, 9-box, calibração e reconhecimento ganham teste: erro em decisão de carreira ou em pontos passa a reprovar no CI.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Nenhum teste cobre src/pages/Sucessao.tsx, src/pages/Reconhecimento.tsx nem os hooks useSuccession, useNineBox, useCalibration e useRecognition. O quadrante do 9-box vem da RPC e é normalizado em useNineBox.ts:58-104. As travas de envio estão em useRecognition.ts:268-281.
- **Escopo, fazer:**
  1. Criar src/hooks/__tests__/useNineBox.test.tsx: linha da RPC vira pessoa com quadrantes 1 a 3; valor fora da faixa vira null; sem ciclo, não consulta.
  2. Criar src/hooks/__tests__/useRecognition.test.tsx: mensagem com menos de 3 letras e reconhecer a si mesmo não gravam; envio válido leva sender_id.
  3. Criar testes de useSuccession e useCalibration: salvar com id chama update, sem id chama insert, e erro do banco devolve false.
  4. Criar src/pages/__tests__/Sucessao.test.tsx e Reconhecimento.test.tsx: a página monta, mostra o título e troca para a segunda aba.
- **Escopo, NÃO fazer:** Não alterar hooks, páginas nem RPC. Se o teste revelar defeito, registrar item novo em vez de corrigir aqui.
- **Arquivos/objetos esperados:** src/hooks/__tests__/useNineBox.test.tsx (novo); src/hooks/__tests__/useRecognition.test.tsx (novo); src/hooks/__tests__/useSuccession.test.tsx e useCalibration.test.tsx (novos); src/pages/__tests__/Sucessao.test.tsx (novo); src/pages/__tests__/Reconhecimento.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/hooks/__tests__ src/pages/__tests__` → passa
  - [ ] `rg -l "hooks/use(Succession|NineBox|Calibration|Recognition)" src -g '*.test.*' | wc -l` → 4 ou mais
  - [ ] `ls src/pages/__tests__/Sucessao.test.tsx src/pages/__tests__/Reconhecimento.test.tsx` → os 2 arquivos existem
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-024, TS-025 → resolvido (E169)
- **Evidência a anexar:** Saída do vitest com os casos novos e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E170. Testar os cálculos do People Analytics

- **Rastreio:** TS-026
- **Onda / ordem:** Onda 7 · depois de E108 · paralelizável com E168, E169, E171
- **Objetivo de negócio:** Indicadores de RH mostrados à diretoria (quadro de pessoal, metas, clima) ficam protegidos: resposta incompleta do banco não derruba a tela.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** src/pages/PeopleAnalytics.tsx, src/hooks/usePeopleAnalytics.ts e src/hooks/useHeadcount.ts não aparecem em nenhum teste. Os números vêm prontos da RPC get_people_analytics. O navegador só normaliza a resposta (usePeopleAnalytics.ts:60-91) e barra quem não é admin ou gestor (:97-108).
- **Escopo, fazer:**
  1. Criar src/hooks/__tests__/usePeopleAnalytics.test.tsx: resposta completa passa intacta; resposta parcial vira listas vazias e zeros; erro vira error.
  2. No mesmo arquivo: colaborador sem papel de admin ou gestor não chama a RPC. Definir o papel pelo mock de login ajustado na E133.
  3. Criar src/hooks/__tests__/useHeadcount.test.tsx: lê v_headcount_por_departamento em ordem decrescente e devolve [] quando vazia.
  4. Criar src/pages/__tests__/PeopleAnalytics.test.tsx: a página monta e mostra o título com o mock padrão.
- **Escopo, NÃO fazer:** Não mover cálculo para o navegador nem mexer na RPC. O teste fixa o comportamento que existe depois da E108.
- **Arquivos/objetos esperados:** src/hooks/__tests__/usePeopleAnalytics.test.tsx (novo); src/hooks/__tests__/useHeadcount.test.tsx (novo); src/pages/__tests__/PeopleAnalytics.test.tsx (novo); src/hooks/usePeopleAnalytics.ts (leitura); src/hooks/useHeadcount.ts (leitura)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/hooks/__tests__/usePeopleAnalytics.test.tsx src/hooks/__tests__/useHeadcount.test.tsx src/pages/__tests__/PeopleAnalytics.test.tsx` → passa
  - [ ] `rg -l "hooks/usePeopleAnalytics|hooks/useHeadcount" src -g '*.test.*' | wc -l` → 2 ou mais
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-026 → resolvido (E170)
- **Evidência a anexar:** Saída do vitest com os casos novos e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E171. Testar login, redefinição de senha e as páginas sem nenhum teste

- **Rastreio:** TS-032
- **Onda / ordem:** Onda 7 · depois de E133 · paralelizável com E169, E170, E172
- **Objetivo de negócio:** Entrar no sistema, redefinir a senha e abrir o próprio perfil passam a ter teste: quebra na porta de entrada reprova no CI.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** 7 páginas não têm referência em teste: AdminFeatureFlags, MeuPerfil, NotFound, PeopleAnalytics, Reconhecimento, ResetPassword e Sucessao. Auth.tsx só aparece como texto de rota em routes-smoke.test.tsx:336. As 3 de domínio ficam em E169 e E170. O mock de Supabase não tem resetPasswordForEmail nem updateUser.
- **Escopo, fazer:**
  1. Criar src/pages/__tests__/Auth.test.tsx: e-mail inválido e senha com menos de 8 caracteres (Auth.tsx:15-16) não chamam o login; erro vira aviso.
  2. Criar src/pages/__tests__/ResetPassword.test.tsx: senhas diferentes (:36) e senha curta (:12) não chamam updateUser; senha válida chama 1 vez.
  3. Criar testes de MeuPerfil, NotFound e AdminFeatureFlags: a página monta e mostra o título. O que faltar no mock de auth é simulado no próprio teste.
- **Escopo, NÃO fazer:** Não alterar as páginas nem as regras de senha. Não usar e-mail ou senha reais nos testes, só valores fictícios.
- **Arquivos/objetos esperados:** src/pages/__tests__/Auth.test.tsx (novo); src/pages/__tests__/ResetPassword.test.tsx (novo); src/pages/__tests__/MeuPerfil.test.tsx (novo); src/pages/__tests__/NotFound.test.tsx (novo); src/pages/__tests__/AdminFeatureFlags.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/pages/__tests__` → passa
  - [ ] `ls src/pages/__tests__/{Auth,ResetPassword,MeuPerfil,NotFound,AdminFeatureFlags}.test.tsx | wc -l` → 5
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-032 → resolvido (E171)
- **Evidência a anexar:** Saída do vitest com os casos novos e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E172. Estender a checagem de acessibilidade a mais páginas e nomear cada caso

- **Rastreio:** TS-030, TS-009
- **Onda / ordem:** Onda 7 · paralelizável com E170, E171, E173
- **Objetivo de negócio:** Mais telas passam pela checagem automática de acessibilidade e, quando ela falha, o resultado diz qual tela falhou.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** src/test/a11y/pages.test.tsx:28-37 cobre 8 das 33 páginas. O caso em :40 tem o mesmo nome para todas, então a saída mostra 8 linhas iguais. A regra de contraste segue desligada (:19-24) e esse ponto é tratado na E194.
- **Escopo, fazer:**
  1. Trocar o título fixo do caso (:40) por um que inclua o nome da página, usando o primeiro elemento de cada par do array.
  2. Acrescentar ao array (:28-37), uma por vez: Ponto, AusenciasWorkflow, Organizacao, Sucessao, Reconhecimento e Configuracoes.
  3. Página que não montar com os mocks atuais fica fora e é listada na PR. Violação real encontrada: corrigir o mínimo no componente da tela.
- **Escopo, NÃO fazer:** Não religar a regra de contraste, não trocar de ferramenta e não incluir páginas além das seis.
- **Arquivos/objetos esperados:** src/test/a11y/pages.test.tsx; ⚠ confirmar: componentes das 6 telas, só se a checagem apontar violação
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/test/a11y/pages.test.tsx` → passa, com 14 casos ou com as páginas deixadas de fora justificadas na PR
  - [ ] `npx vitest run src/test/a11y/pages.test.tsx --reporter=verbose | rg -c "Ponto|Sucessao"` → 2 ou mais
  - [ ] `rg -c "color-contrast" src/test/a11y/pages.test.tsx` → igual ao valor de antes da PR (regra inalterada)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-030, TS-009 → resolvido (E172)
- **Evidência a anexar:** Saída detalhada do vitest com o nome de cada página e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E173. Cobrir com teste de contrato os hooks restantes sem nenhuma referência

- **Rastreio:** TS-007
- **Onda / ordem:** Onda 7 · depois de E160, E161, E162, E163, E164, E165, E166, E167, E168, E169, E170 · paralelizável com E171, E172, E174
- **Objetivo de negócio:** Os hooks que sobraram sem nenhum teste ganham ao menos uma checagem de contrato, para que mudança de regra não passe em silêncio.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Em 31/12/2026, 48 dos 80 arquivos de src/hooks/*.ts* não eram importados por nenhum teste (3 são módulos só de tipos). As etapas E160 a E170 cobrem os de domínio. Sobram utilitários e diagnósticos, como useDebounce, useViewPreferences, useRealtimeStatus e usePIM. ⚠ Recalcular a lista na execução.
- **Escopo, fazer:**
  1. Rodar o comando do primeiro check e salvar a lista do dia. Módulos só de tipos (*.types.ts) ficam fora, com a justificativa escrita na PR.
  2. Para cada hook da lista: 1 arquivo em src/hooks/__tests__/ com o contrato mínimo (o que consulta e o que devolve com dados, vazio e erro).
  3. Dividir em PRs de até 10 hooks, para o CI apontar a falha com clareza.
- **Escopo, NÃO fazer:** Não refatorar hook para facilitar teste e não repetir o que E160 a E170 já cobriram.
- **Arquivos/objetos esperados:** src/hooks/__tests__/ (arquivos novos, um por hook da lista do dia); src/test/mocks/supabase.ts (leitura); ⚠ confirmar: lista recalculada na execução
- **Checklist de conclusão:**
  - [ ] `for f in src/hooks/*.ts*; do b=$(basename ${f%.*}); rg -q -g '*.test.*' "/$b[\"']" src || echo $b; done` → só nomes terminados em .types
  - [ ] `npx vitest run src/hooks` → passa
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-007 → resolvido (E173)
- **Evidência a anexar:** Lista de antes e depois do comando de contagem e os números das PRs.
- **Rollback:** Reverter as PRs.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E174. Criar o registro dos espelhos de ponto emitidos

- **Rastreio:** AP-030
- **Onda / ordem:** Onda 7 · depois de E110 · paralelizável com E171, E172, E173
- **Objetivo de negócio:** Cada espelho de ponto emitido passa a deixar registro de quem emitiu, de qual mês e com qual código, para servir de prova.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D33
- **Contexto mínimo:** Hoje o espelho é montado e o código de conferência é calculado no navegador (src/components/ponto/SignedMirrorCard.tsx:147-152) e nada é gravado. Não existe tabela de espelhos em supabase/migrations nem em types.ts. Sem registro, não há prova de qual espelho foi entregue nem quando.
- **Escopo, fazer:**
  1. Condição: só executar com sim na D33. Com não, fechar AP-030 como aceito e pular E174 e E175.
  2. Migration nova, no padrão <timestamp>_<uuid>.sql e com timestamp maior que o último: tabela de espelhos emitidos (usuário, período, hash, emitido_em).
  3. RLS e GRANT: o próprio colaborador insere e lê; gestor dele e admin leem; ninguém altera nem apaga. Usar IF NOT EXISTS e DROP POLICY IF EXISTS.
  4. Depois do merge: entregar ao dono o roteiro de aplicação em produção e pedir a regeração de src/integrations/supabase/types.ts.
- **Escopo, NÃO fazer:** Não guardar o PDF nem as marcações na tabela, não editar migration antiga e não aplicar em produção sem aprovação.
- **Arquivos/objetos esperados:** supabase/migrations/<timestamp>_<uuid>.sql (novo; nome de tabela sugerido: time_mirror_issues ⚠ confirmar); src/integrations/supabase/types.ts (regerado pelo Lovable, não editar à mão); docs/agentes/banco.md (regras de migration, leitura)
- **Checklist de conclusão:**
  - [ ] Na base descartável: `SELECT relrowsecurity FROM pg_class WHERE relname = '<tabela>'` → t
  - [ ] Na base descartável: `SELECT count(*) FROM pg_policies WHERE tablename = '<tabela>' AND cmd IN ('UPDATE','DELETE')` → 0
  - [ ] Na base descartável: usuário B, sem vínculo de gestão com A, faz SELECT na linha de A → 0 linhas
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicada em produção com aprovação e conferida (data registrada)
  - [ ] Inventário atualizado: AP-030 → em andamento
- **Evidência a anexar:** Resultado das 3 consultas na base descartável, aprovação do dono e número da PR.
- **Rollback:** Migration inversa: DROP TABLE da tabela nova, só se estiver vazia ou com cópia dos dados.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E175. Gravar o espelho emitido e conferir pelo registro

- **Rastreio:** AP-030
- **Onda / ordem:** Onda 7 · depois de E174 · paralelizável com E171, E172, E173
- **Objetivo de negócio:** Ao emitir o espelho, o sistema grava o registro. Ao conferir um espelho, o RH vê quando ele foi emitido, e não só se o código bate.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D33
- **Contexto mínimo:** SignedMirrorCard.tsx calcula o código em :147-152 e gera o PDF sem gravar nada. MirrorVerifierCard.tsx recalcula o código a partir das marcações (:71-91) e compara. A tabela de registro nasce na E174. A E110 deixa uma única função para montar o conteúdo assinado.
- **Escopo, fazer:**
  1. Condição: E174 aplicada em produção e types.ts regerado. Sem isso, não mergear, porque o merge na main publica sozinho.
  2. Em SignedMirrorCard.tsx, depois de calcular o hash: gravar usuário, período e hash. Se a gravação falhar, avisar e não entregar o PDF.
  3. Em MirrorVerifierCard.tsx: além de recalcular, buscar o hash no registro e mostrar a data de emissão ou que não há registro.
  4. Teste novo: emitir chama o insert com período e hash; falha do insert mostra erro; o verificador mostra a data de um hash registrado.
- **Escopo, NÃO fazer:** Não mudar o conteúdo assinado nem o formato do hash (fixados na E110) e não mexer no layout do PDF.
- **Arquivos/objetos esperados:** src/components/ponto/SignedMirrorCard.tsx; src/components/ponto/MirrorVerifierCard.tsx; src/components/ponto/__tests__/ (teste novo); src/integrations/supabase/types.ts (leitura)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/components/ponto` → passa, incluindo os casos novos
  - [ ] Em produção: emitir o espelho do mês → 1 linha nova no registro com o mesmo hash do rodapé do PDF (evidência: captura de tela e consulta)
  - [ ] Em produção: colar esse hash no verificador → mostra a data de emissão (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: AP-030 → resolvido (E175)
- **Evidência a anexar:** Capturas da emissão e da conferência, consulta da linha gravada (sem dado pessoal) e número da PR.
- **Rollback:** Reverter a PR. A tabela e as linhas já gravadas ficam.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E176. Verificação da Onda 7

- **Rastreio:** TS-007, AP-030
- **Onda / ordem:** Onda 7 · depois de E173, E171, E172, E175
- **Objetivo de negócio:** O dono recebe a prova de que os testes novos protegem as telas e de que o espelho de ponto emitido fica registrado.
- **Tipo:** verificacao · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha a Onda 7. Ponto de partida medido em 31/12/2026: 48 de 80 hooks sem importação por teste, 7 de 33 páginas sem referência em teste e nenhum registro de espelho de ponto emitido.
- **Escopo, fazer:**
  1. Rodar os dois comandos de contagem dos checks e registrar antes e depois.
  2. Conferir que os checks da main estão verdes no commit que fecha a onda (build, a11y, regressões e catracas).
  3. Se a D33 foi sim: emitir um espelho em produção e conferir a linha no registro. Se foi não: registrar AP-030 como aceito.
  4. Fluxo: contagem pior que a esperada ou CI vermelho → reabrir a etapa responsável; senão → fechar a onda e seguir para a E177.
- **Escopo, NÃO fazer:** Não escrever teste nem corrigir código nesta etapa. Ela só mede e decide o fluxo.
- **Arquivos/objetos esperados:** src/hooks/ (leitura); src/pages/ (leitura); docs/plano-execucao-2026-12-25/matriz_rastreabilidade.md
- **Checklist de conclusão:**
  - [ ] `for f in src/hooks/*.ts*; do b=$(basename ${f%.*}); rg -q -g '*.test.*' "/$b[\"']" src || echo $b; done` → só nomes terminados em .types
  - [ ] `for f in src/pages/*.tsx; do b=$(basename $f .tsx); rg -qw -g '*.test.*' $b src || echo $b; done` → nenhuma linha
  - [ ] Em produção, se a D33 foi sim: espelho emitido aparece no registro com o mesmo hash do PDF (evidência: captura de tela e consulta)
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: TS-007, AP-030 → em andamento
- **Evidência a anexar:** Saída dos dois comandos, link dos checks verdes e, se couber, a captura do espelho registrado.
- **Rollback:** Não se aplica: etapa só de leitura.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
