# 10 — Verificação adversarial dos achados de código morto

Método: para cada alvo eu **assumi que a auditoria estava errada** e tentei achar
um consumidor por todos os caminhos que um regex frouxo perde — `useX<T>(`,
`<Nome`, `{Nome}`, re-export por barrel, `lazy(() => import(...))`, string em
rota, nome dentro de `.sql`/`.yml`/`.json`, chamada aninhada em outra função SQL,
`CREATE POLICY`, `CREATE TRIGGER`, `cron.schedule`, `net.http_post` e
`functions.invoke`. Só declarei **CONFIRMADO** depois de esgotar todos.

Escopo de busca padrão (sem filtro de extensão):
`src/ supabase/ scripts/ .github/` e, nos itens de edge function, o repositório
inteiro exceto `node_modules/`, `dist/` e `.git/`.

---

## Placar (1 refutado / 10 confirmados / 2 inconclusivos de 13)

| # | Alvo | Veredito |
|---|---|---|
| 1 | `src/hooks/useFeatureFlag.ts` | ✅ CONFIRMADO → 🟢 RESOLVIDO |
| 2 | `src/schemas/index.ts` | ✅ CONFIRMADO |
| 3 | `src/components/NavLink.tsx` | ✅ CONFIRMADO |
| 4 | `src/components/charts/OKRProgressChart.tsx` | ✅ CONFIRMADO (com ressalva de barrel) |
| 5 | 14 componentes de `src/components/ui/` | ✅ CONFIRMADO (método da auditoria era fraco; conclusão sobrevive) |
| 6 | `gdpr-delete-user` | ✅ CONFIRMADO |
| 7 | `gdpr-export-user-data` | ✅ CONFIRMADO |
| 8 | `notify-compensation-alerts` | ✅ CONFIRMADO |
| 9 | `notify-cron-failures` | ⚠️ INCONCLUSIVO |
| 10 | `ponto-reminders` | ⚠️ INCONCLUSIVO |
| 11 | `send-email` | ✅ CONFIRMADO |
| 12 | `enqueue_webhook` / `webhook_deliveries` | ✅ CONFIRMADO (com correção factual) |
| 13 | "38 funções SQL nunca chamadas — 17 triggers, ~21 inalcançáveis" | ❌ **REFUTADO** |

O achado valioso é o **item 13**: **15 das 21 funções não-trigger têm consumidor
real** (policies RLS, crons, chamadas aninhadas, edge functions). Apagar as 21
como "código morto" derrubaria o RLS do sistema inteiro.

---

## Item a item

### 1. `src/hooks/useFeatureFlag.ts` — ✅ CONFIRMADO — 🟢 RESOLVIDO

> **Atualização (03/01/2027): o fio foi ligado.** O hook agora tem consumidor
> real e uma tela de gestão:
>
> - `src/pages/Dashboard.tsx:118` e `:125` — `useFeatureFlag("new-dashboard-v2")`
>   alterna a posição do `HeadcountWidget` (antes/depois do bloco de sentimento).
> - `src/pages/AdminFeatureFlags.tsx` — tela em `/admin/feature-flags`
>   (`src/App.tsx`, rota protegida por `Protected role="admin"`) para ligar,
>   desligar e ajustar o rollout de cada flag.
> - `src/components/configuracoes/OrganizationTab.tsx` — card "Funcionalidades"
>   com entrada para a tela (só admin vê).
> - Regressão: `src/test/regressions/dashboard-feature-flag-v2.test.tsx`
>   prova a troca de posição com a flag em `false` e em `true`.
>
> Texto original abaixo, preservado como registro histórico.


**Comandos rodados:**

```
grep -rn "useFeatureFlag" src supabase scripts .github
→ src/hooks/useFeatureFlag.ts:5:export function useFeatureFlag(key: string): boolean {
  (1 linha: a própria definição)

grep -rn "FeatureFlag\|feature_flag\|featureFlag" src supabase scripts .github
→ nenhum consumidor do hook. Só: a definição; a tabela `feature_flags` em
  src/test/rls/feature_flags.test.ts:8,14 (teste de RLS que consulta a TABELA
  direto, não o hook); src/integrations/supabase/types.ts:2406 (tipo gerado);
  supabase/migrations/20260513165043_…sql:1-35 (DDL da tabela)

grep -rn "import(.*useFeatureFlag\|lazy(.*FeatureFlag" src
→ 0 resultados
```

Testei também a forma genérica (`useFeatureFlag<T>(`) implicitamente: o padrão
`useFeatureFlag` sem parêntese cobre qualquer chamada, com ou sem type param.

**Conclusão:** o hook não é chamado por nada. A tabela `feature_flags` existe e
tem RLS testada, mas o único leitor declarado (`useFeatureFlag`) nunca é montado.
É um interruptor instalado sem fio. **Achado dead-code procede.**

---

### 2. `src/schemas/index.ts` — ✅ CONFIRMADO

