# 01 — Páginas e Rotas

> Auditoria por leitura direta do código em `src/pages/` + `src/App.tsx`.
> Sem acesso a banco em runtime: nada aqui afirma que uma tabela existe, tem dados ou que um job rodou.
> "Camada de dados" = a chamada que o código faz (hook / RPC / query), não o resultado dela.

## Resumo

`src/App.tsx` declara **34 elementos `<Route>`** (33 rotas nomeadas + catch-all `*`), em `src/App.tsx:94-133` (o arquivo declara 36 `<Route>`: esta tabela cobre 34; `/atestados`, `/admin/feature-flags` e a rota DEV `/demo/feedback-announce` não têm linha aqui).

| Classificação | Contagem |
|---|---|
| ✅ IMPLEMENTADO_TOTAL | **30 de 34 rotas** |
| 🟨 IMPLEMENTADO_PARCIAL | **4 de 34 rotas** |
| 🟦 SUGERIDO_OU_INICIADO | **0 de 34 rotas** |
| ⬛ MORTO_OU_ABANDONADO | **0 de 34 rotas** |

Observações estruturais medidas:

- **Nenhuma página órfã.** Os 32 arquivos `.tsx` de primeiro nível em `src/pages/` aparecem todos como `lazy(...)` em `src/App.tsx:20-51`, e todos são montados em alguma `<Route>`.
- **Nenhum arquivo órfão nos subdiretórios.** Varredura de importadores sobre os 84 arquivos em `src/pages/{avaliacao,dashboard,notificacoes,notificacoes-historico,people-analytics,pinned-searches,ponto,status,treinamentos,treinamentos-visao-geral}/` não encontrou nenhum sem consumidor.
- **Sem dados fictícios sistêmicos.** Busca por `Math.random`, `TODO`, `FIXME`, `mock`, `console.log`, "em breve" em todo o escopo retornou **zero** ocorrências relevantes — os únicos matches são `placeholder=` legítimos de `<Input>` e `import "@/test/mocks/supabase"` nos 3 arquivos de teste. Os stubs que existem são pontuais e estão listados na seção própria.
- **Roles:** apenas `requiredRole="admin"` é usado, em 3 rotas (`/status`, `/admin/integracoes`, `/admin/relatorios/:code`). `ProtectedRoute` redireciona para `/` quando a role falta (`src/components/auth/ProtectedRoute.tsx:39-41`); sem `requiredRole` exige apenas sessão (`:36-38`).
- **Ordenação de rotas:** `react-router-dom ^6.30.1` (`package.json:75`) ranqueia por especificidade, não por ordem de declaração — logo `/configuracoes/favoritos` (`App.tsx:116`) e `/configuracoes/organizacao` (`:123`) vencem `/configuracoes/*` (`:113`), e `/treinamentos/visao-geral` (`:109`) vence `/treinamentos/*` (`:110`). Não há rota inalcançável por ordenação.

## Tabela de evidência

