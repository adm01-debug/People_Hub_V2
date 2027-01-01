# Verificacao E157 - anuncios para leitor de tela nas telas novas (AG-046)

Data: 2027-01-01 - Base: `main` `f7aedd60`. Branch: `copilot/a11y-anuncios-telas-novas-270101-0200`.

## Resumo

- **Antes:** sete arquivos das telas novas (Clima, Configuracoes e Admin) so mostravam toast
  (`toast.success` / `toast.error`), sem chamar `useAnnounceSuccess` / `useAnnounceError`; quem usa
  leitor de tela nao ouvia o resultado das acoes que gravam.
- **Depois:** os sete arquivos passam a usar os hooks de `src/hooks/useAnnounce.ts` ao lado de cada
  toast de sucesso e de erro, no padrao de `usePDIMutations`; os textos dos toasts e a logica das
  acoes nao mudaram.
  - `src/hooks/useActionPlans.ts` (`useActionPlanMutations`): plano salvo ("Plano de acao criado" /
    "Plano de acao atualizado"), plano excluido, tarefa salva, tarefa atualizada, tarefa removida e
    os quatro erros correspondentes.
  - `src/hooks/useOpinionChannel.ts` (`useOpinionChannelMutations`): mensagem enviada, status
    atualizado, mensagem removida, resposta publicada, plano criado a partir da mensagem e os erros
    correspondentes.
  - `src/components/configuracoes/DataPrivacyTab.tsx`: exportacao de dados e exclusao da conta
    (sucesso e erro).
  - `src/components/configuracoes/SecurityTab.tsx`: MFA ativado, erro ao iniciar MFA, codigo
    invalido.
  - `src/components/configuracoes/ProfileTab.tsx`: foto atualizada, perfil atualizado, arquivo
    invalido, imagem acima de 2 MB, erro ao subir imagem, erro ao atualizar perfil.
  - `src/pages/AdminFeatureFlags.tsx`: funcionalidade ativada/desativada, percentual atualizado,
    percentual invalido (fora de 0-100), botao Atualizar; o campo de percentual ganhou `<label>`
    associado ("Liberacao") e o interruptor `aria-label="Ativar <chave>"`.
  - `src/pages/AdminIntegracoes.tsx`: tokens (criado, revogado, copiado), webhooks (criado, entrega
    reenfileirada), relatorios (criado), erro generico e botao Atualizar; a declaracao
    `announceError` orfa do componente principal foi removida (os subcomponentes ja a usam).
  - `src/test/regressions/e157-announce.test.tsx` (novo, 14 casos): 4 de `useActionPlanMutations`,
    3 de `useOpinionChannelMutations`, 1 de ProfileTab, 2 de DataPrivacyTab, 1 de SecurityTab
    (erro MFA), 2 de AdminFeatureFlags e 1 de AdminIntegracoes (Atualizar), verificando o texto
    anunciado em `role="alert"` / `role="status"` do `LiveAnnouncer`.

## Evidencias

| Verificacao | Saida |
|---|---|
| `rg -l "useAnnounce" src/hooks/useActionPlans.ts src/hooks/useOpinionChannel.ts src/components/configuracoes/DataPrivacyTab.tsx src/components/configuracoes/SecurityTab.tsx src/components/configuracoes/ProfileTab.tsx src/pages/AdminFeatureFlags.tsx src/pages/AdminIntegracoes.tsx` | os 7 arquivos |
| `npx vitest run src/test/regressions/e157-announce.test.tsx` | `Test Files 1 passed (1)`, `Tests 14 passed (14)` |
| `npx vitest run src/test/regressions/e157-announce.test.tsx src/test/regressions/mutations-announce.test.tsx src/test/regressions/lgpd-privacy-tab.test.tsx src/test/regressions/opinion-channel-colaborador.test.tsx` | `Test Files 4 passed (4)`, `Tests 27 passed (27)` (14 + 5 + 4 + 4) |
| `npx vitest run src/hooks/__tests__/useActionPlans.test.ts src/hooks/__tests__/useOpinionChannel.test.ts` | `Test Files 2 passed (2)`, `Tests 16 passed (16)` (funcoes puras de mapeamento e progresso) |
| `npx eslint` nos 7 arquivos + teste | exit 0, sem problemas |
| `npx tsc -b --force` | exit 0 |
| `git diff --stat` | 7 files changed, 125 insertions(+), 17 deletions(-) + teste novo |

## Checklist da etapa

- [x] `rg -l "useAnnounce" <os 7 arquivos>` - os 7 arquivos
- [x] `npx vitest run src/hooks/__tests__/useActionPlans.test.ts src/hooks/__tests__/useOpinionChannel.test.ts` - passa; os casos de anuncio dos dois hooks ficam em `src/test/regressions/e157-announce.test.tsx` (mesma abordagem de `mutations-announce.test.tsx`, que testa `usePDIMutations` num arquivo de regressao dedicado)
- [x] `npx vitest run src/test/regressions/mutations-announce.test.tsx` - passa (5/5)
- [x] PR #81 (AdminIntegracoes.tsx) ja esta na `main`; arquivo tratado depois dela
- [ ] CI da PR verde e PR mergeada na main
- [ ] Publicacao de producao no Vercel pronta no commit do merge - **NAO VERIFICADO** (Vercel pausado por contencao de gastos; sem MCP Supabase do projeto)
- [x] Inventario atualizado: AG-046 - resolvido (E157)

## Observacoes

- Rollback: reverter a PR (hooks, tres abas de Configuracoes, duas paginas Admin, teste novo e docs).
- `useAnnounce` e no-op fora de `<LiveAnnouncer/>`, entao telas e testes que nao montam o provedor
  continuam iguais; os testes de regressao montam `LiveAnnouncer` e leem `role="alert"`.
- O aviso de sucesso e anunciado apos 120 ms (`announceSuccess`), por isso a espera do teste e
  `waitFor` com timeout de 1 s; o de erro e imediato.
