# 05 — UI, Layout e Infraestrutura de Front

> Auditoria por medição. Toda afirmação abaixo cita `caminho:linha` verificado no
> código em disco. README/CHANGELOG foram tratados como hipótese e confrontados
> com o código. Sem acesso a banco em runtime — conclusões sobre dados são
> baseadas no que o componente recebe/embute, não no que o banco devolve.

---

## Resumo (contagem por classificação com denominador)

### Capacidades transversais avaliadas — 18

| Classificação | Qtd | % |
|---|---|---|
| ✅ TOTAL | 9 / 18 | 50% |
| 🟨 PARCIAL | 6 / 18 | 33% |
| 🟦 SUGERIDO (esqueleto sem uso real) | 2 / 18 | 11% |
| ⬛ MORTO | 1 / 18 | 6% |

### Arquivos do escopo — 140 em disco (129 de produção + 11 de teste)

| Classificação | Qtd | % (sobre 129 de produção) |
|---|---|---|
| ✅ com consumidor real | 111 / 129 | 86% |
| 🟨 com consumidor mas defeito/dado fixo | 5 / 129 | 4% |
| ⬛ sem nenhum consumidor | 16 / 129 | 12% |

Os 16 órfãos: 14 componentes shadcn/ui gerados + `src/components/NavLink.tsx` +
`src/components/charts/OKRProgressChart.tsx`. Detalhamento com prova de grep nas
seções próprias.

### Achado de maior severidade

`src/App.tsx:117` protege `/status` com `role="admin"`; `src/App.tsx:119` monta
**a mesma página `Status`** em `/realtime-status` **sem `role`**. A restrição de
papel é contornável só trocando a URL. Ver "Divergências".

---

## Capacidades transversais — tabela de evidência