O erro clássico aqui seria buscar só pelo caminho do arquivo. Busquei **os 10
símbolos exportados**, um a um.

**Comandos rodados:**

```
grep -rn "@/schemas\|from \"../schemas\|from './schemas'\|from \"./schemas\|schemas/index" \
  src supabase scripts .github
→ 0 resultados

for s in idSchema dateSchema feedbackSchema surveySchema objectiveSchema \
         oneOnOneSchema FeedbackInput SurveyInput ObjectiveInput OneOnOneInput; do
  grep -rn "\b$s\b" src supabase scripts .github | grep -v "^src/schemas/index.ts"
done
→ 0 resultados para os 10 símbolos

grep -n "paths" -A5 tsconfig.json
→ "@/*": ["./src/*"]  (confirma que "@/schemas" seria o alias válido; não existe)
```

**Conclusão:** nenhum dos 10 símbolos (`idSchema`, `dateSchema`, os 4 schemas
Zod e os 4 tipos `z.infer`) é referenciado fora do próprio arquivo. Não há
barrel intermediário nem import por alias. **Achado procede.**

---

### 3. `src/components/NavLink.tsx` — ✅ CONFIRMADO

Este era o candidato mais provável a falso-positivo, porque `NavLink` **aparece
6 vezes como JSX vivo** no app — um grep por símbolo casaria e daria "vivo".
A pergunta certa é *de onde* esse `NavLink` vem.

**Comandos rodados:**

```
grep -rn "NavLink" src supabase scripts .github
→ src/components/layout/AppSidebar.tsx:25   import { NavLink, useLocation } from "react-router-dom";
  src/components/layout/AppSidebar.tsx:250,285,306,320   <NavLink> … </NavLink>
  src/components/layout/MobileNav.tsx:1     import { NavLink, useLocation, useNavigate } from "react-router-dom";
  src/components/layout/MobileNav.tsx:73,99 <NavLink> … </NavLink>
  src/components/NavLink.tsx:1,5,11,14,26,28  (o próprio arquivo)

grep -rn "import(" src --include=*.ts --include=*.tsx
→ nenhum import dinâmico/lazy aponta para components/NavLink
  (os lazy() de App.tsx:20-26+ são todos de ./pages/*)
```

**Conclusão:** os 6 usos de `<NavLink>` importam de **`react-router-dom`**
(`AppSidebar.tsx:25`, `MobileNav.tsx:1`), não do wrapper local. Não existe
`src/components/index.ts` que pudesse re-exportá-lo. O wrapper de
compatibilidade com API `activeClassName`/`pendingClassName` nunca foi adotado.
**Achado procede.**

---

### 4. `src/components/charts/OKRProgressChart.tsx` — ✅ CONFIRMADO (com ressalva)

**Comandos rodados:**

```
grep -rn "OKRProgress\|okr-progress\|OKRProgressChart" src supabase scripts .github
→ src/components/charts/index.ts:6      export { OKRProgressChart } from "./OKRProgressChart";
  src/components/charts/OKRProgressChart.tsx:20  export function OKRProgressChart() {
  supabase/migrations/20260717130944_…sql:36     'okr-progresso',

grep -rn "components/charts\"\|components/charts'" src
→ src/pages/Clima.tsx:8                  { ENPSTrendChart, EngagementPieChart }
  src/pages/OneOnOne.tsx:15              { OneOnOneFrequencyChart }
  src/pages/Feedback.tsx:14              { FeedbackCharts }
  src/pages/dashboard/ChartsRowPrimary.tsx:5    { FeedbackTrendChart, TeamProgressChart }
  src/pages/dashboard/ChartsRowSecondary.tsx:8  { OneOnOneFrequencyChart, PerformanceRadarChart }
```

Investiguei o único hit "estranho", `'okr-progresso'` na migration: verificado em
`supabase/migrations/20260717130944_…sql:20-58` — é o `code` de um registro em
`report_definitions` apontando para a **view SQL** `v_okr_progresso`. Nada a ver
com o componente React. **Não é consumidor.**

**Conclusão:** 5 páginas importam do barrel `@/components/charts`, e **nenhuma
delas pede `OKRProgressChart`**. O componente é alcançável só pelo re-export de
`charts/index.ts:6`, que nenhum consumidor exercita. **Ressalva operacional:** o
arquivo **não** está isolado — remover exige editar também `charts/index.ts:6`,
senão o barrel quebra o build. **Achado procede.**

---

### 5. Os 14 componentes de `src/components/ui/` — ✅ CONFIRMADO

**O método da auditoria era fraco e admitia falso-positivo**: o "Padrão 2" dela
testou **um único símbolo por arquivo** (`Accordion`, `Carousel`, `Sidebar`…),
quando esses arquivos exportam de 1 a 24 símbolos cada. Bastava
`SidebarProvider` estar morto e `useSidebar` vivo para o veredito virar. Além
disso ela **excluiu `src/components/ui/` do grep**, o que cega para uso
*entre* componentes da própria pasta (ex.: `toaster.tsx` importando
`use-toast.ts`).

