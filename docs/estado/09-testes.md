# 09 — Testes: o que de fato está protegido

> Auditoria de estado — escopo exclusivo: suíte de testes (`src/test/`, todos os
> `*.test.ts(x)` / `*.spec.ts(x)` em `src/`, `src/**/__tests__/`) e `vitest.config.ts`.
> Regra aplicada: **medir, não confiar**. Toda afirmação cita `caminho:linha`.

---

## Resumo

> **Atualizacao (E154, 2027-01-01):** texto do risco de engajamento alinhado aos 4 sinais reais da formula (`eNPS`, queda do `eNPS`, ausencias e falta de 1:1); desligamentos nao entram. Sem logica nem teste novo: `npx vitest run src/test/regressions` -> 107 arquivos / 585 testes passando; `tsc --noEmit -p tsconfig.app.json` 0 erros; eslint limpo; `rg -i turnover .lovable/plan.md` 0 ocorrencias.
> **Atualizacao (E136, 2027-01-01):** o helper compartilhado `src/test/tz-emulation.ts` substitui as condicoes de fuso por emulacao (`applyTimezone`/`restoreTimezone`, com `delete process.env.TZ` quando o valor original e indefinido). Os 5 arquivos de data rodam 344/344 com `TZ=UTC` e `TZ=America/Sao_Paulo` e `toLocalDateString-iso-utc` roda 19/19 sem skip. O ponto 4 deste levantamento esta resolvido e a atribuicao de `undefined` a `process.env.TZ` (descrita abaixo) foi eliminada; o texto abaixo permanece como registro do diagnostico original. Ver `docs/plano-execucao-2026-12-25/verificacao-e136.md`.
> **Atualizacao (E135, 2027-01-01):** o teste-espelho `src/test/regressions/cron-failure-notifications.test.ts` foi substituido por teste do codigo real: a logica pura saiu para `supabase/functions/notify-cron-failures/logic.ts` e o teste importa esse modulo (7/7; `hardening-lote3-contracts.test.ts` 9/9). O ponto 3 deste levantamento (abaixo) esta **resolvido**; o item 4 da etapa (republicar a funcao e conferir 401) esta **BLOQUEADO por D01/E004**. Producao/Vercel: NAO VERIFICADO.

A suíte tem **114 arquivos e 13.966 linhas** (`find ... | xargs wc -l` → `13966 total`),
**1.085 testes** executados nos 113 arquivos que reportaram e **1.307 asserções `expect`**. Ela é grande, disciplinada e — em vários
domínios — genuinamente boa: `src/lib/ponto/` e `src/test/regressions/notificacoes-*`
testam funções puras reais, importadas de verdade, com asserções específicas.

Mas a pergunta não é "existe teste?" e sim "o teste protege alguma coisa?". Medindo isso:

1. **RBAC e proteção de rota não são protegidos por nenhum teste.** `src/test/mocks/auth.tsx:28`
   define `hasRole: () => true` e `src/test/mocks/auth.tsx:36-38` substitui `ProtectedRoute`
   por um passa-tudo. **38 arquivos de teste** importam esse mock. O único teste do
   `useAuth` real (`src/hooks/__tests__/useAuth.test.tsx:24`) tem **um** caso — "should
   initialize with loading state" — e nunca exercita `hasRole`. Não existe nenhum teste
   capaz de detectar um vazamento de permissão.
2. **O único teste de RLS é vacuamente verdadeiro** (`src/test/rls/feature_flags.test.ts:18`)
   e ainda por cima bate no **projeto Supabase de produção** (o `.env` está versionado).
3. **Um teste-espelho grave e já divergente**: `src/test/regressions/cron-failure-notifications.test.ts:28-113`
   reimplementa a Edge Function e usa `.eq()` onde a produção usa `.like()`.
4. **6 testes são silenciosamente pulados** conforme o fuso do runner
   (`src/lib/__tests__/toLocalDateString-iso-utc.test.ts`), medido: `19 tests | 6 skipped`.
5. **Domínios inteiros sem um único teste**: sucessão, reconhecimento, people analytics,
   calibração/9-box. **50 dos 76 hooks** (`src/hooks/*.ts*`) não são referenciados por
   nenhum teste.

Pontos fortes reais: nenhum `describe.skip`/`it.skip`/`.only`/`xit` em todo o repositório;
nenhum import apontando para módulo inexistente; nenhum arquivo de teste fora do `include`
do runner; nenhum teste sem `expect`.

---

## Execução real da suíte

Comando: `npx vitest run` em `/home/user/people-hub-v2`, com `node_modules` já instalado.

### Aviso de honestidade sobre a medição

**A execução não completou.** Dois fatos precisam ser declarados antes dos números:

- Durante toda a minha execução havia **outras execuções concorrentes do vitest** no mesmo
  container (verificado com `ps -eo pid,etime,args`: PID 12629 rodando `timeout 900 npx vitest run`
  em paralelo, e depois um terceiro processo — 18 processos vitest simultâneos no pico).
  Cada run usa `maxWorkers: 8` (`vitest.config.ts:21`). As durações abaixo estão infladas
  por contenção de CPU.