| Capacidade | Implementação (arquivo:linha) | Consumidores | Classificação | O que falta |
|---|---|---|---|---|
| **Proteção de rota por sessão** | `src/components/auth/ProtectedRoute.tsx:35-37` — `if (!user) return <Navigate to="/auth" state={{from: location}} replace />` | `src/App.tsx:65-69` (wrapper `Protected`), aplicado em 30 rotas (`App.tsx:95-125`) | ✅ TOTAL | — |
| **Proteção de rota por papel (role)** | `ProtectedRoute.tsx:39-41` — `if (requiredRole && !hasRole(requiredRole)) return <Navigate to="/" replace />`; toast em `:16-22` | Só 3 rotas passam `role`: `App.tsx:117` (`/status`), `:124` (`/admin/integracoes`), `:125` (`/admin/relatorios/:code`) | 🟨 PARCIAL | O gate funciona, mas é furado por duplicata de rota: `/realtime-status` (`App.tsx:119`) monta `Status` sem role. Também não há estado de "loading de roles" separado — `hasRole` é consultado assim que `loading===false` (`ProtectedRoute.tsx:17,39`) |
| **Estado de carregamento na proteção** | `ProtectedRoute.tsx:24-33` — skeleton enquanto `loading` | idem | ✅ TOTAL | — |
| **LiveAnnouncer / aria-live (2 canais)** | `src/components/a11y/LiveAnnouncer.tsx:102-119` — `role="status" aria-live="polite"` + `role="alert" aria-live="assertive"`, ambos em `createPortal(..., document.body)` (`:100,121`) | `src/App.tsx:16,87,129`; consumido por 32 arquivos via `src/hooks/useAnnounce.ts` | ✅ TOTAL | Vazamento menor: o `setTimeout` do delay em `LiveAnnouncer.tsx:86` **não** é guardado em ref e **não** é limpo pelo cleanup de `:65-70` (que só limpa `politeTimer`/`assertiveTimer`) → possível `setState` após unmount |
| **Contrato de delay (0 / 0 / 120ms)** | `LiveAnnouncer.tsx:72-77` (`announceError`, assertivo, sem delay) e `:79-89` (`announceSuccess`, `delayMs = 120`, com `Math.max(0, delayMs)` e atalho síncrono se `0`) | `useAnnounce.ts:1-53` + 20+ testes de regressão em `src/test/regressions/` | ✅ TOTAL | README **confere** linha a linha (ver seção de divergências) |
| **Anti-colapso de anúncio (rAF)** | `LiveAnnouncer.tsx:53-56` e `:58-61` — limpa a mensagem, cancela timer e reagenda com `requestAnimationFrame` | idem | ✅ TOTAL | — |
| **Alto contraste (tema AAA)** | Classe `.hc` em `src/index.css:165-207`, `.hc.dark:208-250`, reforço de borda `:251-254` e foco `:255-260`; aplicada por `src/hooks/useTheme.tsx:69` (`root.classList.toggle("hc", highContrast)`) | `AppHeader.tsx:257-278` (botão), `HighContrastFab.tsx:19-77` (FAB), `AccessibilityTab.tsx:40-44` (switch), `useHighContrastShortcut` via `AppLayout.tsx:24` | ✅ TOTAL | 3 pontos de entrada redundantes (header, FAB fixo, aba de config) — duplicação, não defeito |
| **Tema claro/escuro/sistema** | `src/index.css:10-96` (`:root`) e `:97-164` (`.dark`); `useTheme.tsx:64` aplica `.dark`; seletor em `AppHeader.tsx:280-318` com `role="menuitemradio"` | `App.tsx:11,81` | ✅ TOTAL | O `Sonner` **não** segue esse tema — ver divergências |
| **Command palette (cmdk / Cmd+K)** | `src/components/ui/command.tsx:5` (`import { Command as CommandPrimitive } from "cmdk"`); orquestrador em `GlobalSearch.tsx:56-264`; atalho global em `global-search/hooks/useGlobalSearchOpenControls.ts:17-26` | `AppHeader.tsx:15,228`; índice real vindo de `src/hooks/useGlobalSearchIndex.ts:53-76` (`supabase.from("profiles"/"objectives"/"feedbacks"/"trainings")`) | ✅ TOTAL | — |
| **Fio de buscas fixadas (criar→salvar→listar→aplicar)** | criar: `PinToggleButton.tsx:11-53` e `GlobalSearch.tsx:94-109`; salvar: `src/hooks/pinned/storage.ts:84` (`localStorage.setItem`) + `src/hooks/pinned/store.ts:4` (`startServerSync`); listar: `global-search/PinnedSection.tsx:154-234` e `pages/PinnedSearches`; aplicar: `SortablePinnedRow.tsx:63` → `GlobalSearch.tsx:86-88` (`addRecent` + `navigate`) | `GlobalSearch.tsx:216-223`, `dashboard/PinnedShortcuts.tsx`, `pages/pinned-searches/*` | ✅ TOTAL | Fio fechado, incluindo desfazer (`usePinnedUndoStack` via `UndoBanner.tsx:17-40`), histórico de remoção (`RemovalHistoryPanel.tsx:33-141`) e limite configurável (`PinnedLimitCard.tsx:21-133` → `user_preferences.pinned_limit`, `src/hooks/usePinnedLimit.ts:72-73`) |
| **Reordenação acessível dos fixados** | 3 caminhos convergindo no mesmo helper: atalho `Alt+↑↓/Home/End` (`hooks/usePinnedReorderShortcut.ts:26-73`), botões (`PinnedReorderControls.tsx:34-40`), DnD (`pinned/dndA11y.ts:31-71`); anúncios centralizados em `pinned/pinnedReorderAnnounce.ts:11-32` | `PinnedSection.tsx:219-232`, `PinnedListItem.tsx:149-167`, `SortablePinnedRow.tsx:96-114` | ✅ TOTAL | Inclui fallback por erro de DnD (`DndErrorBoundary.tsx:19-41` + `DndFallbackBanner.tsx:11-38`) |
| **Fio de notificações (sino)** | `NotificationsBell.tsx:60-187`; dados reais em `src/hooks/useNotifications.ts:99-100` (`supabase.from("notifications")`), realtime em `:143-168`, mutações em `:181,191,203-204` | `AppHeader.tsx:12,235`; "Ver todas" → `/notificacoes` (`NotificationsBell.tsx:180`), rota existe (`App.tsx:114`) | ✅ TOTAL | Fio completo: badge (`:47-53`), marcar lida/não-lida (`:70-79`), marcar todas (`:106`), anúncio a11y (`:74,77`), navegação por link da notificação (`:67`) |
| **Header / breadcrumbs** | `AppHeader.tsx:40-79` (derivação por `location.pathname` + `labelMap` em `:47-63`), render desktop `:187-223`, colapso mobile `:148-184` | `AppLayout.tsx:107-110` | 🟨 PARCIAL | `labelMap` (`:47-63`) cobre 15 segmentos; os demais caem no fallback `p.charAt(0).toUpperCase()` (`:71`) e aparecem crus (`Ausencias`, `Ponto`, `Meu-perfil`, `Plano-carreira`, `Sucessao`, `Reconhecimento`, `Analytics`, `Admin`, `Demo`, `Ajuda`) |
| **Menu lateral / navegação** | `AppSidebar.tsx:36-149` (itens), `:186-189` (`isActive`), filtro por papel em `:171-174` e `:301-302` | `AppLayout.tsx:85-88` | 🟨 PARCIAL | Nenhum item aponta para rota inexistente, mas `isActive` usa `startsWith` (`:188`) e marca dois itens ao mesmo tempo — ver seção própria |
| **Biblioteca shadcn/ui** | 53 arquivos em `src/components/ui/` | 39 com consumidor; `button` 152 arquivos, `card` 127, `badge` 90 | 🟨 PARCIAL | 14 de 53 (26%) sem nenhum consumidor — ver seção própria |
| **Gráficos (charts)** | 8 gráficos + 1 indicador + 1 barrel + 1 shim | 7 de 8 recebem dado por prop vindo de páginas (`pages/Clima.tsx:8`, `pages/Feedback.tsx:14`, `pages/OneOnOne.tsx:15`, `pages/dashboard/ChartsRowPrimary.tsx:5`, `ChartsRowSecondary.tsx:8`) | 🟨 PARCIAL | `OKRProgressChart.tsx:13-18` tem série **hardcoded** e não aceita props; sem consumidor real |
| **i18n** | `I18nProvider` em `src/hooks/useI18n.tsx:26-…`, com `t()` (`:10`), interpolação (`:19-24`) e tabelas `i18n_languages`/`i18n_translations` (`:40,55`) | Montado em `src/App.tsx:12,86,130`. **Zero componentes chamam `useI18n`/`t()`** — grep `useI18n\|useTranslation` retorna só `useI18n.tsx` e `App.tsx` | 🟦 SUGERIDO | Toda a copy da UI é pt-BR literal (ex.: `header-tooltips.ts:56-97`, `KeyboardShortcutsDialog.tsx:94-142`). O provider consulta 2 tabelas no Supabase a cada boot sem que nada consuma o resultado |
| **Preferências de notificação (aba)** | `configuracoes/NotificationsTab.tsx:6-11` (lista literal) e `:29` (`<Switch defaultChecked />`) | `pages/Configuracoes.tsx:14,86` | 🟦 SUGERIDO | Os 4 switches são **decorativos**: sem `checked`, sem `onCheckedChange`, sem persistência. Alternar não grava nada e o estado se perde ao trocar de aba |
| **MFA / segurança** | `configuracoes/SecurityTab.tsx:17-28` (leitura real de `supabase.auth.mfa.listFactors()`), `:30-46` (`mfa.enroll`) | `pages/Configuracoes.tsx:17` | 🟨 PARCIAL | O enroll dispara mas o QR Code **não é renderizado** — o próprio código admite em `:37-38` e joga o payload no `console.log` (`:40`). Falta `mfa.challenge`/`mfa.verify`, ou seja, é impossível concluir a ativação pela UI |