| Rota | Página (arquivo:linha) | Camada de dados (arquivo:linha) | Classificação | Evidência / o que falta |
|---|---|---|---|---|
| `/auth` (público) | `src/pages/Auth.tsx:19` | `supabase.auth.signInWithPassword` `Auth.tsx:83`; `signUp` `:116`; `resetPasswordForEmail` `:146`; `lovable.auth.signInWithOAuth` `:49` | ✅ | Login/cadastro/recuperação + OAuth Google, todos com validação Zod (`:15-17`) e tratamento de erro. |
| `/reset-password` (público) | `src/pages/ResetPassword.tsx:14` | `supabase.auth.updateUser({password})` `ResetPassword.tsx:48` | ✅ | Gate por sessão de recovery (`:21-31`); campos `disabled={!validSession}` (`:77,81`) — desabilitação condicional legítima, não fixa. |
| `/` | `src/pages/Dashboard.tsx:30` | `useDashboard()` `Dashboard.tsx:31-45` | ✅ | Orquestrador; distribui para `./dashboard/*`. Página de leitura — não persiste por design. |
| `/dashboard` | `src/pages/Dashboard.tsx:30` | idem acima | ✅ | **Rota duplicada** de `/` (`App.tsx:95` e `:98`) montando o mesmo componente. Funciona, mas é redundância declarada. |
| `/meu-perfil` | `src/pages/MeuPerfil.tsx:340` | 8 hooks de leitura `MeuPerfil.tsx:344-351`; `usePIMUpsert` em cada form (`:76,101,131,171,199,226,263,300`); `usePIMDelete` `:353-360` | ✅ | Fio completo em 8 abas (dependentes, emergência, endereços, documentos, experiência, formação, habilidades, idiomas). |
| `/ausencias` | `src/pages/AusenciasWorkflow.tsx:20` | `useLeaveTypes` `:22`; `useSubmitLeaveRequest` `:23`; `useDecideApproval` `:24`; `usePendingApprovalsForMe` `:25`; `useLeaveBalance` `:34` | ✅ | Submit `:39-46` e decisão aprovar/rejeitar `:147,154`. Ressalva: não usa `AppLayout` (`:51` abre `container` cru) — página renderiza sem o chrome do app; `pending.map((p: any)` `:129` sem tipagem. |
| `/avaliacao/*` | `src/pages/Avaliacao.tsx:17` | `useAvaliacaoData()` `Avaliacao.tsx:21-30` → `useEvaluationsList` + RPC `get_my_competency_radar` `avaliacao/useAvaliacaoData.ts:15`; `useEvaluationMutations` `Avaliacao.tsx:20` | ✅ | 6 abas todas ligadas: Todo `:79`, Recebidas `:83`, Ciclos `:87`, NineBox `:102`, Calibração `:106`, Analytics `:114`. Splat `/*` sem `<Routes>` aninhado. |
| `/sucessao` | `src/pages/Sucessao.tsx:22` | `useSuccession(planId, poolId)` `Sucessao.tsx:35-60` | ✅ | `upsertPlan/deletePlan/upsertCandidate/deleteCandidate/upsertPool/deletePool/addPoolMember/removePoolMember` passados a `<SuccessionCandidatesList>` `:217-232`, `<TalentPoolsPanel>` `:248-265`, `<SuccessionPlanForm>` `:269-275` e `<SuccessionCandidateForm>` `:319-329`. Escrita gated por `canManage = hasRole("admin")` `:24` (aplicado em `:81`, `:170`, `:222`, `:260`). **E506:** limite de 2000 caracteres validado no formulário e no hook (`useSuccession.ts:10-16,252-253,280-281,317-318,346-347`); pessoa repetida tratada sem erro genérico (`:288` sucessor, `:354` grupo); `EmptyState` de erro com CTA `:120-126` e de "Selecione um cargo-chave" `:236-240`; falha ao excluir exibe `toast.error` `:307`. |
| `/analytics` | `src/pages/PeopleAnalytics.tsx:65` | `usePeopleAnalytics(Number(period))` `:67`; export `exportPeopleAnalyticsCsv` `:102` → `people-analytics/exportAnalytics.ts:10` | ✅ | Painel de leitura + CSV multi-seção real. Gate `allowed` na própria página `:75-85`. |
| `/reconhecimento` | `src/pages/Reconhecimento.tsx:22` | `useRecognition(filters)` `:36-49` | ✅ | `sendRecognition` `:176`, `deleteRecognition` `:146`, `toggleReaction` `:145`, `upsertValue/deleteValue` `:164-165`. |
| `/metas/*` | `src/pages/Metas.tsx:41` | `useObjectivesList({scope, period})` `:83-86`; KPIs via RPC `get_okr_metrics` (`metrics`, comentado `:88-89`) | ✅ | Export CSV real `:48-71`. Splat `/*` sem rotas aninhadas. |
| `/pdi` | `src/pages/PDI.tsx:28` | `usePDIList()` `:30` | ✅ | Escrita via `PDIPlanForm` `:90`. Analytics derivado dos planos carregados `:59-78`. |
| `/pdi/employee/:employeeId` | `src/pages/PDIEmployee.tsx:32` | `usePDIByEmployee(employeeId)` `:36` | ✅ | Permissão de criação calculada de `manager_id` `:64-69`; aba persistida em `useViewPreferences` `:39-43`. |
| `/one-on-one/*` | `src/pages/OneOnOne.tsx:30` | `useOneOnOnesList()` `:32`; `useOneOnOneMutations()` `:33-46` | 🟨 | **Handler vazio:** `onOpenMeeting={() => { /* abrir detalhes futuramente… */ }}` em `OneOnOne.tsx:211-213` — clicar numa reunião na aba "Agenda" não abre nada. As demais 12 mutations estão ligadas (`:133-142, 206-210`). |
| `/feedback/*` | `src/pages/Feedback.tsx:88` | `useFeedbacksList("all")` `:90`; `useFeedbackMetrics()` `:122` | ✅ | Escrita via `<FeedbackForm />` `:154`; reação via `toggleReaction` `:168`. |
| `/clima/*` | `src/pages/Clima.tsx:41` | `useClimateList()` `:42-51`; `useClimateMutations()` `:52-60` | ✅ | `createSurvey/updateSurvey/addQuestion/removeQuestion/setSurveyStatus/submitResponses/generatePulseOccurrence` todos ligados (`:173-175, 208-235`). Abas admin condicionais `:125-126`. |
| `/treinamentos/visao-geral` | `src/pages/TreinamentosVisaoGeral.tsx:15` | `useVisaoGeralData()` `:19` → `useTrainingsList` (`treinamentos-visao-geral/useVisaoGeralData.ts:7`); `useFireAlerts()` `:20` → `supabase.functions.invoke("notify-training-deadlines")` (`useFireAlerts.ts:19-22`) | ✅ | Botão admin de reprocessar alertas com estado `firing` real (`VisaoGeralHeader.tsx:29-38`). |
| `/treinamentos/*` | `src/pages/Treinamentos.tsx:27` | `useTrainingsList()` `:29`; `useTrainingMutations()` `:31-39` | ✅ | 6 abas ligadas; trilhas com CRUD admin (`treinamentos/TrilhasTab.tsx:25` → `savePath`), ranking via `useLearningLeaderboard` (`RankingAprendizagemTab.tsx:11`). |
| `/agenda` | `src/pages/Agenda.tsx:22` | `useAgenda()` `:24` | ✅ | Agrupamento por bucket `:26-34`. Página de leitura. |
| `/relatorios/desenvolvimento` | `src/pages/RelatorioDesenvolvimento.tsx:26` | `useDevelopmentReport(filters)` `:41` | ✅ | Gate in-page admin/gestor `:30-32, 59-73` (não via `ProtectedRoute`). 4 gráficos + KPIs alimentados pelo hook `:110-115`. |
| `/configuracoes/*` | `src/pages/Configuracoes.tsx:32` | Delegado — cada aba é componente de `@/components/configuracoes/*` e `@/components/audit/*` (`:12-28`) | ✅ | Orquestrador puro: estado de aba na URL `:35-50`, abas de auditoria lazy e admin-only `:69-74, 102-144`. Dados ficam nos componentes (fora deste escopo). |
| `/notificacoes` | `src/pages/Notificacoes.tsx:25` | `useNotifications({limit:200})` `:30-31`; filtros em `notificacoes/useNotificacoesFilters.ts:20` | ✅ | `markAsRead/markAsUnread/markAllAsRead` ligados `:134,140,143,152,161`. Persistência de filtro em localStorage `useNotificacoesFilters.ts:54-73` + sync bidirecional com URL `:84-148`. |
| `/notificacoes/historico` | `src/pages/NotificacoesHistorico.tsx:15` | `useHistoryData(enabled)` `:22` → `supabase.from("notifications").select(...).limit(500)` (`notificacoes-historico/useHistoryData.ts:19-23`) + join de perfis `:34-37` | ✅ | Gate in-page admin/gestor `:19, 96-106`. Export CSV real `:64-86`. |
| `/configuracoes/favoritos` | `src/pages/PinnedSearches.tsx:271` → `PinnedSearchesContent:38` | `usePinnedSearches()` `:39`; `usePinnedSearchesSyncStatus()` `:41`; `useRemovalHistory()` `:42`; `usePinnedLimit()` `:40` | ✅ | Persistência é local (storage via hook, fora do escopo). Undo real `:97-138`. O mesmo componente é reusado com `hideLayout` na aba Favoritos de Configurações (`src/components/configuracoes/FavoritesTab.tsx:1,4`) — duas entradas, um componente, sem duplicação de código. |
| `/status` | `src/pages/Status.tsx:12` | `useRealtimeMonitor()` `:13` → `getAllRealtimeChannelStatuses()` + `realtimeStatusEmitter` (`status/useRealtimeMonitor.ts:18-31`), polling 2s `:32-35` | ✅ | **Role exigida: `admin`** (`App.tsx:117`). Telemetria in-memory por design — não persiste. |
| `/plano-carreira` | `src/pages/PlanoCarreira.tsx:34` | `supabase.from("user_career_progress").select(...)` `:65-69`; `career_steps` `:80-84`; `career_paths` via `useCareerProgress` (`useCareerProgress.ts:95`); **update** `requirements_status` `toggleRequirement` `:151` | ✅ | **E506:** a timeline mostra datas reais de `started_at` e `expected_next_step_date` formatadas por `formatLocalDateBR` (`:88-101`, com legendas "Desde"/"Previsão" `:92-93`); os requisitos vêm de `requirement_names` por nome, com status lido de `requirements_status` (`:106-111`) — a string fixa anterior não existe mais. `EmptyState` de erro com retry (`:203-208`) e de ausência de progresso (`:219`). `PGRST116` no toggle sinaliza conflito de edição (`:174`). Escrita do próprio progresso liberada por RLS em `supabase/migrations/20270108092000_career_progress_self_write.sql` (`authenticated` só INSERT/UPDATE do próprio `auth.uid()`). |
| `/realtime-status` | `src/pages/Status.tsx:12` (mesmo componente) | idem `/status` | 🟨 | **Bypass de role.** `App.tsx:119` monta `<Protected><Status /></Protected>` **sem** `role="admin"`, enquanto `App.tsx:117` monta a mesma `Status` com `role="admin"`. Qualquer usuário autenticado alcança o monitor por `/realtime-status`. Duas rotas para a mesma tela com gates divergentes. |
| `/ajuda/realtime` | `src/pages/AjudaRealtime.tsx:11` | `forceReconnectAll()` `:13` (`@/lib/realtime`) | ✅ | Página de documentação: o conteúdo textual é estático **por design**; a única ação (`Reconectar agora` `:91-94`) chama função real e reporta a contagem de canais `:14-19`. |
| `/demo/feedback-announce` | `src/pages/DemoFeedbackAnnounce.tsx:22` | `createNotification({...})` `:56-62`; `useNotifications({limit:10})` `:31` | ✅ | Fio completo (envia e lê). **Ressalva de escopo:** é ferramenta interna de QA de acessibilidade (doc no cabeçalho `:12-21`), exposta em rota de produção só com login, sem `AppLayout` (`:70-72`). Espelha a live region via `MutationObserver` `:38-47`. |
| `/ponto` | `src/pages/Ponto.tsx:19` | `usePonto()` `:21`; `useTimeAdjustments()` `:23`; `usePerimeterConfig(user?.id)` `:26`; `useGeolocation(true)` `:22`; `useGuardedPontoAction` `:28-32` | 🟨 | Registro de ponto com guarda de perímetro é real (`ponto/useGuardedPontoAction.ts:61-87`). Mas 3 elementos de UI são fixos: **"Meta Diária 08:00" hardcoded** (`ponto/PunchCard.tsx:43`) — não lê `ShiftConfigCard`/config de jornada; **"Notificações Push · Ativado"** é `<Badge>Ativado</Badge>` estático sem estado nem toggle (`ponto/SettingsTab.tsx:26-31`); **"Geolocalização Ativa"** com bolinha verde pulsante não ligada a `geo.status` (`ponto/PontoTabsBar.tsx:31-36`) — indica "ativa" mesmo com GPS negado. |
| `/configuracoes/organizacao` | `src/pages/Organizacao.tsx:47` | `useLocations/useDepartments/useJobTitles/usePayGrades/useEmploymentStatuses` `:22-30`; `useOrgUpsert(...)`/`useOrgDelete(...)` por seção (`:181-182, 252-253, 317-318, 380-381, 439-440`) | ✅ | CRUD nas 5 entidades. Modo leitura para não-admin `:49, 62-66, 142`; aba de faixas salariais só renderiza para admin `:75-77, 84-86`. |
| `/admin/integracoes` | `src/pages/AdminIntegracoes.tsx:452` | `api_tokens` select `:25-28` + RPC `create_api_token` `:36-39` + revoke update `:53-56`; `webhook_subscriptions` `:166-172` / insert `:192-198` / toggle `:212`; `webhook_deliveries` `:178-182`; `report_definitions` `:332` / insert `:341-351` / toggle `:365` | 🟨 | **Role: `admin`** (`App.tsx:124`). Fio completo nas 3 abas, **exceto**: o botão "Executar" usa `<Button asChild disabled={!r.is_active}>` (`:399-401`), e `asChild` renderiza um `Slot` que repassa `disabled` para o `<a>` (`src/components/ui/button.tsx:43-45`) — `disabled` não é atributo válido em `<a>`, então o link continua clicável para relatórios inativos. Também: página não usa `AppLayout` (`:457`). |
| `/admin/relatorios/:code` | `src/pages/ReportRunner.tsx:47` | `report_definitions` select por `code` `:60-64`; `fetchReportSample/fetchReportPage/fetchReportExport` `:77,103-111,168-174` (`@/lib/reportQuery`); **insert** `report_executions` `:124-130` | ✅ | **Role: `admin`** (`App.tsx:125`). Paginação server-side `:103-115`, ordenação validada contra colunas reais `:153-161`, view rejeitada quando `resolveViewName` falha `:71-72, 193-199`. Ressalva: sem `AppLayout` (`:202`). |
| `*` (catch-all) | `src/pages/NotFound.tsx:6` | — (não precisa) | ✅ | 404 com link de volta `:32-37`. Log só em DEV `:11-13`. Rodapé traz versão literal `"RH360 Enterprise · v2.7"` (`:40`) — string fixa, não lida de `package.json`. |

