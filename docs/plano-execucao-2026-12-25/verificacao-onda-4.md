# Verificação da Onda 4 (E115)

Data: 2026-12-31 (UTC) · Main verificada: `4ab309f4` (merge da E114, PR #160) · Node v24.19.0 / npm 11.17.0.

## Resumo

- **O que foi conferido:** a limpeza da Onda 4 não quebrou o projeto. Na `main` atualizada o lint
  (0 erros, 30 avisos), o typecheck (0 erros), os testes (163 arquivos, 1310 testes passando, 3 pulados)
  e o build passam. `src/schemas` não existe mais e nenhuma das dependências removidas na E095 aparece no
  `package.json`.
- **Pacote:** `dist/assets` tem **3.694.461 bytes em 151 arquivos** (3.9M no `du`). A E095 não registrou
  o tamanho antes/depois; esta é a primeira medição registrada no repositório. Para comparação, a
  medição feita durante a E113 (main `3b703cca`) deu 3.694.298 bytes / 151 arquivos.
- **Etapas da Onda 4:** de E093 a E114 são 22 etapas; 20 estão mergeadas (E093–E099, exceto E100, mais
  E102–E114) e sobram **E100** (bloqueada por D29) e **E101** (bloqueada por D07), ambas sem decisão do
  dono registrada. **O critério "toda etapa mergeada, cancelada ou adiada com motivo" não fecha enquanto
  D07 e D29 ficarem sem resposta** — por isso o progresso nesta verificação ficou restrito à parte
  executável.
- **Produção: NÃO VERIFICADO.** O Vercel está pausado por contenção de gastos; não houve criação nem
  cancelamento de pedido em `/ausencias` com usuário de teste, nem conferência da rede da página
  inicial. Isso depende de D29 (para decidir se a regra de cancelamento deve ser ligada) e da reativação
  do deploy.
- **Próxima etapa (Onda 5 / E116):** não iniciada. A E116 é tipo `ci` com `aprovacao_humana=sim`
  (regra 8) e depende de E120, E121 e E122.

## Etapa × PR × estado

| Etapa | PR | Merge commit | Data (UTC) | Estado |
|---|---|---|---|---|
| E093 | #137 | `46f0ec9a` | 2026-12-31 | mergeada |
| E094 | #138 | `f70be37e` | 2026-12-31 | mergeada |
| E095 | #143 | `b90a84ed` | 2026-12-31 | mergeada |
| E096 | #139 | `fdb50290` | 2026-12-31 | mergeada |
| E097 | #140 | `213dc928` | 2026-12-31 | mergeada |
| E098 | #141 | `8b6b74bc` | 2026-12-31 | mergeada |
| E099 | #142 | `e5dda519` | 2026-12-31 | mergeada |
| E100 | — | — | — | bloqueada por D29 (sem resposta) |
| E101 | — | — | — | bloqueada por D07 (sem resposta) |
| E102 | #146 | `ed6fca70` | 2026-12-31 | mergeada |
| E103 | #151 | `451ba185` | 2026-12-31 | mergeada |
| E104 | #150 | `694616b5` | 2026-12-31 | mergeada |
| E105 | #156 | `6c76377e` | 2026-12-31 | mergeada |
| E106 | #152 | `6d73c700` | 2026-12-31 | mergeada |
| E107 | #153 | `48100c0c` | 2026-12-31 | mergeada |
| E108 | #148 | `6393fb3c` | 2026-12-31 | mergeada |
| E109 | #147 | `2ee17f8d` | 2026-12-31 | mergeada |
| E110 | #154 | `62dc062a` | 2026-12-31 | mergeada |
| E111 | #157 | `ce4f1eb1` | 2026-12-31 | mergeada |
| E112 | #158 | `4880c873` | 2026-12-31 | mergeada |
| E113 | #159 | `3b703cca` | 2026-12-31 | mergeada |
| E114 | #160 | `4ab309f4` | 2026-12-31 | mergeada |

## Checklist da etapa

| Verificação | Resultado |
|---|---|
| `test -e src/schemas` | código de saída **1** (diretório não existe) |
| `rg -n "embla-carousel|\"vaul\"|input-otp|resizable-panels|react-(menubar|navigation-menu|context-menu|hover-card|aspect-ratio|accordion)" package.json` | **0 ocorrências** (código de saída 1) |
| `npm run lint` | 0 erros, 30 avisos (lint-ratchet: baseline 30, atual 30) |
| `npm run typecheck` | 0 erros (typecheck-ratchet: baseline 0, atual 0) |
| `npm run test` | **163 arquivos / 1310 passaram / 3 pulados** |
| `npm run build` | concluído sem erro (`✓ built in 16.84s`) |
| Tamanho de `dist/assets` | **3.694.461 bytes, 151 arquivos** (entry `assets/index-SMOtWhbD.js`; `dist/index.html` 3427 bytes) |
| Tamanho medido na E095 | **não registrado** na E095, no PR #143 nem em comentários; primeira medição é a desta verificação |
| Medição anterior (E113, main `3b703cca`) | 3.694.298 bytes, 151 arquivos (diferença de +163 bytes pela E114) |
| Produção: pedido criado/cancelado em `/ausencias` | **NÃO VERIFICADO** (Vercel pausado; depende de D29) |
| Produção: rede da página inicial | **NÃO VERIFICADO** (Vercel pausado) |

Maiores arquivos de `dist/assets`: `App-BIjv-OVB.js` 552.904 bytes, `jspdf.es.min-D3h-eYm7.js` 416.232,
`generateCategoricalChart-JzPyhZc7.js` 367.979, `AppLayout-D8-6rNhP.js` 306.082,
`html2canvas.esm-CBrSDip1.js` 202.301.

Observação de execução: o `npm ci` foi corrido na mesma máquina durante a bateria de verificação
(worktree da E113); a revalidação na `main` `4ab309f4` reutilizou o `node_modules` resultante, sem
reinstalação do zero.

## Inventário atualizado

| Item | Estado | Onde fecha |
|---|---|---|
| EA-055 | resolvido | E093 (#137) |
| EA-058 | resolvido | E095 (#143) |
| EA-061 | em andamento | E101 bloqueada por D07 (PR #87 já mergeada com seed pt-BR do menu; `useI18n` usado pelo menu lateral) |
| HK-016 | aberto | E100 bloqueada por D29 (regra de cancelamento de ausência existe no banco; ligar ou remover exige decisão) |
| VM-004 | resolvido | E094 (#138) + E095 (#143) |

## Bloqueios registrados

- **D29 (HK-016 / E100):** decidir se o cancelamento de pedido não aprovado é ligado na tela (A) ou se
  a regra é removida (B). Sem resposta, o item fica como está.
- **D07 (EA-061 / E101):** decidir entre remover a camada de tradução (A) ou aprovar e planejar a
  tradução (B). A PR #87 já foi mergeada (`272209c5`) com seed pt-BR do menu; remover apagaria uso real.
- **Produção:** bloqueada pelo Vercel pausado e por D29.

## Fluxo decidido

Não avançar para a Onda 5 (E116) enquanto D07 e D29 estiverem sem decisão e enquanto a E116 for tipo
`ci` com aprovação humana (regra 8). As partes executáveis da Onda 4 e os itens de inventário que
fecharam foram registrados na matriz de rastreabilidade e no CSV do plano.

## Rollback

Não se aplica (etapa somente leitura; este PR altera apenas documentação).