- **113 dos 114 arquivos reportaram resultado. 1 arquivo nunca terminou.**

### Números medidos (113 de 114 arquivos)

| Métrica | Valor medido |
|---|---|
| Arquivos de teste no repo | **114** |
| Arquivos que reportaram resultado | **113** |
| Arquivos que **não terminaram** | **1** |
| Testes executados (soma dos 113 arquivos) | **1.085** |
| Arquivos com falha | **1** (`src/test/a11y/pages.test.tsx`) |
| Testes com falha | **2** |
| Testes pulados | **6** (todos em `toLocalDateString-iso-utc.test.ts`) |
| Arquivos passando | **112** |

Linha exata do arquivo que falhou, extraída do log:

```
 ❯ src/test/a11y/pages.test.tsx (8 tests | 2 failed) 7618ms
     ✓ não tem violações WCAG 2 A/AA  3252ms
     × não tem violações WCAG 2 A/AA 922ms
     ✓ não tem violações WCAG 2 A/AA  623ms
     × não tem violações WCAG 2 A/AA 1227ms
     ✓ ...
```

Os 8 casos de `pages.test.tsx` têm **o mesmo nome** (`src/test/a11y/pages.test.tsx:40`,
dentro de `describe.each`), então a saída em árvore **não identifica quais páginas
falharam** — 8 linhas idênticas, 2 com `×`. Cruzando a posição (`2ª` e `4ª`) com a ordem
de declaração do array `pages` (`src/test/a11y/pages.test.tsx:28-36`: Dashboard, Metas,
Feedback, OneOnOne, Avaliacao, PDI, Clima, Treinamentos), as falhas correspondem a
**Metas** e **OneOnOne**. Registro isso como **inferência por posição, não como medição
direta**: o detalhamento nomeado das violações só sai no sumário final, que nunca foi
emitido porque o run não terminou. Que um teste de a11y não diga qual página quebrou já
é, por si, um defeito de diagnóstico da suíte.

Não afirmo que essas 2 falhas sejam regressões reais de acessibilidade: `vitest.config.ts:26`
define `retry: process.env.CI ? 2 : 0` — localmente não há retry, e o próprio comentário
em `vitest.config.ts:13-15` admite que a suíte estoura timeout sob contenção de CPU.
**Não consegui distinguir falha real de flake de contenção.**

Linha do arquivo pulado:

```
 ✓ src/lib/__tests__/toLocalDateString-iso-utc.test.ts (19 tests | 6 skipped) 37ms
```

### O arquivo que não termina

`src/test/regressions/audit-log-reload-and-reset.test.tsx` — 92 linhas, **2 testes**.

- No run completo: não reportou resultado depois de **>9 minutos** (os outros 113 já
  haviam terminado).
- Executado **isoladamente**: `timeout 180 npx vitest run src/test/regressions/audit-log-reload-and-reset.test.tsx`
  → `Terminated`, `RC=143` (SIGTERM do `timeout`). Não completou em 180s.

Com `testTimeout: 20000` (`vitest.config.ts:16`), 2 testes deveriam encerrar em ~40s no
pior caso. O arquivo monta `AuditLogTab` (`audit-log-reload-and-reset.test.tsx:46`) e usa
`waitFor` em 4 pontos (linhas 48, 61, 75, 84). Seja hang real ou lentidão extrema, o
efeito prático é o mesmo: **em CI esse arquivo consome o job inteiro ou estoura, e a
regressão que ele deveria proteger (reset de `_offset` na troca de filtro de auditoria)
não é verificada de forma confiável.**

### Onde a suíte roda

- `.github/workflows/ci.yml:22` → `bun run test` → `vitest run` (suíte inteira).
- `.github/workflows/a11y.yml:19` → `npx vitest run src/test/a11y`.
- `.github/workflows/regressions.yml` → subconjunto de rotas/smoke, em Node 18 e 20.
- Não há hooks husky ativos (`.husky/` existe mas está vazio).

Durações reais medidas (com contenção):

| Arquivo | Duração |
|---|---|
| `src/test/regressions/routes-smoke.test.tsx` (75 testes) | 26.418ms |
| `src/test/regressions/e2e-high-contrast-shortcut.test.tsx` | 8.701ms |
| `src/test/a11y/pages.test.tsx` | 7.618ms |
| `src/test/rls/feature_flags.test.ts` (1 teste) | **7.125ms** |
| `src/test/regressions/audit-log-reload-and-reset.test.tsx` | **nunca terminou** |

---

## Cobertura por domínio de negócio

Mapeamento derivado dos imports de produção de cada um dos 114 arquivos (extraídos por
script: imports estáticos, dinâmicos e `vi.mock`).