## Páginas órfãs (sem rota)

**Nenhuma.**

Prova: `src/pages/` tem 32 arquivos `.tsx` de primeiro nível (excluindo `__tests__/`). Os 32 estão declarados como `lazy(() => import("./pages/..."))` em `src/App.tsx:20-51`, e cada um dos 32 identificadores é usado em pelo menos um `<Route element={...}>` entre `src/App.tsx:93` e `:126`.

Nos subdiretórios, a varredura de importadores sobre os 84 arquivos de `pages/{avaliacao,dashboard,notificacoes,notificacoes-historico,people-analytics,pinned-searches,ponto,status,treinamentos,treinamentos-visao-geral}/` não encontrou nenhum arquivo sem consumidor.

**Casos de "duas rotas, uma tela"** (não são páginas mortas, mas são redundância declarada):

| Componente | Rotas que o montam | Situação |
|---|---|---|
| `Dashboard` | `/` (`App.tsx:95`) e `/dashboard` (`:98`) | Duplicata inofensiva — mesmo gate (nenhuma role). |
| `Status` | `/status` (`:117`, `role="admin"`) e `/realtime-status` (`:119`, **sem role**) | Gates divergentes — a segunda rota anula a proteção da primeira. |
| `PinnedSearchesContent` | `/configuracoes/favoritos` (`:116`) e aba "Favoritos" de `/configuracoes` (`components/configuracoes/FavoritesTab.tsx:4`) | Reuso intencional via prop `hideLayout` (`PinnedSearches.tsx:38, 267-268`). |