Refiz do zero, extraindo **todos** os símbolos exportados de cada arquivo e
buscando cada um no repositório inteiro, sem excluir a pasta `ui/`.

**Comandos rodados:**

```
# (a) import por caminho, qualquer forma, sem excluir a própria pasta ui/
for f in accordion aspect-ratio breadcrumb carousel chart context-menu drawer \
         hover-card input-otp menubar navigation-menu resizable sidebar use-toast motion-card; do
  grep -rn "ui/$f" src supabase scripts .github | grep -v "^src/components/ui/$f\."
done
→ 0 resultados para os 15 arquivos

# (b) imports relativos DENTRO da pasta ui/ (uso entre irmãos)
grep -rn "from \"\./\|from '\./" src/components/ui/
→ 0 resultados (nenhum componente ui/ importa outro por caminho relativo)

# (c) TODOS os símbolos exportados de cada arquivo, buscados no repo inteiro
#     (extraídos de "export const/function/type/interface" + blocos "export { … }")
for f in …; do
  syms=$(extrai exports de $file)
  for s in $syms; do grep -rn "\b$s\b" src supabase scripts .github | grep -v "^$file:"; done
done
```

Símbolos efetivamente testados (110 no total, não 15):

| Arquivo | Símbolos testados |
|---|---|
| `accordion.tsx` | `Accordion`, `AccordionContent`, `AccordionItem`, `AccordionTrigger` |
| `aspect-ratio.tsx` | `AspectRatio` |
| `breadcrumb.tsx` | `Breadcrumb`, `BreadcrumbEllipsis`, `BreadcrumbItem`, `BreadcrumbLink`, `BreadcrumbList`, `BreadcrumbPage`, `BreadcrumbSeparator` |
| `carousel.tsx` | `Carousel`, `CarouselApi`, `CarouselContent`, `CarouselItem`, `CarouselNext`, `CarouselPrevious` |
| `chart.tsx` | `ChartConfig`, `ChartContainer`, `ChartLegend`, `ChartLegendContent`, `ChartStyle`, `ChartTooltip`, `ChartTooltipContent` |
| `context-menu.tsx` | 15 símbolos (`ContextMenu` … `ContextMenuTrigger`) |
| `drawer.tsx` | 10 símbolos (`Drawer` … `DrawerTrigger`) |
| `hover-card.tsx` | `HoverCard`, `HoverCardContent`, `HoverCardTrigger` |
| `input-otp.tsx` | `InputOTP`, `InputOTPGroup`, `InputOTPSeparator`, `InputOTPSlot` |
| `menubar.tsx` | 16 símbolos (`Menubar` … `MenubarTrigger`) |
| `navigation-menu.tsx` | 9 símbolos, incl. `navigationMenuTriggerStyle` |
| `resizable.tsx` | `ResizableHandle`, `ResizablePanel`, `ResizablePanelGroup` |
| `sidebar.tsx` | **24 símbolos**, incl. `useSidebar`, `SidebarTrigger`, `SidebarMenuButton` |
| `use-toast.ts` | `toast`, `useToast` |
| `motion-card.tsx` | `MotionCard` |

**Os 3 únicos "hits" e por que nenhum é consumidor:**

1. `Sidebar` → `src/components/layout/AppLayout.tsx:77` e `src/index.css:64` —
   ambos são **comentários** (`/* Sidebar — hidden off-canvas… */`,
   `/* Sidebar — light theme… */`). Falso positivo de substring.
   Confirmado que `AppSidebar.tsx` importa apenas `Button`, `Avatar` e `Tooltip`
   de `@/components/ui/` (linhas 27-35) — nunca `ui/sidebar`.
2. `toast` / `useToast` → todos os consumidores reais importam de
   **`@/hooks/use-toast`** (`src/components/ui/toaster.tsx:2`,
   `src/components/audit/JobDetailsSheet.tsx:16`) ou de **`sonner`**
   (`src/components/clima/CommentsTab.tsx:6`). Nenhum importa
   `@/components/ui/use-toast`. A ponte de 3 linhas continua sem tráfego.
3. `accordion` → `tailwind.config.ts:106-137` define os keyframes
   `accordion-down`/`accordion-up`. É **config de animação**, não import de
   componente.

Checagens extras contra registro dinâmico:

```
grep -rn "createElement\|componentMap\|COMPONENTS\[" src --include=*.ts --include=*.tsx
→ só document.createElement("a"/"input"/"textarea") em utilitários de download e
  testes, e React.createElement(QueryClientProvider, …) em wrappers de teste.
  Nenhum registro string→componente.
```

