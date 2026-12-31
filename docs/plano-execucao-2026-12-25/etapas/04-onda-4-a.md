# Onda 4: etapas E093 a E100

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 4: Decidir cada peça construída e não ligada: ligar as baratas, remover as sem uso.

### E093. Remover os schemas de validação que nenhum formulário usa

- **Rastreio:** EA-055, LB-009, VM-001
- **Onda / ordem:** Onda 4 · paralelizável com E094, E095, E096 · sequencial com E098, E102, E103, E105 (mesmo arquivo)
- **Objetivo de negócio:** Quem mantém o sistema deixa de encontrar regras de validação que nenhum formulário aplica. Para o usuário nada muda.
- **Tipo:** limpeza · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/schemas/index.ts` (44 linhas, único arquivo da pasta) exporta 4 schemas, 2 auxiliares e 4 tipos. Hoje nenhum arquivo os importa (`rg "@/schemas" src` vazio). `docs/agentes/mapa-repo.md:28` ainda descreve a pasta como schemas de formulário.
- **Escopo, fazer:**
  1. Repetir a busca pelos 10 nomes exportados em `src`, `supabase` e `scripts` e confirmar zero uso fora do próprio arquivo.
  2. Apagar `src/schemas/index.ts`; a pasta fica vazia e deixa de existir.
  3. Tirar a linha 28 de `docs/agentes/mapa-repo.md`, que descreve a pasta.
- **Escopo, NÃO fazer:** Não remover a dependência `zod` (outros 8 arquivos de `src` a usam) nem criar validação nova em formulário.
- **Arquivos/objetos esperados:** src/schemas/index.ts; docs/agentes/mapa-repo.md
- **Checklist de conclusão:**
  - [ ] `test -e src/schemas` → código de saída 1 (a pasta não existe)
  - [ ] `rg -n "@/schemas|src/schemas" src docs/agentes AGENTS.md` → 0 ocorrências
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: EA-055, LB-009, VM-001 → resolvido (E093)
- **Evidência a anexar:** Saída das duas buscas e link da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E094. Remover o último componente gerado sem uso e as animações que só ele pedia

- **Rastreio:** UI-008, VM-004
- **Onda / ordem:** Onda 4 · paralelizável com E093, E096, E097 · sequencial com E105 (mesmo arquivo)
- **Objetivo de negócio:** O projeto deixa de carregar um arquivo e duas animações que nenhuma tela usa. Para o usuário nada muda.
- **Tipo:** limpeza · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A PR #84 removeu os componentes gerados sem uso. Sobraram `src/components/ui/use-toast.ts` (3 linhas, só reexporta `@/hooks/use-toast`, sem importador) e, em `tailwind.config.ts:119-126,149-150`, as animações `accordion-*` de um componente que já saiu.
- **Escopo, fazer:**
  1. Confirmar `rg -n "ui/use-toast" src` vazio e apagar `src/components/ui/use-toast.ts`.
  2. Confirmar `rg -n "accordion" src` vazio e remover de `tailwind.config.ts` os dois keyframes e as duas animações `accordion-*`.
  3. Rodar `npm run build` e conferir que termina sem erro.
- **Escopo, NÃO fazer:** Não tocar em `src/hooks/use-toast.ts`, nas outras animações nem no `package.json` (é a E095).
- **Arquivos/objetos esperados:** src/components/ui/use-toast.ts; tailwind.config.ts
- **Checklist de conclusão:**
  - [ ] `test -e src/components/ui/use-toast.ts` → código de saída 1 (não existe)
  - [ ] `rg -n "accordion" src tailwind.config.ts` → 0 ocorrências
  - [ ] `npm run build` → termina sem erro
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: UI-008 → resolvido (E094)
- **Evidência a anexar:** Saída das buscas e do build.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E095. Desinstalar as 10 dependências que ficaram sem uso depois da limpeza de componentes

- **Rastreio:** EA-058, VM-004
- **Onda / ordem:** Onda 4 · depois de E094, E053 · paralelizável com E093, E096, E097
- **Objetivo de negócio:** O sistema fica com menos bibliotecas instaladas sem uso, o que reduz a superfície de falhas de segurança a acompanhar.
- **Tipo:** limpeza · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Depois da PR #84, 10 pacotes do `package.json` não têm import em `src` (conferido hoje, um a um): `embla-carousel-react`, `vaul`, `input-otp`, `react-resizable-panels` e `@radix-ui/react-{accordion,aspect-ratio,context-menu,hover-card,menubar,navigation-menu}`.
- **Escopo, fazer:**
  1. Repetir para cada pacote `rg -n "from ['\"]<pacote>" src` e seguir só com os de resultado vazio.
  2. Rodar `npm uninstall` com os pacotes confirmados, para atualizar `package.json` e `package-lock.json` juntos.
  3. Rodar `npm ci`, `npm run build` e `npm run test`.
  4. Avisar na descrição da PR que ela mexe em dependências e listar os pacotes removidos.
- **Escopo, NÃO fazer:** Não atualizar versão de nenhum outro pacote nem regenerar o lock do zero.
- **Arquivos/objetos esperados:** package.json; package-lock.json
- **Checklist de conclusão:**
  - [ ] `rg -n "embla-carousel|\"vaul\"|input-otp|resizable-panels|react-(menubar|navigation-menu|context-menu|hover-card|aspect-ratio|accordion)" package.json` → 0 ocorrências
  - [ ] `npm ci && npm run build && npm run test` → os três terminam sem erro
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: EA-058, VM-004 → resolvido (E095)
- **Evidência a anexar:** Diff do `package.json` e tamanho de `dist/assets` antes e depois.
- **Rollback:** Reverter a PR (restaura `package.json` e o lock).
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E096. Remover quatro exports de hooks que ninguém consome

- **Rastreio:** HK-002, HK-021, PR-020, PR-021
- **Onda / ordem:** Onda 4 · paralelizável com E094, E095, E097
- **Objetivo de negócio:** Quem mantém o sistema deixa de ver funções e campos oferecidos que ninguém usa. Para o usuário nada muda.
- **Tipo:** limpeza · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Sobras sem consumidor, conferidas hoje: `useLiveAnnouncer` (`src/hooks/useAnnounce.ts:122`); o `export` de `reducer` (`src/hooks/use-toast.ts:71`); `competencies`, `evaluations` e `mySubmitted` no retorno de `src/pages/avaliacao/useAvaliacaoData.ts:77-83`; `geoPayload` no retorno de `src/pages/ponto/useGuardedPontoAction.ts:88`.
- **Escopo, fazer:**
  1. Apagar `useLiveAnnouncer` e seu comentário em `useAnnounce.ts`; em `use-toast.ts`, tirar só a palavra `export` de `reducer`.
  2. Em `useAvaliacaoData.ts`, tirar os 3 campos do retorno e `competencies` da desestruturação da linha 28, que fica sem uso.
  3. Manter o cálculo de `mySubmitted` (:40-43): ele alimenta `stats` na linha 47.
  4. Em `useGuardedPontoAction.ts`, retornar só `guardedHandleAction` e tirar `geoPayload` da interface (:26); a variável interna continua.
- **Escopo, NÃO fazer:** Não mudar o comportamento dos hooks nem as páginas que os consomem.
- **Arquivos/objetos esperados:** src/hooks/useAnnounce.ts; src/hooks/use-toast.ts; src/pages/avaliacao/useAvaliacaoData.ts; src/pages/ponto/useGuardedPontoAction.ts
- **Checklist de conclusão:**
  - [ ] `rg -n "useLiveAnnouncer|export const reducer" src` → 0 ocorrências
  - [ ] `rg -n "return \{ geoPayload" src/pages/ponto/useGuardedPontoAction.ts` → 0 ocorrências
  - [ ] `npm run typecheck` → 0 erros
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: HK-002, HK-021, PR-020, PR-021 → resolvido (E096)
- **Evidência a anexar:** Saída das buscas e do typecheck.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E097. Remover código morto de páginas e do cabeçalho e corrigir um comentário errado

- **Rastreio:** PR-019, LB-022, UI-016, LB-007
- **Onda / ordem:** Onda 4 · paralelizável com E095, E096, E098
- **Objetivo de negócio:** O código deixa de ter uma função duplicada, um trecho invisível no cabeçalho e um comentário que afirma o contrário do que o cálculo faz.
- **Tipo:** limpeza · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: `src/pages/notificacoes-historico/helpers.ts:9-12` exporta um `csvEscape` que ninguém importa (a página usa o de `@/lib/csv`); `AppHeader.tsx:33,320-321` mantém `isDark` e um `<span>` invisível só para usá-la; `src/lib/ponto/hoursBank.ts:43` diz que feriado não conta, mas as linhas 51 e 70-71 já contam.
- **Escopo, fazer:**
  1. Apagar a função `csvEscape` de `helpers.ts` e manter `extractTrainingId`.
  2. Em `AppHeader.tsx`, remover o comentário e o `<span>` (:320-321), `isDark` (:33) e `resolvedTheme` da desestruturação (:28), que fica sem uso.
  3. Corrigir só o comentário de `hoursBank.ts:43` para dizer que feriados entram por `nonWorkingDates`.
- **Escopo, NÃO fazer:** Não alterar o cálculo do banco de horas nem o `csvEscape` de `src/lib/csv.ts`.
- **Arquivos/objetos esperados:** src/pages/notificacoes-historico/helpers.ts; src/components/layout/AppHeader.tsx; src/lib/ponto/hoursBank.ts
- **Checklist de conclusão:**
  - [ ] `rg -n "csvEscape" src/pages/notificacoes-historico/helpers.ts` → 0 ocorrências
  - [ ] `rg -n "isDark|Feriados NÃO" src/components/layout/AppHeader.tsx src/lib/ponto/hoursBank.ts` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/header-tooltips.test.tsx src/lib/ponto` → passa
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: PR-019, LB-022, UI-016, LB-007 → resolvido (E097)
- **Evidência a anexar:** Saída das buscas e dos testes.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E098. Remover a máquina de estados de avaliação usada só pelo próprio teste