Capacidades de suporte verificadas (contam no total de arquivos, não na tabela de 18):

- **ErrorBoundary global** ✅ — `src/components/ErrorBoundary.tsx:24-37`, com `logger.trackSLO("availability", 0)` em `:36`; usado em `App.tsx:67` dentro de cada rota protegida.
- **Skip-to-content + foco no main** ✅ — `AppLayout.tsx:71-77` (`href="#main-content"`, `sr-only focus:not-sr-only`) e `:112` (`<main id="main-content" tabIndex={-1}>`).
- **Router único com future flags v7** ✅ — `src/components/router/AppRouter.tsx:18-22` consumindo `ROUTER_FUTURE_FLAGS` (`src/lib/routerFutureFlags.ts:10-13`); é o único `BrowserRouter` do app (grep confirma).
- **Toggle de debug realtime restrito a DEV** ✅ — `RealtimeDebugToggle.tsx:20` (`if (!import.meta.env.DEV) return null`).
- **Diálogo de atalhos (`?`)** ✅ — `KeyboardShortcutsDialog.tsx:51-62` (listener global com guarda de campo editável em `:11-17`), montado por `AppLayout.tsx:68`.

---

## Divergências entre a documentação e o código (README/CHANGELOG vs. o que o código faz)

### 1. Contrato do LiveAnnouncer — README **CORRETO** (verificado linha a linha)

O `README.md:69-92` afirma dois canais aria-live portados em `document.body` e a
matriz de delays 0 / 0 / 120 ms. Confrontado com o código:

| Afirmação do README | Linha do README | Código | Veredito |
|---|---|---|---|
| duas regiões portadas em `document.body` | `README.md:71-76` | `LiveAnnouncer.tsx:99-122` (`createPortal(..., document.body)`) | ✅ confere |
| `role="status" aria-live="polite"` | `README.md:75` | `LiveAnnouncer.tsx:102-108` | ✅ confere |
| `role="alert" aria-live="assertive"` | `README.md:76` | `LiveAnnouncer.tsx:111-117` | ✅ confere |
| `useAnnounce()` — canal do chamador, 0 ms | `README.md:83` | `LiveAnnouncer.tsx:50-63` (default `"polite"`, sem `setTimeout` de atraso) | ✅ confere |
| `useAnnounceError()` — assertivo, 0 ms | `README.md:84` | `LiveAnnouncer.tsx:72-77` (`priority: AnnouncePriority = "assertive"`, chamada direta) | ✅ confere |
| `useAnnounceSuccess()` — assertivo, **120 ms** default, `0` opta por sair | `README.md:85,87-90` | `LiveAnnouncer.tsx:79-89` (`delayMs: number = 120`; `if (ms === 0)` chama síncrono) | ✅ confere |
| hooks são no-op fora do provider | `README.md:78-79` | `src/hooks/useAnnounce.ts:9-11` (`noop`, `noopError`, `noopSuccess`) | ✅ confere |
| teste de fumaça de rotas existe | `README.md:135-137` | `src/test/regressions/routes-smoke.test.tsx` existe | ✅ confere |