| Domínio | Arquivos de teste | O que é protegido | O que **NÃO** é protegido |
|---|---|---|---|
| **Ponto** | 8 em `src/lib/ponto/__tests__/` (`workedMinutes`, `hoursBank`, `cltCompliance`, `compensation`, `perimeter`, `pontoGuard`, `teamAttendance`, `buildPontoInsert`) + `src/hooks/ponto/__tests__/deriveStatusFromEntries.test.ts` | Melhor domínio da suíte. Funções puras importadas de verdade: cálculo de minutos trabalhados, banco de horas, conformidade CLT, perímetro geográfico, montagem do insert | UI de `src/pages/Ponto.tsx` (só smoke); `useGeolocation` sem teste; edge functions `ponto-insights` e `ponto-reminders` sem teste |
| **Notificações** | ~20 arquivos `src/test/regressions/notificacoes-*` e `notifications-*` + `src/hooks/__tests__/useNotifications.*` (3) | Muito forte. Filtros por URL, precedência URL vs storage, faixas customizadas de data, storage corrompido, cooldown, dedupe de feedback, `aria-live`, badge de não lidas, canal realtime | Envio real via RPC `notify_user`; rate limit do lado servidor; preferências por usuário |
| **Auditoria** | `src/lib/__tests__/auditDiff.test.ts`, `src/test/regressions/audit-log-reload-and-reset.test.tsx` (**não termina**), `analyze-hot-tables-card`, `db-storage-card`, `slow-queries-card`, `job-history-view`, `src/hooks/__tests__/useSecurityAuditByActor.test.ts`, `useCleanupRunLog.test.ts` | Diff de auditoria; renderização dos cards de diagnóstico de banco | Paginação/reset de filtro (o teste existe mas **não roda até o fim**); `useSecurityAuditLog`, `useSecurityAlertSettings`, `useRateLimitHits*` sem teste |
| **Datas (transversal)** | `dates.test.ts`, `dates-db-bridge`, `dates-roundtrip-day22` (250 testes), `surveyDates`, `toLocalDateString-iso-utc`, `dates-timezone-shift`, `no-raw-date-parsing` | Excelente. Shift de fuso em colunas `date`, round-trip, guarda estática contra `new Date()` cru | 6 casos pulados conforme fuso do runner (ver seção de skips) |
| **Clima / pesquisa** | `clima-comments-no-pii`, `clima-no-ref-warning`, `clima-survey-dates`, `src/lib/__tests__/surveyDates.test.ts`, a11y `Clima` | Ausência de PII nos comentários; datas da pesquisa; ausência de warning de ref | `useEngagement` sem teste; `analyze-sentiment` (edge fn) sem teste; agregação de resultados |
| **PDI** | `pdi-list-realtime`, `pdi-announce-delay`, `pdi-mutations-error-announce`, `pdi-update-plan-status-announce`, a11y `PDI` | Realtime da lista; anúncios de acessibilidade em mutações e erros | `usePDIByEmployee` sem teste; regras de negócio do plano; `PDIEmployee` só smoke |
| **Treinamentos** | `training-announce-delay`, `training-due-date-no-shift`, `mutations-announce` (via `useTrainings`), a11y `Treinamentos` | Prazo sem shift de fuso; anúncios de mutação | `useLearningPaths` sem teste; `notify-training-deadlines` (edge fn) sem teste; matrícula/conclusão |
| **Metas / OKR** | `src/lib/okr.test.ts`, `mutations-announce` (via `useObjectiveMutations`), a11y `Metas` (**falhando**) | Cálculo de OKR (função pura importada de verdade) | `useObjectivesList`, `useCycleConfig` sem teste; a11y de `Metas` está falhando |
| **Avaliação** | `src/lib/evaluation/stateMachine.test.ts`, `radar-axes`, `dashboard-radar-axes`, a11y `Avaliacao` | Máquina de estados da avaliação; eixos do radar | `useEvaluationMutations`, `useEvaluationsList`, `useEvaluationDetail` sem teste |
| **1:1** | `mutations-announce` (via `useOneOnOneMutations`), a11y `OneOnOne` (**falhando**) | Apenas o anúncio de acessibilidade da mutação | `useOneOnOnesList` sem teste; agendamento; `notify-one-on-one-reminders` (edge fn) sem teste. a11y falhando |
| **Feedback** | `useNotifications.feedback-dedupe.test.ts`, a11y `Feedback` | Dedupe de notificação de feedback | `useFeedbacks` sem teste; criação/visibilidade de feedback |
| **Ausências** | `src/pages/__tests__/AusenciasWorkflow.test.tsx` | Fluxo da página | `useLeaveWorkflow` sem teste |
| **Organização** | `src/pages/__tests__/Organizacao.test.tsx` (**1 teste**) | Praticamente nada — 1 caso | `useOrganization` sem teste; organograma |
| **Sucessão** | **nenhum** | **nada** | `src/pages/Sucessao.tsx`, `useSuccession`, `useNineBox`, `useCalibration` — zero cobertura |
| **Reconhecimento** | **nenhum** | **nada** | `src/pages/Reconhecimento.tsx`, `useRecognition` — zero cobertura |
| **People Analytics** | **nenhum** | **nada** | `src/pages/PeopleAnalytics.tsx`, `usePeopleAnalytics`, `useHeadcount` — zero cobertura |
| **Plano de carreira** | só `routes-smoke` | Monta sem lançar | `useCareerProgress` sem teste |
| **Agenda** | só `routes-smoke` | Monta sem lançar | `useAgenda` sem teste |
| **Auth / RBAC** | `src/hooks/__tests__/useAuth.test.tsx` (**1 teste**) | Apenas o estado inicial de loading | **`hasRole` nunca é exercitado.** `src/pages/Auth.tsx`, `ResetPassword.tsx`, `MeuPerfil.tsx` sem teste. Ver seção de RLS |
| **Acessibilidade** | `src/test/a11y/pages.test.tsx` (8 páginas), `live-announcer`, `announce-*`, `high-contrast-*` (4) | axe WCAG 2 A/AA em 8 páginas; alto contraste; `LiveAnnouncer` | Contraste de cor **desativado** (`src/test/a11y/pages.test.tsx:22-24`); 24 das 32 páginas sem checagem axe; 2 das 8 falhando |
| **Rotas** | `routes-smoke` (75 testes), `routes-navigation`, `routes-splat-relative` | Todas as 21 páginas montam sem lançar e sem warning de Router | **`ProtectedRoute` está mockado** — o "smoke de rotas protegidas" monta as páginas com o portão de auth removido |
| **Edge Functions** | **nenhuma importada** | **nada** | As 12 funções em `supabase/functions/` não são importadas por nenhum teste (são Deno). A única "coberta" é via teste-espelho — ver abaixo |