## Dado fictício / stubs encontrados

Busca sistemática por `Math.random`, `TODO`, `FIXME`, `mock`, `console.log`, `disabled={true}`, `onClick={() => {}}`, "em breve" em todo `src/pages/`: **zero ocorrências de dado aleatório, mock ou TODO**. Os únicos matches foram `placeholder=` de `<Input>` (uso legítimo) e `import "@/test/mocks/supabase"` nos 3 arquivos de teste.

O que existe de fixo/inerte é pontual e está inteiro nesta lista:

| # | Local | O que é | Impacto medido |
|---|---|---|---|
| 1 | `src/pages/ponto/PunchCard.tsx:43` | `<span …>08:00</span>` sob o rótulo "Meta Diária" | Meta diária é literal no JSX. A constante `DAILY_TARGET_MIN = 480` existe em `ponto/constants.ts:23` e alimenta o `TodayStatusCard` (`:10-11`), mas o círculo do `PunchCard` não usa nenhuma das duas — nem a config de jornada. |
| 2 | `src/pages/ponto/SettingsTab.tsx:26-31` | Bloco "Notificações Push / Lembretes de entrada e saída" com `<Badge>Ativado</Badge>` | Configuração aparente sem estado, sem `Switch`, sem handler e sem leitura. Sempre mostra "Ativado" independentemente de qualquer preferência. |
| 3 | `src/pages/ponto/PontoTabsBar.tsx:31-36` | "Geolocalização Ativa" + `<div className="… bg-success animate-pulse" />` | Indicador de status fixo. O componente não recebe `geo` (props são só `canReview`, `:4-6`) — logo exibe "ativa" mesmo com permissão negada ou GPS indisponível. |
| 4 | `src/pages/PlanoCarreira.tsx:73` | `date: s.order_index <= currentOrder ? "Definido" : "-"` | A timeline de carreira nunca mostra data real; renderizado como se fosse um campo de data em `:178`. **Corrigido na E506:** datas reais de `started_at` e `expected_next_step_date` (`PlanoCarreira.tsx:88-101`) via `formatLocalDateBR`. |
| 5 | `src/pages/PlanoCarreira.tsx:85` | `description: "Requisito para o próximo nível."` | Mesma string para todo requisito; exibida no tooltip individual `:242` sugerindo detalhe por item que não existe. **Corrigido na E506:** requisitos vêm de `requirement_names` por nome (`PlanoCarreira.tsx:106-111`); a string fixa não existe mais. |
| 6 | `src/pages/OneOnOne.tsx:211-213` | `onOpenMeeting={() => { /* abrir detalhes futuramente… */ }}` | Handler vazio. Clique numa reunião da `AgendaView` não tem efeito. Único handler vazio em todo o escopo. |
| 7 | `src/pages/AdminIntegracoes.tsx:399-401` | `<Button variant="outline" size="sm" asChild disabled={!r.is_active}>` envolvendo `<a href="/admin/relatorios/…">` | `disabled` sem efeito: `asChild` usa `Slot` (`components/ui/button.tsx:43-45`) e repassa `disabled` a um `<a>`, onde o atributo é ignorado. O CSS `disabled:opacity-50` também não casa. Relatório inativo continua executável pelo link. |
| 8 | `src/pages/Dashboard.tsx:86` | `description: "Treinamento Interno"` | Legenda fixa para todo item de treinamento no `FeatureCard`, ao lado de `title`/`at`/`link` que vêm do hook. |
| 9 | `src/pages/NotFound.tsx:40` | `"RH360 Enterprise · v2.7"` | Versão hardcoded no rodapé do 404 — não vem de `package.json` nem de env. |
| 10 | `src/pages/notificacoes-historico/helpers.ts:9-12` | `export function csvEscape(...)` | **Código morto por duplicação.** `NotificacoesHistorico.tsx:10` importa `csvEscape` de `@/lib/csv`, e `:11` importa deste arquivo **apenas** `extractTrainingId`. Nenhum outro arquivo do repo importa `notificacoes-historico/helpers`. |
| 11 | `src/pages/avaliacao/useAvaliacaoData.ts:76-78` | Retorna `competencies`, `evaluations`, `mySubmitted` | `Avaliacao.tsx:21-30` desestrutura apenas 8 dos 11 campos; esses 3 nunca são consumidos. Sobra de API, sem efeito funcional. |
| 12 | `src/pages/ponto/useGuardedPontoAction.ts:88` | Retorna `geoPayload` | `Ponto.tsx:28` desestrutura só `guardedHandleAction`. Retorno sem consumidor. |