**Conclusão:** com um método estritamente mais forte que o da auditoria (110
símbolos vs. 15, e sem cegar a pasta `ui/`), os 14 arquivos continuam sem
consumidor. **Achado procede — mas a auditoria chegou nele por sorte, não por
rigor.** Ver seção final.

---

### 6. `gdpr-delete-user` — ✅ CONFIRMADO

**Comandos rodados:**

```
grep -rn -- "gdpr-delete-user" . --exclude-dir=node_modules --exclude-dir=dist \
  --exclude-dir=.git --exclude-dir=docs | grep -v "^./supabase/functions/gdpr-delete-user/"
→ só ESTADO_ATUAL.md:272,340 (a própria auditoria)

grep -rn "gdpr_delete_user" src supabase scripts .github     → 0
grep -rni "gdpr\|lgpd" src                                    → só um comentário em
   src/test/regressions/clima-comments-no-pii.test.tsx:5
grep -rn "functions.invoke" src supabase scripts .github
→ src/components/ponto/AiInsightsCard.tsx:108   "ponto-insights"
  src/hooks/useSentimentAnalysis.ts:66           "analyze-sentiment"
  src/pages/treinamentos-visao-geral/useFireAlerts.ts:19  "notify-training-deadlines"
grep -rn "functions/v1" supabase/migrations/
→ só notify-training-deadlines e notify-one-on-one-reminders
grep -rn "cron.schedule" supabase/  → 5 ocorrências, nenhuma cita esta função
```

**Conclusão:** nenhum `functions.invoke`, nenhum `net.http_post`, nenhum
`cron.schedule`, nenhuma referência em `.sql`/`.yml`/`.json`/`package.json`/
`scripts/`. **Achado procede.**

---

### 7. `gdpr-export-user-data` — ✅ CONFIRMADO

**Comandos rodados:** idênticos ao item 6, com a string `gdpr-export-user-data`
e a variante `gdpr_export_user_data`.

```
grep -rn -- "gdpr-export-user-data" . --exclude-dir={node_modules,dist,.git,docs}
  | grep -v "^./supabase/functions/gdpr-export-user-data/"
→ só ESTADO_ATUAL.md:272,340
```

**Conclusão:** as três formas de invocação (`functions.invoke` no front,
`net.http_post` no SQL, `cron.schedule`) foram varridas e nenhuma a cita.
**Achado procede.** Nota: junto com o item 6, isso significa que o direito de
portabilidade e o de exclusão (LGPD) existem em código e não existem em produto.

---

### 8. `notify-compensation-alerts` — ✅ CONFIRMADO

Aqui a armadilha é confundir **consumidor da saída** com **chamador**.

**Comandos rodados:**

```
grep -rn -- "notify-compensation-alerts" . --exclude-dir={node_modules,dist,.git,docs}
  | grep -v "^./supabase/functions/notify-compensation-alerts/"
→ só ESTADO_ATUAL.md:109

grep -rn "cron.schedule" supabase/ ; grep -rn "net.http_post" supabase/
→ crons existentes: cleanup-notification-rate-limits, cleanup-rate-limits-every-15min,
  check-cleanup-staleness-hourly, notify-training-deadlines-daily,
  notify-one-on-one-reminders-hourly. Nenhum é esta função.

grep -rn -A25 "FUNCTION public.resend_compensation_alert" supabase/migrations/ | grep -iE "http|net\."
→ 0 — o RPC de reenvio NÃO dispara a edge function
```

**Conclusão:** a UI lê `compensation_alert_log` (a *saída* da função, em
`src/components/ponto/CompensationAlertsHistoryCard.tsx`) e existe um RPC
`resend_compensation_alert` — mas **nenhum dos dois invoca a função**, e o RPC
não faz `net.http_post`. A função foi escrita para cron (`x-cron-secret`) e o
cron nunca foi criado. **Achado procede.**

---

### 9. `notify-cron-failures` — ⚠️ INCONCLUSIVO

Este é o caso em que **me recuso a confirmar**, apesar de o grep dar zero.

**Comandos rodados:**

```
grep -rn -- "notify-cron-failures" . --exclude-dir={node_modules,dist,.git,docs}
  | grep -v "^./supabase/functions/notify-cron-failures/"
→ ./src/test/regressions/cron-failure-notifications.test.ts:6
  ./src/test/regressions/job-history-view.test.tsx:15,25,35,47
  ./ESTADO_ATUAL.md:110

grep -rn "cron.schedule" supabase/            → nenhum agenda esta função
grep -rn "functions/v1" supabase/migrations/  → nenhum aponta para ela
grep -rn "\.rpc(" supabase/functions/*/index.ts
→ supabase/functions/notify-cron-failures/index.ts:55  admin.rpc("get_cron_failures_recent", …)
  supabase/functions/notify-cron-failures/index.ts:131 admin.rpc("notify_user", …)
```

**Por que não confirmo.** A fixture de teste em
`src/test/regressions/job-history-view.test.tsx:44-54` descreve um job de
produção com todos os campos preenchidos:

```
jobid: 42,
jobname: "notify-cron-failures-every-5min",
schedule: "*/5 * * * *",
active: true,
command: "select net.http_post(...)",
last_status: "succeeded",
```

Isso não é um nome inventado: é um job **ativo, de 5 em 5 minutos, cujo comando
é `net.http_post`** — exatamente a forma de invocar uma edge function. Somado a
`src/test/regressions/cron-failure-notifications.test.ts:6-12`, que declara
existir para travar o comportamento *desta* edge function, a leitura mais
plausível é **drift**: o cron existe no banco de produção e nunca foi versionado
em `supabase/migrations/`.

**Conclusão:** o repositório **não consegue decidir**. Se o cron existir em
produção, a função está viva e apagá-la derruba o alerta de falha de jobs. O que
falta para decidir: rodar `SELECT jobname, schedule, active, command FROM
cron.job;` no banco de produção. Até lá, **não apagar**.

---

### 10. `ponto-reminders` — ⚠️ INCONCLUSIVO

Mesma classe de problema do item 9, com uma evidência diferente.

**Comandos rodados:**

```
grep -rn -- "ponto-reminders" . --exclude-dir={node_modules,dist,.git,docs}
  | grep -v "^./supabase/functions/ponto-reminders/"
→ só ESTADO_ATUAL.md:112,338

grep -rn "cron.schedule" supabase/            → nenhum agenda esta função
grep -rn "functions/v1" supabase/migrations/  → nenhum aponta para ela
grep -rn "functions.invoke" src               → 3 hits, nenhum é esta função
grep -rn "\.rpc(" supabase/functions/ponto-reminders/index.ts
→ :163  supabase.rpc("notify_user", …)
```

**Por que não confirmo.** O cabeçalho do próprio arquivo
(`supabase/functions/ponto-reminders/index.ts:2`) declara *"Executado
periodicamente via pg_cron (a cada 5 min)"*. Como no item 9, isso é uma
afirmação de que o agendamento existe — e o agendamento não está nas migrations.
A função é operacionalmente completa (respeita feriados, ausências e faz dedupe
diário), o que é incompatível com código nunca acionado.

**Conclusão:** provável drift de cron não versionado, não código morto. Mesma
verificação pendente do item 9 (`SELECT … FROM cron.job`). **Não apagar.**

> Observação de risco que sobrevive independentemente do veredito: se o cron
> existir, `ponto-reminders` roda com `SUPABASE_SERVICE_ROLE_KEY` (`:52-55`) e
> **sem nenhuma checagem de `x-cron-secret`, bearer ou papel** — o achado de
> segurança da auditoria continua válido e é mais grave se a função estiver viva.

---

### 11. `send-email` — ✅ CONFIRMADO

Testei explicitamente a hipótese mais forte: **outra edge function chamando esta**
(padrão comum — o notificador manda e-mail pelo `send-email`).

**Comandos rodados:**

```
grep -rn -- "send-email" . --exclude-dir={node_modules,dist,.git,docs}
  | grep -v "^./supabase/functions/send-email/"
→ só ESTADO_ATUAL.md:113,268,338 (a própria auditoria)

grep -rn "send-email\|sendEmail\|send_email" supabase/ src/ scripts/ .github/
→ só as 4 linhas internas de supabase/functions/send-email/index.ts (logs)

# chamadas HTTP saindo de QUALQUER edge function:
grep -rn "functions/v1\|functions.invoke\|fetch(" supabase/functions/
→ supabase/functions/send-email/index.ts:64          fetch("https://api.resend.com/emails")
  supabase/functions/analyze-sentiment/index.ts:64   fetch("https://ai.gateway.lovable.dev/…")
  supabase/functions/ponto-insights/index.ts:70      fetch("https://ai.gateway.lovable.dev/…")
  supabase/functions/notify-sensitive-action-bursts/index.ts:61  fetch(probe)
  demais hits: URLs /functions/v1/… apenas dentro de *.test.ts (auto-teste)
→ NENHUMA edge function chama /functions/v1/send-email

grep -rn "cron.schedule" supabase/  → nenhum
```

**Conclusão:** nem front, nem SQL, nem cron, nem outra edge function. A função é
alcançável **só pelo gateway HTTP público**, e como opera com
`SUPABASE_SERVICE_ROLE_KEY` sem autorização própria (`:28-30`), "morta" aqui
significa "porta aberta sem uso legítimo". **Achado procede, e a remoção reduz
superfície de ataque.**

---

### 12. `enqueue_webhook` não é chamada por nada / nada drena `webhook_deliveries` — ✅ CONFIRMADO (com correção factual)

**Comandos rodados:**