### Páginas sem nenhuma referência em testes (8 de 32)

`Auth`, `MeuPerfil`, `NotFound`, `PeopleAnalytics`, `Reconhecimento`, `ReportRunner`,
`ResetPassword`, `Sucessao`.

### Hooks sem nenhuma referência em testes: 50 de 76

Entre eles, os que carregam regra de negócio central: `useEvaluationMutations`,
`useEvaluationsList`, `useEvaluationDetail`, `useCalibration`, `useNineBox`,
`useObjectivesList`, `useOneOnOnesList`, `useFeedbacks`, `useEngagement`,
`useLearningPaths`, `useSuccession`, `useRecognition`, `usePeopleAnalytics`,
`useCareerProgress`, `useLeaveWorkflow`, `useSecurityAuditLog`, `useOrganization`,
`useFeatureFlag`, `useCycleConfig`, `usePIM`, `useGeolocation`.

---

## Testes-espelho (reimplementam em vez de importar)

Método: para cada um dos 114 arquivos, script resolveu todo especificador de import
(`import`, `import()` dinâmico, `vi.mock`) e classificou como "produção" se aponta para
`src/` fora de `src/test/` e fora de `*.test.*`. **4 arquivos têm zero imports de produção.**
Analisando um a um:

### 1. `src/test/regressions/cron-failure-notifications.test.ts` — TESTE-ESPELHO GRAVE

`cron-failure-notifications.test.ts:28-113` define `runFailureNotifier()`, que **reimplementa
localmente** a Edge Function `supabase/functions/notify-cron-failures/index.ts`. O próprio
arquivo admite (`:8-9`): *"The edge function runs in Deno and cannot be imported here directly,
so this test exercises the same flow"*. Os `expect` das linhas 137, 143, 146-148, 170 e 175
avaliam **a reimplementação do teste**, não o código de produção.

**E já divergiu.** Comparação linha a linha:

| Comportamento | Produção | Espelho no teste |
|---|---|---|
| Query de dedupe | `index.ts:110` → `.like("link", "/configuracoes?tab=audit&runid=${f.runid}%")` | `cron-failure-notifications.test.ts:94` → `.eq("link", link)` |
| Fallback de mensagem | `index.ts:127` → `f.return_message?.trim() \|\| "(sem mensagem de retorno)"` | ausente (`:106`) |
| Truncamento | `index.ts:128` `.slice(0, 1900)` e `index.ts:134` `.slice(0, 200)` | ausente |
| Dedup de admins | `index.ts:84` → `Array.from(new Set(...))` | ausente (`:86`) |
| Guarda de autorização 401 | `index.ts:36-47` (`x-cron-secret` / service role) | **não testado** |
| Tratamento de erro (`fErr`, `aErr`, `dErr`) | `index.ts:60,82,113` | **não testado** |

O operador de dedupe é **semanticamente diferente** (`like` com wildcard vs igualdade exata).
Se alguém quebrar o `.like()` em produção, este teste continua verde.

Sintoma adicional de deriva: o nome do teste (`:120`) promete
`link=cron-failure://{runid}`, mas a asserção (`:147`) verifica
`/^\/configuracoes\?tab=audit&runid=42&job=/`. O comentário do próprio arquivo (`:10`) e o
cabeçalho da produção (`index.ts:3`) repetem o formato antigo `cron-failure://`. **Nome,
comentário e asserção discordam entre si.**

**Código de produção descoberto:** as 158 linhas de `supabase/functions/notify-cron-failures/index.ts`,
incluindo o portão de autorização.