**Este é o único bloco do README que bate 100% com o código.** As divergências
reais estão abaixo.

### 2. `/realtime-status` fura o gate de admin de `/status`  🔴

- `src/App.tsx:117` — `<Route path="/status" element={<Protected role="admin"><Status /></Protected>} />`
- `src/App.tsx:119` — `<Route path="/realtime-status" element={<Protected><Status /></Protected>} />`

A mesma página é montada duas vezes; só uma exige `admin`. Qualquer usuário
autenticado acessa o conteúdo "restrito" por `/realtime-status`. O menu reforça a
intenção de restrição — `AppSidebar.tsx:131` marca o item com `role: "admin"` e
`:301-302` o filtra — e o teste `AppSidebar.test.tsx:16-21` cristaliza essa
intenção; a rota alternativa a anula.

### 3. `RealtimeStatusDot` linka todo mundo para uma rota admin-only

`RealtimeStatusDot.tsx:87` — `<Link to="/status" ...>` com `aria-label` "Clique
para ver detalhes" (`:89-93`), renderizado no header para **todos** os usuários
(`AppHeader.tsx:233`). Para um não-admin o clique cai em
`ProtectedRoute.tsx:39-41` → redirect para `/` + toast "Acesso negado"
(`:18-20`). O destino coerente seria `/realtime-status`.

### 4. Sonner (toasts) lê o tema de `next-themes`, que o app não usa

- `src/components/ui/sonner.tsx:2` — `import { useTheme } from "next-themes"`
- `src/components/ui/sonner.tsx:8` — `const { theme = "system" } = useTheme()`
- Grep `next-themes` em `src/`: **1 única ocorrência**, a própria linha 2. Nenhum
  `ThemeProvider` de `next-themes` é montado — `App.tsx:11,81` usa o
  `ThemeProvider` próprio de `src/hooks/useTheme.tsx`.

Resultado medido: `theme` sempre cai no default `"system"`, então o Sonner nunca
acompanha a escolha manual claro/escuro do usuário (`AppHeader.tsx:306`
`setTheme(value)` → `useTheme.tsx:64`). `next-themes@^0.3.0` continua no
`package.json:69` só por causa desta linha.

### 5. Diálogo de atalhos crava "limite de 10 fixados", mas o limite é configurável

- `KeyboardShortcutsDialog.tsx:115` — hint: *"Disponível na busca quando o limite
  de **10** fixados é atingido"*
- O limite real vem de `user_preferences.pinned_limit`
  (`src/hooks/usePinnedLimit.ts:72-73`) e é editável entre `MIN_PINNED_LIMIT` e
  `MAX_PINNED_LIMIT` pela UI (`PinnedLimitCard.tsx:71-95`). A UI da busca lê o
  valor dinâmico (`GlobalSearch.tsx:72-73`, `PinnedSection.tsx:170-173`).

Quem mudar o limite para 5 ou 20 verá a ajuda mentir.

### 6. Duas portas para "Favoritos", uma delas inalcançável

- `AppSidebar.tsx:130` aponta "Favoritos" para `/configuracoes/favoritos`.
- `App.tsx:116` registra `/configuracoes/favoritos` → página **`PinnedSearches`**
  (standalone), enquanto `App.tsx:113` registra `/configuracoes/*` → página
  `Configuracoes`. Pela ranquagem de especificidade do React Router v6 (segmento
  estático vence splat), a rota da linha 116 sempre vence.
- Mas `pages/Configuracoes.tsx` **também** tem uma aba Favoritos
  (`:63,77-79` → `configuracoes/FavoritesTab.tsx:4` → `PinnedSearchesContent`),
  selecionada por **query param** (`Configuracoes.tsx:35-37`).

Ou seja: a aba Favoritos só é acessível por `/configuracoes?tab=favoritos`, URL
que nenhum item de menu produz. São dois caminhos de UI para o mesmo conteúdo,
um deles órfão de navegação.

### 7. Comentário de código admitindo funcionalidade incompleta

`configuracoes/SecurityTab.tsx:37-38`:
> `// Aqui normalmente mostraríamos o QR Code contido em data.totp.qr_code`
> `// Por brevidade nesta implementação de excelência, informamos que o fluxo está pronto para o QR Code.`

O toast em `:39` diz ao usuário "Escaneie o QR Code em seu app autenticador" —
mas nenhum QR Code é renderizado. O payload vai para o `console.log` (`:40`).

### 8. Código morto autoassumido no header

`AppHeader.tsx:320-321`:
> `{/* keep isDark referenced for potential future use */}`
> `<span className="sr-only" aria-hidden="true">{isDark ? ... }</span>`

Um `<span>` simultaneamente `sr-only` (só para leitor de tela) e `aria-hidden`
(escondido do leitor de tela) — não comunica nada a ninguém. Existe apenas para
o linter não reclamar da variável `isDark` (`:33`).

