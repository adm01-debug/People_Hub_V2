# Changelog

Todas as mudanças relevantes deste projeto serão documentadas aqui.
O formato é inspirado em [Keep a Changelog](https://keepachangelog.com/) e o
projeto segue versionamento incremental conforme as releases internas.

## [Unreleased]

### Added — React Router v7 future flags

- Habilitadas as future flags **`v7_startTransition`** e **`v7_relativeSplatPath`**
  no `BrowserRouter` da aplicação e em todos os `MemoryRouter` usados por
  testes.
- Centralizadas em `src/lib/routerFutureFlags.ts` (constante
  `ROUTER_FUTURE_FLAGS`) e consumidas exclusivamente via:
  - `src/components/router/AppRouter.tsx` — único `BrowserRouter` da app
    (usado por `App.tsx`).
  - `src/test/utils/renderWithProviders.tsx` e demais testes — re-exportam de
    `src/test/utils/routerFutureFlags.ts` por compatibilidade.
- Adicionada asserção em `src/test/regressions/routes-smoke.test.tsx` que
  falha o build se qualquer rota emitir o warning
  `"React Router Future Flag"` no `console.warn`/`console.error` durante o
  render.
- O smoke `src/test/regressions/routes-navigation.test.tsx` percorre as 10
  rotas protegidas e confirma que nenhum warning de Future Flag é emitido
  durante navegações.

### Impacto e pontos de atenção para a migração ao React Router v7

As flags acima já alinham o comportamento atual com o que será o **default no
React Router v7**. Os pontos abaixo são os que mais costumam impactar
projetos durante a migração — todos já são compatíveis com a base atual,
mas servem como checklist ao subir de versão major.

- **`v7_startTransition`** — atualizações de estado provocadas por navegações
  (`<Link>`, `useNavigate()`, `<Navigate />`) passam a ser embrulhadas em
  `React.startTransition`. Consequências:
  - Componentes que disparam efeitos críticos durante a transição (ex.: focar
    um input, abrir um diálogo, anunciar via `aria-live`) podem ver o efeito
    rodar **dentro** da transição. Use `flushSync` ou aguarde
    `useTransition().isPending` quando o timing for sensível.
  - Os anúncios assertivos do `LiveAnnouncer` já usam `delayMs` de 120 ms por
    padrão (ver README → "Accessibility — LiveAnnouncer contract"), o que
    cobre essa janela. Reavaliar caso o delay seja zerado.

- **`v7_relativeSplatPath`** — rotas com `path="algo/*"` passam a resolver
  caminhos relativos a partir do **prefixo do splat**, e não mais do path
  completo. Rotas atuais a revisar quando v7 chegar:
  - `/avaliacao/*`, `/metas/*`, `/feedback/*`, `/one-on-one/*`, `/pdi`
    (com sub-rota `/pdi/employee/:employeeId`), `/clima/*`, `/treinamentos/*`,
    `/configuracoes/*` (inclui `/configuracoes/favoritos`).
  - Dentro dessas árvores, qualquer `<Link to="..">` ou `useResolvedPath("..")`
    relativo deve ser conferido — em v6 com a flag desligada o path resolvia
    a partir da rota pai inteira; com a flag ligada (estado atual) ele
    resolve a partir do segmento splat, exatamente como o v7 fará por
    padrão. Ou seja: **mantenha tudo relativo a partir do splat**.
  - Links absolutos (`to="/dashboard"`) não são afetados.

- **Outras flags do v7** ainda **não** habilitadas (avaliar caso a caso na
  migração): `v7_fetcherPersist`, `v7_normalizeFormMethod`,
  `v7_partialHydration`, `v7_skipActionErrorRevalidation`. Não são usadas
  pela base atual, mas serão default no v7 — verificar antes do upgrade.

### Changed

- Refatorado `App.tsx` para consumir `<AppRouter>` ao invés de instanciar
  `<BrowserRouter>` diretamente. Não adicione novos `BrowserRouter` na
  árvore — sempre reutilize `AppRouter` para manter as future flags
  consistentes.