### 2. `src/test/regressions/routes-splat-relative.test.tsx` — ESPELHO PARCIAL

Não tem imports de produção de páginas: constrói **rotas sintéticas**
(`routes-splat-relative.test.tsx:39-93`) e testa o comportamento do próprio React Router,
não a árvore de rotas da aplicação. A lista `SPLAT_MODULES` (`:84-93`) é uma **cópia manual**
dos módulos com splat; se `AppRouter` ganhar ou perder um splat, esta lista não acompanha.

Atenuante real: usa `renderWithTestRouter` → `TestMemoryRouter` (`src/test/utils/testRouter.tsx:30`),
que importa `ROUTER_FUTURE_FLAGS` de `@/lib/routerFutureFlags` — a **mesma** constante usada
em produção (`src/components/router/AppRouter.tsx:19`). Portanto a *configuração* de flags é
verificada de verdade; a *árvore de rotas* não. O arquivo é honesto sobre isso (`:33-35`).

### 3 e 4. NÃO são testes-espelho

- `src/test/regressions/architecture-guards.test.ts` — lê o código de produção via
  `readFileSync` (`:31`) e varre `src/` inteiro (`:36`). Guarda estática legítima:
  cores hard-coded (`:56`), `@radix-ui/react-select` banido (`:68`), INSERT direto em
  `notifications` (`:75`), CSV manual (`:91`). Protege de verdade.
- `src/test/regressions/no-raw-date-parsing.test.ts` — mesma técnica (`:57-69`, `:76`),
  proíbe `new Date()` / `Date.parse()` em colunas `date`. Protege de verdade.

### Efeito-espelho por mock: `hasRole: () => true`

Não é teste-espelho no sentido estrito, mas produz o mesmo resultado — verde sem proteger:

- `src/test/mocks/auth.tsx:28` → `hasRole: () => true`
- `src/test/mocks/auth.tsx:36-38` → `ProtectedRoute` vira `({children}) => <>{children}</>`
- `src/test/mocks/auth.tsx:26` → `roles: ["colaborador"]` — **inconsistente** com `hasRole`
  sempre-true: um componente que lê `roles` e outro que chama `hasRole` se comportam de
  formas contraditórias sob o mesmo mock.

**38 arquivos de teste importam esse mock.** Nenhum deles pode detectar regressão de
autorização. E o `useAuth` real nunca é testado nesse aspecto:
`src/hooks/__tests__/useAuth.test.tsx:24` tem um único caso, sobre estado de loading.

**Código de produção descoberto:** toda a lógica de papéis de `src/hooks/useAuth.tsx` e o
portão de `src/components/auth/ProtectedRoute.tsx`.

---

## Testes desligados (skip/only/comentados)

**Nenhuma ocorrência estática.** Varredura em todos os 114 arquivos por
`describe.skip`, `it.skip`, `test.skip`, `.todo`, `xit`, `xdescribe`, `.only`: **zero
resultados**. Este é um ponto genuinamente forte da suíte.

Porém há **skip condicional em tempo de execução**, que é pior que um `it.skip` explícito
porque não aparece na revisão de código:

`src/lib/__tests__/toLocalDateString-iso-utc.test.ts` — 7 usos de `it.skipIf`:

| Linha | Condição | Roda quando |
|---|---|---|
| `:132` | `!IS_NEGATIVE_TZ` | apenas em fuso negativo |
| `:142` | `!IS_NEGATIVE_TZ` | apenas em fuso negativo |
| `:158` | `!IS_NEGATIVE_TZ` | apenas em fuso negativo |
| `:167` | `!IS_NEGATIVE_TZ` | apenas em fuso negativo |
| `:182` | `!IS_UTC` | apenas em UTC |
| `:188` | `!IS_POSITIVE_TZ` | apenas em fuso positivo |
| `:196` | `!IS_POSITIVE_TZ` | apenas em fuso positivo |

Medição do ambiente: `node -e 'Intl.DateTimeFormat().resolvedOptions().timeZone'` → **`UTC`**
(`process.env.TZ` indefinido, offset 0). Resultado medido no run:

```
 ✓ src/lib/__tests__/toLocalDateString-iso-utc.test.ts (19 tests | 6 skipped) 37ms
```

**6 dos 19 casos não rodam** — e o arquivo aparece com `✓` verde. Runners de CI rodam em UTC
por padrão (`.github/workflows/*.yml` não define `TZ`), então **na prática só 1 dos 7 casos
condicionais roda em CI**, e os 4 casos de fuso negativo — exatamente o cenário brasileiro
UTC-3, que é o bug que motivou o arquivo — **nunca são executados em CI**.

**Código de produção descoberto:** o comportamento de `toLocalDateString` em fusos
negativos e positivos (`src/lib/dates.ts`).

### Contradição documental entre dois arquivos

- `src/test/regressions/dates-timezone-shift.test.ts:35-37` afirma: *"V8 honra após o próximo
  `new Date(...)`, então basta setar antes dos testes"*.