Não classifiquei como fictício: os `EmptyState` com texto fixo (são cópia de UI para estado vazio, e o estado vazio é derivado de dados reais), nem os catálogos de rótulos/ícones (`ponto/constants.ts`, `status/constants.tsx`, `treinamentos/helpers.ts`, `dashboard/constants.ts`), que são tabelas de tradução legítimas.

## Funcionalidades apenas sugeridas (TODO/comentário) encontradas neste escopo

O escopo está limpo de `TODO`/`FIXME`. As únicas promessas explícitas em comentário são duas:

| Local | Comentário | Estado |
|---|---|---|
| `src/pages/OneOnOne.tsx:212` | `/* abrir detalhes futuramente; por ora a aba "Próximas" mantém o card completo */` | Feature de "abrir detalhe da 1:1 a partir da agenda" declarada como futura. O workaround citado (aba "Próximas") existe de fato — `OneOnOne.tsx:217-231` renderiza os cards completos. |
| `src/pages/treinamentos-visao-geral/VisaoGeralHeader.tsx:34` | `title="Reprocessa todos os marcadores (D-7, D-3, D-1, D+0, D+7) — útil para testes"` | Não é TODO: é ferramenta admin de teste exposta na UI de produção. A ação é real (`useFireAlerts.ts:19-22`), mas o próprio tooltip a descreve como instrumento de teste. |