```
grep -rn "enqueue_webhook" src supabase scripts .github docs
→ src/integrations/supabase/types.ts:6974                       (tipo gerado)
  supabase/migrations/20260717115813_…sql:123                   (CREATE FUNCTION)
  supabase/migrations/20260717115813_…sql:135                   (GRANT … TO service_role)
  supabase/migrations/20260723153615_…sql:9,28                  (REVOKE / GRANT)
  supabase/migrations/20260723153819_…sql:6                     (REVOKE)
  docs/…                                                        (a própria auditoria)
→ nenhum CREATE TRIGGER, nenhum CREATE POLICY, nenhuma chamada aninhada

# testes específicos exigidos:
grep -rn "EXECUTE FUNCTION [a-z_.]*enqueue_webhook" supabase/migrations/   → 0
grep -rn "enqueue_webhook" supabase/migrations/ | grep -iE "POLICY|USING|WITH CHECK" → 0
grep -rn "enqueue_webhook" supabase/migrations/ | grep -i "cron.schedule"  → 0
grep -rln "enqueue_webhook" supabase/functions/                            → 0
grep -rn "\.rpc(" supabase/functions/*/index.ts
→ só notify_user, get_cron_failures_recent, verify_api_token,
  get_recent_sensitive_action_bursts, notify_sensitive_action_burst
```

A própria migration admite: `supabase/migrations/20260717115813_…sql:122` diz
*"-- Função para enfileirar webhook (utilizada por triggers futuras)"*. As
triggers futuras nunca chegaram.

**Sobre `webhook_deliveries`:**

```
grep -rn "webhook_deliveries" src supabase scripts .github
→ src/pages/AdminIntegracoes.tsx:176,179   (LEITURA)
  src/integrations/supabase/types.ts:6056,6101
  supabase/migrations/20260717115813_…sql:78,92-99  (DDL, índices, RLS, trigger de updated_at)
  supabase/migrations/20260717115813_…sql:129       (o INSERT dentro do próprio enqueue_webhook)
```

**Correção factual à auditoria:** a frase "nada drena `webhook_deliveries`" está
certa, mas seria enganosa se lida como "nada toca a tabela". A tela
`src/pages/AdminIntegracoes.tsx:174-186` **lê** os 30 últimos registros
(`.select("id,event_type,status,attempt_count,last_response_code,delivered_at,…")`)
e os exibe. Verifiquei as mutações da página (`:187-215`): `createMut` e
`toggleMut` escrevem apenas em `webhook_subscriptions` — **nenhuma atualiza
`status`/`attempt_count` de `webhook_deliveries`**.

**Conclusão:** as duas metades da afirmação procedem. O fio de webhooks é um
circuito aberto nas **duas** pontas: nada produz (`enqueue_webhook` sem
chamador) e nada consome/entrega (sem worker de drenagem). O que existe é uma UI
que cria assinaturas e exibe uma fila que jamais recebe nem escoa nada.

---

### 13. "38 funções declaradas nas migrations nunca são chamadas pelo frontend, das quais 17 são triggers" — ❌ **REFUTADO**

Primeiro **reproduzi** o número, para atacar o achado real e não um espantalho.

```
# universo de funções declaradas
grep -rhoE "CREATE (OR REPLACE )?FUNCTION (public\.)?[a-z0-9_]+" supabase/migrations/ \
  | sed -E 's/.*FUNCTION (public\.)?//' | sort -u    → 87 nomes

# chamadas do frontend — DOIS padrões (o segundo é a armadilha)
grep -rhoE "\.rpc\(\s*[\"'][a-z0-9_]+" src   | sed -E "s/.*[\"']//" | sort -u   → 37
grep -rhoE "typedRpc\(\s*[\"'][a-z0-9_]+" src | sed -E "s/.*[\"']//" | sort -u   → 13
união → 49

comm -23 <universo> <união>   → 38   ✓ reproduz exatamente o número da auditoria
```

**Nota metodológica:** se eu tivesse usado só `.rpc("`, teria obtido **50**, não
38 — porque 13 RPCs são chamadas exclusivamente pelo wrapper
`typedRpc()` (`src/lib/typedRpc.ts:26`), ex.:
`src/hooks/useNineBox.ts:84 typedRpc("get_nine_box_matrix", …)`,
`src/hooks/useSlowQueries.ts:37 typedRpc("get_slow_queries", …)`,
`src/hooks/useCleanupDiagnostics.ts:105,121,142`. A auditoria **acertou** essa
parte. O erro dela é outro.

**A afirmação literal é verdadeira** (essas 38 realmente não são chamadas pelo
frontend) — mas ela está listada como achado de código morto, e é aí que
desmorona. Testei as 38 contra trigger, policy, cron, chamada aninhada e edge
function:

```
while read fn; do
  grep -rn "EXECUTE FUNCTION [a-z_.]*$fn\b\|EXECUTE PROCEDURE [a-z_.]*$fn\b" supabase/migrations/ | wc -l
  grep -rn "$fn" supabase/migrations/ | grep -iE "POLICY|USING|WITH CHECK" | wc -l
  grep -rn "$fn" supabase/migrations/ | grep -v "CREATE …FUNCTION|GRANT|REVOKE|COMMENT|DROP|ALTER"  # aninhadas + crons
  grep -rln "$fn" supabase/functions/ | wc -l
done < <as 38>
```