- `src/lib/__tests__/toLocalDateString-iso-utc.test.ts:18-20` afirma o oposto: *"`process.env.TZ`
  SÓ é lida pelo V8 na inicialização do processo. Mudar em runtime NÃO altera `Date`."*

Medi qual está certo (script no scratchpad, Node do próprio container):

```
offset inicial: 0
após process.env.TZ = "Asia/Tokyo":        -540   (esperado -540)
após process.env.TZ = "Pacific/Kiritimati": -840   (esperado -840)
→ mutação de TZ HONRADA
```

O comentário de `dates-timezone-shift.test.ts` está correto; o de
`toLocalDateString-iso-utc.test.ts:18-20` está **errado**, e é justamente essa premissa
errada que motivou os `skipIf`. Os 6 casos pulados **poderiam simplesmente rodar** com a
técnica de `withTimezone` já usada no arquivo vizinho.

---

## Asserções vacuamente verdadeiras / testes sem expect

- **Testes sem nenhum `expect`: zero.** Todos os 114 arquivos contêm `expect` (1.307
  ocorrências no total).
- **Padrões literais vacuosos** (`expect(true).toBe(true)`, `expect(undefined).toBe(undefined)`):
  **zero ocorrências**.

Há, porém, **uma asserção vacuosa por construção**, e é a mais importante da suíte:

### `src/test/rls/feature_flags.test.ts:18`

```ts
const { data } = await supabase.from("feature_flags").select("*");
expect(data?.length || 0).toBe(0);
```

O `error` é **descartado** (`:13` desestrutura só `data`). Tabela verdade:

| Situação real | `data` | Asserção |
|---|---|---|
| RLS bloqueia corretamente | `[]` | passa ✅ |
| Erro de permissão (403) | `null` | **passa** ❌ |
| Rede indisponível / DNS falha | `null` | **passa** ❌ |
| Chave inválida / expirada | `null` | **passa** ❌ |
| Tabela renomeada ou removida | `null` | **passa** ❌ |
| RLS quebrado, anônimo lê tudo | `[...]` | falha ✅ |

Cinco dos seis desfechos possíveis produzem verde, e quatro deles são falhas de
infraestrutura que não têm nada a ver com RLS. O comentário em `:17` reconhece a ambiguidade
(*"Supabase costuma retornar array vazio ou erro de permissão dependendo da config"*) e
**escolhe deliberadamente aceitar as duas**, que é exatamente o que anula o teste.

Evidência de execução: o teste levou **7.125ms** para 1 asserção — latência compatível com
ida à rede (ou timeout), não com uma verificação local.

### Asserções condicionadas ao ambiente

Os 6 `skipIf` da seção anterior. Além disso, há um **vazamento de estado global medido**.

Quatro arquivos mutam `process.env.TZ` e restauram para `ORIGINAL_TZ` em `afterAll`:
`dates-timezone-shift.test.ts:29,34,40`, `training-due-date-no-shift.test.tsx:42,76,79`,
`dates-db-bridge.test.ts:18,23,26`, `dates-roundtrip-day22.test.ts:30,38,41`.
Neste ambiente `process.env.TZ` é **indefinido**, e atribuir `undefined` a uma variável de
ambiente grava a **string literal `"undefined"`**. Medição direta:

```
ORIGINAL_TZ = undefined
process.env.TZ = "America/Sao_Paulo"  → offset 180        (ok)
process.env.TZ = ORIGINAL_TZ          → process.env.TZ === "undefined"   ← string literal
                                      → offset 0                          (degrada p/ UTC)
                                      → Intl.DateTimeFormat().resolvedOptions().timeZone === undefined
```

O offset volta a 0, então a aritmética de datas continua correta — mas o `Intl` fica em
estado inválido: `resolvedOptions().timeZone` passa a devolver `undefined` em vez de uma
zona IANA. Como `vitest.config.ts:19-21` usa `pool: "threads"` com até 8 workers
reaproveitados, qualquer teste que rode depois no mesmo worker e leia
`resolvedOptions().timeZone` (ou qualquer `Intl.DateTimeFormat` com `timeZone` implícito)
observa esse estado corrompido. Não atribuí nenhuma falha observada a isso, mas é uma
fonte concreta de flake dependente de ordem de execução — e `retry: 2` em CI
(`vitest.config.ts:26`) tende a **mascarar** exatamente esse tipo de problema.

---

## Arquivos de teste que o runner não executa

**Nenhum.** Verificação:

- `vitest.config.ts:11` → `include: ["src/**/*.{test,spec}.{ts,tsx}"]`.
- `find src -name "*.test.ts" -o -name "*.test.tsx" -o -name "*.spec.ts" -o -name "*.spec.tsx"` → 114 arquivos.
- **Os 114 casam com o padrão** — todos vivem sob `src/` com sufixo `.test.ts`/`.test.tsx`.
  Não há `.spec.*` no repo.
- Não há `exclude` de testes em `vitest.config.ts` (o `exclude` em `:32` é só de *coverage*).
- `.github/workflows/ci.yml:22` roda `bun run test` = `vitest run`, sem filtro de caminho.