Adicionalmente, 3 páginas alcançáveis em produção têm caráter de diagnóstico/QA e não de produto, o que registro aqui porque distorce a leitura de "features entregues":

- `/demo/feedback-announce` (`src/pages/DemoFeedbackAnnounce.tsx:12-21`) — o próprio docblock a define como "Demo isolada" para validar aria-live com leitor de tela; instruções de QA no corpo da página `:191-207`.
- `/ajuda/realtime` (`src/pages/AjudaRealtime.tsx`) — manual de diagnóstico, marcado como tal em `:33`.
- `/status` e `/realtime-status` (`src/pages/Status.tsx`) — monitor de conectividade, com dica de DevTools `:37-45`.

## Cobertura declarada

**Li 119 de 119 arquivos** de `src/pages/`, integralmente (nenhum foi lido parcialmente, nenhum foi pulado), mais `src/App.tsx` (139 linhas).

| Grupo | Arquivos | Linhas |
|---|---|---|
| `src/pages/*.tsx` (primeiro nível) | 32 | 7.112 |
| `src/pages/{subdiretórios}/*` | 84 | 6.001 |
| `src/pages/__tests__/*` | 3 | 64 |
| **Total** | **119** | **13.143** |

Nota sobre o denominador: o briefing indicava "116 arquivos, ~13.079 linhas". A contagem real do repositório é **119 arquivos / 13.143 linhas** — a diferença são os 3 arquivos de `src/pages/__tests__/` (`AdminIntegracoes.test.tsx`, `AusenciasWorkflow.test.tsx`, `Organizacao.test.tsx`, 64 linhas somadas), que li também.