---

## Itens de menu que apontam para rotas inexistentes (ou rotas sem item de menu)

### Método

Cruzei os 18 `url`/`to` de `AppSidebar.tsx:36-149` + `:130-132`, os 4 de
`MobileNav.tsx:12-33` e os 7 de `global-search/QuickCommandsList.tsx:23-80`
contra as 31 rotas declaradas em `src/App.tsx:93-126`.

### A) Itens de menu → rota inexistente: **NENHUM**

Todos os 18 destinos do sidebar têm rota correspondente:

| Item (linha) | `url` | Rota |
|---|---|---|
| `AppSidebar.tsx:39` Dashboard | `/` | `App.tsx:95` |
| `:45` Plano de Carreira | `/plano-carreira` | `App.tsx:118` |
| `:51` PDI | `/pdi` | `App.tsx:104` |
| `:57` Avaliação | `/avaliacao` | `App.tsx:99` (`/avaliacao/*`) |
| `:63` Sucessão | `/sucessao` | `App.tsx:100` |
| `:69` Metas e OKRs | `/metas` | `App.tsx:103` (`/metas/*`) |
| `:75` 1:1 | `/one-on-one` | `App.tsx:106` |
| `:81` Reconhecimento | `/reconhecimento` | `App.tsx:102` |
| `:87` Feedback | `/feedback` | `App.tsx:107` |
| `:93` Clima | `/clima` | `App.tsx:108` |
| `:99` Treinamentos | `/treinamentos` | `App.tsx:110` |
| `:105` Ponto | `/ponto` | `App.tsx:122` |
| `:111` Agenda | `/agenda` | `App.tsx:111` |
| `:117` Ausências | `/ausencias` | `App.tsx:97` |
| `:123` Meu Perfil | `/meu-perfil` | `App.tsx:96` |
| `:139` People Analytics | `/analytics` | `App.tsx:101` |
| `:146` Relatórios | `/relatorios/desenvolvimento` | `App.tsx:112` |
| `:130` Favoritos | `/configuracoes/favoritos` | `App.tsx:116` |
| `:131` Status do Sistema | `/status` | `App.tsx:117` |
| `:132` Configurações | `/configuracoes` | `App.tsx:113` |

`MobileNav.tsx:15,20,25,30` (`/`, `/ponto`, `/metas`, `/feedback`) e os 7
`QuickCommandsList.tsx:29,37,45,53,61,69,77` também resolvem
(`/feedback?action=new`, `/metas?action=new`, `/one-on-one?action=new`,
`/pdi?action=new`, `/treinamentos?action=new`, `/clima?action=new`,
`/configuracoes/favoritos`).

Único destino externo: `AppSidebar.tsx:179` → `https://multiplique-se.com`,
renderizado como `<a target="_blank" rel="noopener noreferrer">` (`:230-233`) —
tratamento correto, não é rota.

### B) Rotas sem nenhum item de menu — 13 de 31

| Rota | Linha | Como se chega |
|---|---|---|
| `/auth` | `App.tsx:93` | redirect de `ProtectedRoute.tsx:36` — ok |
| `/reset-password` | `App.tsx:94` | link de e-mail — ok |
| `/dashboard` | `App.tsx:98` | duplicata de `/`; só o `isActive` do MobileNav a reconhece (`MobileNav.tsx:49`) |
| `/pdi/employee/:employeeId` | `App.tsx:105` | detalhe — ok |
| `/treinamentos/visao-geral` | `App.tsx:109` | sub-rota — **sem link no sidebar** |
| `/notificacoes` | `App.tsx:114` | `NotificationsBell.tsx:180` — ok |
| `/notificacoes/historico` | `App.tsx:115` | **nenhum link encontrado no escopo** |
| `/realtime-status` | `App.tsx:119` | duplicata insegura de `/status` (ver divergência 2) |
| `/ajuda/realtime` | `App.tsx:120` | **nenhum link encontrado no escopo** |
| `/demo/feedback-announce` | `App.tsx:121` | **página de demo empacotada em produção**, sem link |
| `/configuracoes/organizacao` | `App.tsx:123` | `configuracoes/OrganizationTab.tsx:27` — ok |
| `/admin/integracoes` | `App.tsx:124` | `OrganizationTab.tsx:48` (só admin) — ok |
| `/admin/relatorios/:code` | `App.tsx:125` | parametrizada — ok |

### C) Defeito de destaque do item ativo (`isActive` com `startsWith`)

`AppSidebar.tsx:186-189`:
```
const isActive = (path: string) => {
  if (path === "/") return location.pathname === "/";
  return location.pathname.startsWith(path);
};
```
Em `/configuracoes/favoritos`, tanto "Favoritos" (`:130`, `/configuracoes/favoritos`)
quanto "Configurações" (`:132`, `/configuracoes`) retornam `true`. Consequência
medida: **dois** itens recebem `aria-current="page"` (`:308`) e o realce visual
(`:312-314`) ao mesmo tempo — ambiguidade para leitor de tela e para o olho.
O mesmo padrão afeta `/configuracoes/organizacao`.