Dois detalhes que valem registro, embora não sejam "sem runner":

1. **`src/lib/okr.test.ts` e `src/lib/resilience.test.ts` estão fora de `__tests__/`**, junto
   do código de produção. Rodam normalmente (o padrão é `src/**`), mas o `include` de
   coverage (`vitest.config.ts:31`) é `src/**/*` e o `exclude` (`:32`) lista
   `src/**/*.test.tsx` — **com `x` no final**. Arquivos `.test.ts` (sem `x`) **não são
   excluídos** e entram no denominador de cobertura, inflando o número reportado.
2. **`src/test/regressions/audit-log-reload-and-reset.test.tsx` está no `include` mas não
   completa** (ver seção de execução). Formalmente o runner o executa; na prática ele não
   produz veredito.

---

## Testes de RLS — o que realmente asseguram

`src/test/rls/` contém **um único arquivo**, `feature_flags.test.ts`, com **20 linhas e 1
teste**, cobrindo **1 tabela**. Resposta direta à pergunta: **não é mock, é pior** — é uma
chamada real contra o banco de **produção**, com uma asserção que não consegue distinguir
sucesso de falha.

### O que ele faz de fato

1. `feature_flags.test.ts:2` importa `@/integrations/supabase/client` — o cliente **real**.
   Este arquivo **não** importa `src/test/mocks/supabase`, e o mock só é aplicado por
   import explícito (`src/test/mocks/supabase.ts:60-62`, `vi.mock` no escopo do módulo).
   Não há mock global em `src/test/setup.ts` (78 linhas, só polyfills de jsdom).
2. `src/integrations/supabase/client.ts:5-6` lê `VITE_SUPABASE_URL` e
   `VITE_SUPABASE_PUBLISHABLE_KEY` do `.env`.
3. **`.env` está versionado no git** (`git ls-files --error-unmatch .env` → `.env`), com
   `VITE_SUPABASE_URL="https://smcbyapunlwwukpoixrj.supabase.co"` e a chave publicável.
4. Logo, em CI (`.github/workflows/ci.yml:22`), este teste **faz requisições de rede reais
   contra o projeto Supabase de produção** a cada push/PR em `main`/`master`.
5. `feature_flags.test.ts:11` chama `await supabase.auth.signOut()` — muta estado de sessão
   contra o cliente real.

### O que ele assegura

| Pergunta | Resposta medida |
|---|---|
| Anônimo consegue ler `feature_flags`? | Só se a rede estiver OK **e** a asserção falhar. Ver tabela-verdade acima |
| Papéis (`admin`/`gestor`/`colaborador`) leem o que devem? | **Não testado** |
| INSERT/UPDATE/DELETE respeitam RLS? | **Não testado** — só `select` |
| Alguma outra tabela? | **Não testado** — 1 de todas as tabelas do schema |
| Políticas por `auth.uid()` (dados do próprio usuário)? | **Não testado** |
| Funções `SECURITY DEFINER` / RPCs? | **Não testado** |

O commit mais recente que tocou `src/test/rls/` é `afa4d82 "Revogou EXECUTE anônimo (13/40 ok)"`
— a mensagem sugere um plano de 40 verificações de RLS, das quais 13 estariam OK. **A suíte
contém 1.**

### Veredito sobre RLS

RLS é a fronteira de segurança do sistema — em um produto de RH, é o que separa o holerite
de um colaborador do resto da empresa. **A suíte não protege essa fronteira.** O único
teste existente:

- passa quando a rede cai;
- passa quando a chave expira;
- passa quando a tabela some;
- cobre 1 tabela e 1 operação;
- vaza credenciais de produção para o repositório e para os logs de CI;
- e mesmo assim é o **único** artefato de RLS na suíte.

Some-se a isso que **RBAC no lado do cliente também não é testado** (`hasRole: () => true`
em 38 arquivos, `ProtectedRoute` mockado, `useAuth` com 1 teste que não toca em papéis):
**não existe, em toda a suíte, um único teste capaz de detectar um vazamento de autorização** —
nem no cliente, nem no banco.

---

## Veredito sobre a suíte

**A suíte protege bem o que é fácil de testar e não protege nada do que é caro de errar.**

O que ela genuinamente protege (e faz bem):

- **Aritmética de datas e fusos** — o melhor conjunto do repositório: 250 casos de round-trip
  em `dates-roundtrip-day22.test.ts`, mais duas guardas estáticas
  (`no-raw-date-parsing.test.ts`, `architecture-guards.test.ts`) que varrem o código de
  produção e falham apontando `arquivo:linha`. Isso é engenharia de teste de verdade.
- **Cálculo de ponto** — 9 arquivos sobre funções puras realmente importadas.
- **Estado de UI de notificações** — ~20 arquivos cobrindo URL, storage, precedência e
  casos corrompidos.