**Resultado: 32 das 38 têm consumidor real. Só 6 são inalcançáveis.**

Das **21 não-trigger** (38 − 17), **15 estão vivas**:

| Função | Consumidor encontrado | Comando que achou |
|---|---|---|
| `has_role` | **170 linhas de `CREATE POLICY`/`USING`** | grep `has_role` + filtro `POLICY\|USING\|WITH CHECK` |
| `is_manager_of` | **17 linhas de policy RLS** | idem |
| `is_profile_related` | 2 linhas de policy RLS | idem |
| `is_calibration_participant` | policies em `20260726161017_…sql:111,137,157,165,169` | idem |
| `is_calibration_session_closed` | policy em `20260726161017_…sql:158` | idem |
| `get_my_manager_id` | policy em `20260419130634_…sql:73` (`AND manager_id IS NOT DISTINCT FROM public.get_my_manager_id()`) | idem |
| `log_security_event` | **≥8 `PERFORM public.log_security_event(`** em `20260422115051_…sql:254`, `20260712212703_…sql:55`, `20260712212310_…sql:42,54,70`, `20260420122327_…sql:70,80,104` | grep de chamada aninhada |
| `_cleanup_index_created_at` | `20260421193540_…sql:92,237` (`COALESCE(_index_created_at, public._cleanup_index_created_at())`) | idem |
| `_cleanup_job_id` | `20260421193540_…sql:93,238`; `20260421194143_…sql:26` | idem |
| `cleanup_notification_rate_limits` | **2 crons** — `20260420171042_…sql:16` e `20260712212750_…sql:5` — + chamada aninhada em `20260421192901_…sql:299` | grep de `cron.schedule` (corpo em linha separada) |
| `check_cleanup_staleness` | **cron** `check-cleanup-staleness-hourly` — `20260712212703_…sql:84` | idem |
| `get_cron_failures_recent` | **edge function** `supabase/functions/notify-cron-failures/index.ts:55` | grep em `supabase/functions/` |
| `get_recent_sensitive_action_bursts` | **edge function** `supabase/functions/notify-sensitive-action-bursts/index.ts:105-106` | idem |
| `notify_sensitive_action_burst` | **edge function** `supabase/functions/notify-sensitive-action-bursts/index.ts:124-125` | idem |
| `verify_api_token` | **edge function** `supabase/functions/public-api/index.ts:29` | idem |

> Detalhe que quase me escapou e reforça o ponto: `get_recent_sensitive_action_bursts`
> e `notify_sensitive_action_burst` **não casam** com `rpc\(\s*"` — o nome está
> na **linha seguinte** ao `admin.rpc(`. Só apareceram com grep de nome puro.

E as **17 triggers** também **não** são inalcançáveis — todas têm `CREATE TRIGGER`:

| Função de trigger | `CREATE TRIGGER` que a usa |
|---|---|
| `set_updated_at` | **51** |
| `update_updated_at_column` | **18** |
| `increment_version` | **8** |
| `_touch_alert_settings` | 3 |
| `audit_feedback_delete`, `audit_profile_update_by_other`, `audit_user_roles`, `check_absence_overlap`, `handle_new_user`, `recalc_kr_progress`, `recalc_learning_paths_for_user`, `recalc_objective_progress`, `recalc_pdi_progress`, `recalc_training_rating`, `seed_first_user_data`, `sync_asset_status`, `validate_user_view_preferences` | 1 cada |

**As 6 genuinamente sem consumidor** (esgotados todos os padrões: trigger,
policy, cron, aninhada, edge function, frontend):

| Função | Observação |
|---|---|
| `enqueue_webhook` | ver item 12 |
| `analyze_hot_tables` | ⚠️ só aparece em `src/test/regressions/analyze-hot-tables-card.test.tsx:24` como `command: "SELECT public.analyze_hot_tables();"` — **mesma assinatura de cron não versionado dos itens 9/10**. Tratar como inconclusiva, não como morta |
| `generate_due_pulse_occurrences` | `GRANT … TO authenticated, service_role` (`20260727130747_…sql:186`) e nenhum chamador |
| `get_current_shift` | idem; `EXECUTE` concedido e revogado 3 vezes em migrations diferentes |
| `get_user_email` | `EXECUTE` revogado de `authenticated` (`20260514211556_…sql:12`) — morta *e* inacessível |
| `start_employee_onboarding` | `GRANT … TO authenticated` (`20260717115426_…sql:120`) e nenhum chamador |