---

## Componentes shadcn/ui sem consumidor (lista, com prova do método de grep)

### Método (3 padrões, para não classificar código vivo como órfão)

Não existe barrel em `src/components/ui/` — confirmado:
`ls src/components/ui/index.ts` → *No such file or directory*. Logo, todo uso tem
de aparecer por caminho de import **ou** por símbolo JSX.

**Padrão 1 — import por caminho** (alias e relativo, excluindo o próprio arquivo):
```
grep -rlE "(@/components/ui/<nome>\"|@/components/ui/<nome>'|from \"\./<nome>\"|from '\./<nome>')" \
  src --include=*.ts --include=*.tsx | grep -v "^src/components/ui/<arquivo>$" | wc -l
```

**Padrão 2 — símbolo JSX/named import fora da pasta ui**, usando o nome real
exportado por cada arquivo (extraído com `grep -oE "^export ..."`):
```
grep -rn "\b<Simbolo>" src --include=*.ts --include=*.tsx | grep -v "^src/components/ui/"
```

**Padrão 3 — re-export indireto**: `grep -rn "ui/<nome>" src` (pega qualquer
menção ao caminho, inclusive dentro de outros barrels como
`src/components/layout/index.ts` e `src/components/charts/index.ts`).

Os três padrões retornaram **0 resultados** para os 14 arquivos abaixo (o padrão
2 acusou 1 falso positivo em `Breadcrumb`, que era a substring de
`getBreadcrumbs` em `AppHeader.tsx:40` — verificado e descartado; `AppHeader`
constrói breadcrumbs à mão em `:187-223`, sem usar o componente).

### ⬛ MORTO — biblioteca gerada, 14 de 53 arquivos (≈1.870 linhas)

> Nota de classificação: **código de biblioteca não utilizado, remoção é de
> baixo risco**. São arquivos que o `shadcn/ui` entrega inteiros por padrão;
> nenhum contém lógica de negócio do RH360.

| Arquivo | Linhas | Export (linha) | Símbolo testado no padrão 2 |
|---|---|---|---|
| `src/components/ui/accordion.tsx` | 52 | `:52` | `Accordion` |
| `src/components/ui/aspect-ratio.tsx` | 5 | `:5` | `AspectRatio` |
| `src/components/ui/breadcrumb.tsx` | 90 | `:82` | `Breadcrumb` |
| `src/components/ui/carousel.tsx` | 224 | `:224` | `Carousel` |
| `src/components/ui/chart.tsx` | 303 | `:9` | `ChartContainer`, `ChartTooltip` |
| `src/components/ui/context-menu.tsx` | 178 | `:162` | `ContextMenu` |
| `src/components/ui/drawer.tsx` | 87 | `:76` | `Drawer` |
| `src/components/ui/hover-card.tsx` | 27 | `:27` | `HoverCard` |
| `src/components/ui/input-otp.tsx` | 61 | `:61` | `InputOTP` |
| `src/components/ui/menubar.tsx` | 207 | `:190` | `Menubar` |
| `src/components/ui/navigation-menu.tsx` | 120 | `:110` | `NavigationMenu` |
| `src/components/ui/resizable.tsx` | 37 | `:37` | `ResizablePanel` |
| `src/components/ui/sidebar.tsx` | 637 | `:612` | `SidebarProvider` |
| `src/components/ui/use-toast.ts` | 3 | `:3` | `useToast` |

**Observações que exigiram checagem extra (não são falsos positivos):**

- `src/components/ui/chart.tsx` (303 linhas, wrapper oficial de Recharts) está
  morto porque `src/components/charts/` reimplementou tudo direto sobre a lib
  (`ENPSTrendChart.tsx:1-9`, `FeedbackCharts.tsx:4-15` etc.), com um shim
  próprio de refs em `charts/recharts-fixes.tsx:47-63`. Duas camadas de
  abstração de gráfico coexistem; só uma é usada.
- `src/components/ui/sidebar.tsx` (637 linhas, o maior arquivo do escopo) é o
  sidebar do shadcn. O app usa o `AppSidebar.tsx` próprio (`AppLayout.tsx:85`).
  É também o único ponto do escopo com `Math.random()` (`:536`).
- `src/components/ui/use-toast.ts` é um re-export de 3 linhas
  (`:1` → `@/hooks/use-toast`). Todos os 7+ consumidores reais importam
  **direto do hook** (`src/components/audit/JobDetailsSheet.tsx:16`,
  `src/components/ponto/AbsencesCard.tsx:19`, …). O arquivo em `ui/` é ponte
  para lugar nenhum.