- **Higiene de rotas** — 75 testes garantindo que nenhuma página lança ou emite warning de Router.
- **Disciplina**: zero `.skip`, zero `.only`, zero import quebrado, zero arquivo fora do runner,
  zero teste sem `expect`. Isso é raro e merece registro.

O que ela não protege, apesar da aparência:

| Risco | Estado real |
|---|---|
| **Autorização (RBAC)** | `hasRole: () => true` em 38 arquivos; `ProtectedRoute` mockado; `useAuth` com 1 teste que não testa papéis. **Zero proteção.** |
| **RLS** | 1 teste, 1 tabela, asserção que passa quando a rede cai. **Zero proteção efetiva.** |
| **Edge Functions** | 12 funções, 0 importadas. A única "coberta" é por espelho já divergente. |
| **Sucessão, Reconhecimento, People Analytics, Calibração/9-box** | 0 arquivos de teste. |
| **50 de 76 hooks** | Sem nenhuma referência em testes. |

Três achados exigem ação, em ordem de gravidade:

1. **`hasRole: () => true` (`src/test/mocks/auth.tsx:28`)** — é a linha mais perigosa da
   suíte. Ela transforma 38 arquivos em testes que não conseguem falhar por permissão.
   Um mock de auth deve ser **parametrizável por papel**, e deve existir pelo menos um
   teste que verifique que um `colaborador` **não** enxerga a UI de admin.
2. **`src/test/rls/feature_flags.test.ts:18`** — asserção vacuosa + credencial de produção
   versionada + rede real em CI. Ou o teste passa a rodar contra um Supabase local/branch
   com asserção sobre `error` (`expect(error?.code).toBe("42501")`), ou deve ser removido:
   hoje ele produz **falsa confiança de segurança**, que é pior que ausência de teste.
3. **`src/test/regressions/cron-failure-notifications.test.ts:28-113`** — teste-espelho que
   **já divergiu** (`.eq` vs `.like`, `index.ts:110`). Extrair a lógica pura da Edge Function
   para um módulo compartilhado e importá-lo, ou assumir que a função não tem teste — a
   situação atual é a pior das três, porque parece coberta.

E dois problemas de confiabilidade da própria suíte:

4. **`audit-log-reload-and-reset.test.tsx` não termina** (>9min no run completo, >180s
   isolado). Um teste que não completa não é um teste.
5. **6 casos pulados silenciosamente por fuso** (`toLocalDateString-iso-utc.test.ts`),
   baseados em uma premissa que **medi como falsa** (`:18-20`). Justamente os casos de
   UTC-3 — o fuso dos usuários — nunca rodam em CI.

Diagnóstico em uma frase: **a suíte tem 1.085 testes e nenhum deles pode falhar por um bug
de permissão.**

---

## Cobertura declarada

- **114 de 114 arquivos analisados programaticamente** (script em
  `scratchpad/analyze.mjs`): resolução de todos os especificadores de `import`, `import()`
  e `vi.mock`; verificação de existência do alvo no disco; contagem de `expect`, de casos
  `it`/`test`, de `.skip`/`.only`/`.todo`/`xit`/`xdescribe` e de definições locais de função.
- **12 arquivos lidos integralmente**: `src/test/rls/feature_flags.test.ts`,
  `src/test/regressions/architecture-guards.test.ts`,
  `src/test/regressions/cron-failure-notifications.test.ts`,
  `src/test/regressions/no-raw-date-parsing.test.ts`,
  `src/test/regressions/routes-splat-relative.test.tsx`,
  `src/test/regressions/audit-log-reload-and-reset.test.tsx`,
  `src/test/a11y/pages.test.tsx`, `src/test/setup.ts`, `src/test/mocks/supabase.ts`,
  `src/test/mocks/auth.tsx`, `src/test/utils/testRouter.tsx`,
  `src/test/utils/renderWithProviders.tsx` (+ `renderWithTestRouter.tsx`,
  `routerFutureFlags.ts`).
- **6 arquivos lidos parcialmente**: `dates-timezone-shift.test.ts` (1-60),
  `toLocalDateString-iso-utc.test.ts` (1-45 + linhas de `skipIf`),
  `routes-smoke.test.tsx` (1-50), `useAuth.test.tsx` (estrutura),
  `src/lib/__tests__/dates-db-bridge.test.ts` (trechos de TZ),
  `src/test/regressions/training-due-date-no-shift.test.tsx` (trechos de TZ).
- **Fora de testes, lidos para comparação** (não auditados):
  `supabase/functions/notify-cron-failures/index.ts`,
  `src/integrations/supabase/client.ts`, `.github/workflows/*.yml`, `vitest.config.ts`,
  `package.json`.
- **Execução**: `npx vitest run` — **113 de 114 arquivos reportaram**; 1 nunca terminou;
  medição contaminada por 2-3 execuções concorrentes do vitest no mesmo container.
- **Medições auxiliares**: fuso do runtime via `Intl.DateTimeFormat().resolvedOptions()`;
  honra de `process.env.TZ` via script Node; rastreamento de `.env` via `git ls-files`;
  processos concorrentes via `ps -eo pid,etime,args`.