**Conclusão: REFUTADO.** Das ~21 funções não-trigger, **15 (71%) têm consumidor
verificado** — e entre elas está `has_role`, referenciada em **170 linhas de
policy RLS**. Somando as 17 triggers (todas com `CREATE TRIGGER`), **32 das 38
estão vivas**. Apenas 5 são inalcançáveis com certeza e 1
(`analyze_hot_tables`) é inconclusiva. Se alguém lesse "38 funções nunca
chamadas" como lista de remoção, o resultado seria a **queda do RLS de
praticamente todas as tabelas do sistema**.

---

## Achados de falso-positivo (o que a auditoria errou)

### 1. 🔴 GRAVE — enquadrar as 38 funções SQL como achado de código morto

"Nunca chamadas **pelo frontend**" é uma métrica de acoplamento, não de vida.
Em Postgres o chamador normal de uma função é uma **policy**, uma **trigger**,
um **cron** ou outra função. A auditoria mediu a única superfície onde essas
funções **não deveriam mesmo** aparecer. Resultado: 32 funções vivas ficaram
listadas ao lado de código realmente morto, sendo que `has_role` sozinha
sustenta 170 policies. É o achado com maior potencial de estrago.

### 2. 🟠 O método dos componentes `ui/` estava furado — acertou por sorte

Duas falhas no procedimento descrito em `05-ui-layout-e-infra-front.md:257-276`:

- **Um símbolo por arquivo.** Testou `Sidebar` para um arquivo que exporta 24
  símbolos, `Accordion` para um que exporta 4, `Carousel` para um que exporta 6.
  Bastaria `useSidebar` ou `SidebarTrigger` estarem em uso para o veredito estar
  errado — e nada no método detectaria.
- **`| grep -v "^src/components/ui/"`** cega para uso entre irmãos da pasta.
  `toaster.tsx` importa `use-toast`; se importasse de `ui/use-toast` em vez de
  `@/hooks/use-toast`, o arquivo estaria vivo e a auditoria diria morto.

Refiz com 110 símbolos e sem exclusão de pasta: a conclusão sobrevive. Mas o
método, como está documentado, **não é reutilizável** — na próxima rodada dá
falso-positivo.

### 3. 🟡 "Nada drena `webhook_deliveries`" pode ser lido como "nada usa"

A tabela é lida e exibida em `src/pages/AdminIntegracoes.tsx:174-186`. A
afirmação sobre *drenagem* está correta; a redação convida ao erro de apagar a
tabela junto com a função.

### 4. 🟡 Duas edge functions classificadas ⬛ MORTA com evidência contrária no próprio repo

`notify-cron-failures` e `ponto-reminders` foram marcadas MORTAS enquanto o
repositório contém, respectivamente, uma fixture de job ativo `*/5 * * * *` com
`command: "select net.http_post(...)"` e um docblock afirmando execução por
pg_cron. A conclusão correta é **"cron não versionado" (drift de
infraestrutura)**, não "código morto" — e o remédio é versionar o
`cron.schedule`, não deletar a função.

---

## Achados que sobreviveram

Estes resistiram a todos os padrões e podem ser tratados como código morto real:

**Frontend (17 arquivos, ≈2.000 linhas)**

- ~~`src/hooks/useFeatureFlag.ts` — hook sem chamador~~ **RESOLVIDO** (ver item 1); a tabela `feature_flags`
  fica sem leitor.
- `src/schemas/index.ts` — os 10 símbolos exportados sem uma única referência.
- `src/components/NavLink.tsx` — os `<NavLink>` do app vêm de `react-router-dom`.
- `src/components/charts/OKRProgressChart.tsx` — remover exige editar também
  `src/components/charts/index.ts:6`.
- Os 14 de `src/components/ui/`: `accordion`, `aspect-ratio`, `breadcrumb`,
  `carousel`, `chart`, `context-menu`, `drawer`, `hover-card`, `input-otp`,
  `menubar`, `navigation-menu`, `resizable`, `sidebar`, `use-toast`
  (+ `motion-card`, autoral, mesma situação).

**Edge functions (4 de 6)**

- `gdpr-delete-user` e `gdpr-export-user-data` — implementadas, corretas, sem UI.
  Antes de apagar: são obrigações de LGPD. O conserto provável é **expor**, não
  remover.
- `notify-compensation-alerts` — escrita para cron; o cron nunca existiu.
- `send-email` — sem chamador **e** sem autorização com `service_role`. Remover
  fecha uma porta aberta.

**Banco (5 funções, com certeza)**

- `enqueue_webhook`, `generate_due_pulse_occurrences`, `get_current_shift`,
  `get_user_email`, `start_employee_onboarding`.
- `webhook_deliveries` continua sem produtor e sem drenador (a UI só a lê).

**Não apagar até verificar em produção (3)**

- `notify-cron-failures`, `ponto-reminders`, `analyze_hot_tables` — todas com
  indício de cron ativo não versionado.
  Verificação que resolve os três de uma vez:
  `SELECT jobid, jobname, schedule, active, command FROM cron.job ORDER BY jobname;`