- `src/components/ui/motion-card.tsx` (32 linhas, `MotionCard`) **também está
  morto**, mas é código **autoral** do projeto, não do shadcn — o docblock em
  `:10-13` diz "Reusable motion wrapper used across cards and KPI tiles" e
  nenhum card o usa. Listado à parte porque a nota "remoção de baixo risco" não
  se aplica da mesma forma: é intenção de design abandonada.

### ⬛ MORTO fora da pasta ui — 2 arquivos

| Arquivo | Linhas | Prova |
|---|---|---|
| `src/components/NavLink.tsx` | 28 | Wrapper de compatibilidade (`:11-24`) com API `activeClassName`/`pendingClassName`. `grep -rn "components/NavLink"` → 0; `grep "from \"./NavLink\"\|from \"../NavLink\""` → 0; não há `src/components/index.ts`. Os consumidores reais importam `NavLink` **do `react-router-dom`** (`AppSidebar.tsx:25`, `MobileNav.tsx:1`) |
| `src/components/charts/OKRProgressChart.tsx` | 75 | `grep -rn "OKRProgressChart\|<OKRProgress" src` → só 2 linhas: a definição (`:20`) e o re-export do barrel (`charts/index.ts:6`). Nenhuma página importa. É o único gráfico com dado embutido (ver seção seguinte) |

---

## Dado fictício / hardcoded

### 1. Série de dados inventada dentro de um gráfico ⬛+🔴

`src/components/charts/OKRProgressChart.tsx:13-18`:
```
const data = [
  { quarter: "Q1", concluidos: 8,  emAndamento: 12, atrasados: 2, meta: 85 },
  { quarter: "Q2", concluidos: 15, emAndamento: 8,  atrasados: 3, meta: 85 },
  { quarter: "Q3", concluidos: 12, emAndamento: 10, atrasados: 4, meta: 85 },
  { quarter: "Q4", concluidos: 8,  emAndamento: 14, atrasados: 4, meta: 85 },
];
```
O componente (`:20`) **não aceita props** — renderiza esses números sempre. Está
exportado no barrel (`charts/index.ts:6`), pronto para ser montado por engano em
qualquer página. Hoje está morto, o que é a única razão de não haver números
falsos na tela. Contraste com os 7 gráficos vivos, que recebem dado por prop:
`ENPSTrendChart.tsx:12-16`, `EngagementPieChart.tsx:3-9`,
`OneOnOneFrequencyChart.tsx:4-8`, `FeedbackCharts.tsx:32-38`,
`FeedbackTrendChart.tsx:29-34`, `TeamProgressChart.tsx:22-27`,
`PerformanceRadarChart.tsx:31-48`.

### 2. Fallbacks de gráfico — zerados, não fictícios ✅

Estes usam valores fixos, mas **todos zerados/neutros** e rotulados como vazio —
não simulam dados:
- `FeedbackTrendChart.tsx:20-27` — 6 meses com `praise/constructive/suggestion: 0`.
- `PerformanceRadarChart.tsx:20-27` — 6 competências com `score: 0`, com overlay
  "Ainda não há avaliações" (`:147-152`) e justificativa técnica documentada em
  `:85-91` (Recharts exige ≥3 vértices).
- `TeamProgressChart.tsx:18-20` — `{ name: "Sem dados", progress: 0 }`.
- `ENPSTrendChart.tsx:17-23` e `EngagementPieChart.tsx:12-18` — nem renderizam o
  gráfico: devolvem mensagem de estado vazio.

### 3. Nome de empresa hardcoded + botão que não salva 🟨

`configuracoes/OrganizationTab.tsx:68`:
```
<Input defaultValue="Empresa LTDA" disabled={!isAdmin} ... />
```
Campo não controlado, sem `value`/`onChange`, sem leitura de banco. O botão
"Salvar Organização" (`:72`) dispara
`toast.info("Configuração de organização em breve!")` — não persiste nada.

### 4. Switches de notificação puramente decorativos 🟦

`configuracoes/NotificationsTab.tsx:6-11` define 4 preferências como array
literal e `:29` renderiza `<Switch defaultChecked />` — sem estado, sem handler,
sem persistência.

### 5. `Math.random()` — 2 ocorrências no escopo

| Local | Uso | Veredito |
|---|---|---|
| `src/components/ui/sidebar.tsx:536` | largura aleatória de skeleton (`Math.floor(Math.random() * 40) + 50`) | Cosmético e, além disso, em arquivo morto |
| `configuracoes/ProfileTab.tsx:33` | `` `${user.id}-${Math.random()}.${fileExt}` `` como nome de arquivo no Storage | ⚠️ Não é dado fictício, é **geração de ID por PRNG não-criptográfico**; `crypto.randomUUID()` seria o correto. Também acumula lixo: cada upload cria um objeto novo em `avatars` sem remover o anterior (`:35-50`) |

### 6. Sem `TODO`/`FIXME`/`HACK`/`mock`/`lorem` no escopo