Arquivos de apoio lidos fora do escopo, apenas para verificar afirmações específicas (não auditados):

- `src/components/auth/ProtectedRoute.tsx` — para descrever o comportamento de `requiredRole`.
- `src/components/ui/button.tsx:41-63` — para provar que `asChild` + `disabled` não desabilita o `<a>` em `AdminIntegracoes.tsx:399`.
- `src/components/configuracoes/FavoritesTab.tsx:1-4` — para provar o segundo consumidor de `PinnedSearchesContent`.
- `package.json:75` — para confirmar `react-router-dom ^6.30.1` e o ranqueamento por especificidade.

### O que esta auditoria **não** pode afirmar

- **Nada sobre o banco.** Toda linha "camada de dados" acima significa "o código emite esta chamada" — não que a tabela/RPC/view exista, tenha RLS correta, ou retorne dados. Isso vale especialmente para: `create_api_token`, `get_my_competency_radar`, `get_okr_metrics`, a edge function `notify-training-deadlines`, e todas as tabelas citadas.
- **Nada sobre os hooks.** `src/hooks/` está fora do escopo (outro agente). Onde escrevi ✅ apoiado em `useX()`, verifiquei que a página chama e consome o hook — **não** verifiquei o que o hook faz por dentro. Uma página ✅ aqui pode estar sobre um hook oco.
- **Nada sobre os componentes filhos.** Idem para `src/components/`. Páginas que são orquestradores finos (`Configuracoes.tsx`, `Dashboard.tsx`, `Ponto.tsx`, `Status.tsx`, `Avaliacao.tsx`) têm a maior parte do comportamento fora deste escopo — a classificação ✅ delas cobre o wiring, não o miolo.
- **Nada sobre runtime.** Não executei o app, não rodei os testes, não abri o browser.