- **Rastreio:** LB-006
- **Onda / ordem:** Onda 4 · paralelizável com E096, E097, E099 · sequencial com E093, E102, E103, E105 (mesmo arquivo)
- **Objetivo de negócio:** Sai do código uma regra de etapas de avaliação que só existe no próprio teste e não corresponde ao que o sistema faz.
- **Tipo:** limpeza · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/lib/evaluation/stateMachine.ts` (42 linhas) só é importado por `stateMachine.test.ts` (26 linhas), na mesma pasta. Busca de hoje em `src`, `scripts` e `supabase`: nenhum outro uso. A auditoria registra que os estados dele não existem no status de avaliação do banco.
- **Escopo, fazer:**
  1. Repetir `rg -n "stateMachine|getNextEvaluationStatus|canTriggerEvent" src scripts supabase` e confirmar que só a própria pasta aparece.
  2. Apagar `src/lib/evaluation/stateMachine.ts` e `stateMachine.test.ts`; a pasta deixa de existir.
  3. Tirar `evaluation/` da lista de `src/lib/` em `docs/agentes/mapa-repo.md:27`.
- **Escopo, NÃO fazer:** Não ligar a máquina de estados em tela nenhuma nem alterar o status de avaliação no banco.
- **Arquivos/objetos esperados:** src/lib/evaluation/stateMachine.ts; src/lib/evaluation/stateMachine.test.ts; docs/agentes/mapa-repo.md
- **Checklist de conclusão:**
  - [ ] `test -e src/lib/evaluation` → código de saída 1 (a pasta não existe)
  - [ ] `rg -n "stateMachine|lib/evaluation" src scripts supabase` → 0 ocorrências
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: LB-006 → resolvido (E098)
- **Evidência a anexar:** Saída das buscas e link da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E099. Unificar os dois hooks de mesmo nome do registro de limpeza

- **Rastreio:** HK-006, AP-015
- **Onda / ordem:** Onda 4 · depois de E041 · paralelizável com E097, E098, E100
- **Objetivo de negócio:** O administrador vê os mesmos dados de limpeza nos dois cartões da tela, porque ambos passam a usar a mesma consulta.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Há dois `useCleanupRunLog` para a mesma consulta: `src/hooks/useCleanupRunLog.ts:18` (atualiza a cada 2 min, tem teste, usado por `CleanupHealthCard.tsx:20`) e `src/hooks/useCleanupDiagnostics.ts:70` (usado por `CleanupDiagnosticsView.tsx:37` e pelo tipo de `RunCleanupCard.tsx:10`). Os dois devolvem os mesmos 5 campos.
- **Escopo, fazer:**
  1. Em `CleanupDiagnosticsView.tsx` e `RunCleanupCard.tsx`, importar `useCleanupRunLog` de `@/hooks/useCleanupRunLog`.
  2. Em `useCleanupDiagnostics.ts`, apagar a cópia do hook, `mapRunRow` e o tipo duplicado; importar o tipo do outro arquivo para `runCleanupNow`.
  3. Conferir que a tela continua chamando `reload()` depois de executar a limpeza (`CleanupDiagnosticsView.tsx:71`).
- **Escopo, NÃO fazer:** Não alterar a consulta ao banco, o intervalo de atualização nem `useCleanupExplainLog`.
- **Arquivos/objetos esperados:** src/hooks/useCleanupDiagnostics.ts; src/hooks/useCleanupRunLog.ts; src/components/audit/CleanupDiagnosticsView.tsx; src/components/audit/cleanup-diagnostics/RunCleanupCard.tsx
- **Checklist de conclusão:**
  - [ ] `rg -n "export function useCleanupRunLog" src` → exatamente 1 ocorrência, em `src/hooks/useCleanupRunLog.ts`
  - [ ] `npx vitest run src/hooks/__tests__/useCleanupRunLog.test.ts` → passa
  - [ ] Em produção (admin), em Configurações: o cartão de execuções de limpeza lista linhas e Atualizar recarrega (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: HK-006, AP-015 → resolvido (E099)
- **Evidência a anexar:** Saída da busca, do teste e captura da tela em produção.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E100. Ligar o cancelamento de pedido de ausência, que já existe no banco

- **Rastreio:** HK-016
- **Onda / ordem:** Onda 4 · depois de E062 · paralelizável com E098, E099, E101
- **Objetivo de negócio:** O colaborador consegue cancelar sozinho um pedido de ausência pela tela Ausências, sem depender do RH.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D29
- **Contexto mínimo:** `useCancelLeaveRequest` (`src/hooks/useLeaveWorkflow.ts:128`) chama uma função de banco que existe nas migrations e aceita pedido pendente ou aprovado do próprio dono. Nenhuma tela o usa. `src/pages/AusenciasWorkflow.tsx` só tem as abas Solicitar e Aprovações, sem lista dos pedidos do colaborador.
- **Escopo, fazer:**
  1. Condição: decisão D29 = ligar. Se for não ligar, remover `useCancelLeaveRequest` e fechar o item.
  2. Em `AusenciasWorkflow.tsx`, criar a aba Meus pedidos com as ausências do usuário nos status que a D29 permitir (leitura em `absences`).
  3. Em cada linha, botão Cancelar com confirmação chamando `useCancelLeaveRequest`; ao concluir, recarregar a lista e o saldo.
  4. Cobrir em `AusenciasWorkflow.test.tsx`: a lista aparece e o clique em Cancelar dispara a mutação.
- **Escopo, NÃO fazer:** Não criar migration nem mudar a função de banco; não mexer no cancelamento que já existe na tela de Ponto.
- **Arquivos/objetos esperados:** src/pages/AusenciasWorkflow.tsx; src/hooks/useLeaveWorkflow.ts; src/pages/__tests__/AusenciasWorkflow.test.tsx
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/pages/__tests__/AusenciasWorkflow.test.tsx` → passa, com o caso de cancelamento
  - [ ] ⚠ confirmar na execução: consulta ao catálogo do banco de produção → a função `cancel_leave_request` existe (o banco não foi lido)
  - [ ] Em produção, com usuário de teste: criar pedido em /ausencias, cancelar e ver o status cancelada (evidência: capturas antes e depois)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: HK-016 → resolvido (E100)
- **Evidência a anexar:** Capturas de produção antes e depois e saída do teste.
- **Rollback:** Reverter a PR; pedidos já cancelados continuam cancelados.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