`grep -rniE "TODO|FIXME|HACK|\bmock\b|dummy|lorem"` sobre os 129 arquivos de
produção do escopo retornou **0 marcadores reais** — só falsos positivos da
palavra portuguesa "todos" (ex.: `PinnedFilters.tsx:15` `label: "Todos"`,
`header-tooltips.ts:11`). A dívida técnica deste escopo **não está sinalizada
por comentário**; está nos 3 itens acima e nas divergências 7 e 8.

### 7. Strings pt-BR literais (dívida de i18n, não dado falso)

Toda a copy visível é literal, com o provider de i18n montado e ocioso
(ver capacidade "i18n"). Concentrações principais:
`layout/header-tooltips.ts:56-104` (centralizado e documentado como ponto de
entrada futuro para i18n em `:20-22`), `KeyboardShortcutsDialog.tsx:94-142`,
`pinned/dndA11y.ts:6-9`, `pinned/PinnedListItem.tsx:14-20`,
`SyncStatusBadge.tsx:24-31`, `RealtimeStatusDot.tsx:16-27`.

---

## Cobertura declarada (li X de Y arquivos)

**Escopo em disco: 140 arquivos** — 129 de produção + 11 de teste
(`layout/AppSidebar.test.tsx`, `layout/__tests__/` ×5,
`layout/global-search/__tests__/` ×3, `pinned/__tests__/` ×2).

Distribuição medida com `find … -type f | wc -l`:

| Diretório | Arquivos (total) | Produção | Teste |
|---|---|---|---|
| `src/components/layout/` (inclui `global-search/` e `hooks/`) | 41 | 32 | 9 |
| `src/components/ui/` | 53 | 53 | 0 |
| `src/components/pinned/` | 16 | 14 | 2 |
| `src/components/charts/` | 11 | 11 | 0 |
| `src/components/configuracoes/` | 6 | 6 | 0 |
| `src/components/a11y/` | 3 | 3 | 0 |
| `src/components/notifications/` | 2 | 2 | 0 |
| `src/components/filters/` | 1 | 1 | 0 |
| `src/components/auth/` | 1 | 1 | 0 |
| `src/components/router/` | 1 | 1 | 0 |
| soltos em `src/components/` | 2 | 2 | 0 |
| raiz (`App.tsx`, `main.tsx`, `index.css`) | 3 | 3 | 0 |
| **Total** | **140** | **129** | **11** |

### O que foi lido, e como

**Li integralmente (100% das linhas) — 84 arquivos:**

- `src/components/layout/` — os 32 arquivos de produção (AppLayout, AppSidebar,
  AppHeader, MobileNav, GlobalSearch, KeyboardShortcutsDialog, PageLoader,
  RealtimeStatusDot, RealtimeDebugToggle, header-tooltips, index,
  keyboard-shortcuts-context + os 9 componentes, 7 hooks, `icons.ts`,
  `buildPinnableMap.ts`, `types.ts` e `index.ts` de `global-search/`).
- `src/components/pinned/` — os 14 de produção.
- `src/components/charts/` — os 11.
- `src/components/configuracoes/` — os 6.
- `src/components/a11y/` — os 3.
- `src/components/notifications/`, `filters/`, `auth/`, `router/` — os 5.
- soltos: `ErrorBoundary.tsx`, `NavLink.tsx` — 2.
- raiz: `App.tsx`, `main.tsx` — 2.
- `src/components/ui/` — 9 arquivos: `use-toast.ts`, `toaster.tsx`,
  `sonner.tsx`, `motion-card.tsx`, `empty-state.tsx`(parcial→completo por grep),
  `skeletons.tsx`, `native-select.tsx`, `date-picker.tsx`, `skeleton.tsx`.

**Li parcialmente (cabeçalho de 25 linhas + varredura completa por grep de
exports, símbolos, consumidores e marcadores de dado fictício) — 45 arquivos:**
os demais de `src/components/ui/`. São wrappers Radix/CVA de 5 a 637 linhas cujo
conteúdo relevante para esta auditoria (export, consumidores, `Math.random`,
hardcode) foi coberto por grep exaustivo.

**Li por estrutura (mapa de seletores/tokens via grep, não linha a linha) —
1 arquivo:** `src/index.css` (483 linhas) — mapeados `:root` (`:10`), `.dark`
(`:97`), `.hc` (`:165`), `.hc.dark` (`:208`), reforços `.hc *` (`:251`) e
`.hc :focus-visible` (`:255`), `@layer utilities` (`:276`) e
`@media (prefers-reduced-motion: reduce)` (`:466`).

**Não abri — 10 arquivos de teste** (fora do escopo de classificação; apenas
`AppSidebar.test.tsx` foi lido, para confrontar a intenção de restrição por
papel). Eles foram, contudo, contabilizados como consumidores no censo de
órfãos.

### Cobertura efetiva

- **Arquivos de produção analisados com evidência: 129 / 129 (100%)**
- **Lidos integralmente: 84 / 129 (65%)**
- **Analisados por cabeçalho + grep exaustivo: 45 / 129 (35%)**, todos em
  `src/components/ui/`
