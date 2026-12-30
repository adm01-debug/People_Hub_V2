# ESTADO ATUAL — RH360

> **Auditoria de estado do sistema.** Levantamento do que o RH360 **deveria** fazer versus
> o que **de fato** está implementado, com evidência `arquivo:linha` em toda afirmação.
>
> - **Data:** 16/08/2026 · **Commit auditado:** `14ef1b9` (`main`) · **Branch da auditoria:** `claude/system-status-roadmap-5plfjn`
> - **Método:** medição direta do código. README, CHANGELOG, `docs/` e `.lovable/plan.md`
>   foram tratados como **hipótese a testar**, nunca como fonte.
> - **Runtime:** **não verificado.** Ver [O que esta auditoria não cobriu](#o-que-esta-auditoria-não-cobriu).
> - **Nada foi alterado em produção.** Auditoria só de leitura.
>
> Documentos de detalhe, com as tabelas completas de evidência, em [`docs/estado/`](docs/estado/).

---

## Veredito em uma tela

O RH360 é um sistema **substancialmente construído e acima da média em disciplina de
engenharia**, com um problema estrutural concentrado num lugar só: **tudo que roda sem
alguém olhando**.

O que o usuário aciona clicando — avaliações, OKRs, PDI, 1:1, feedback, treinamentos,
ponto, clima, reconhecimento, sucessão — está com o fio completo da tela até a persistência,
em 80% dos itens medidos. Não há telas de fachada: os agentes procuraram formulário sem
`mutation`, gráfico com dado de exemplo e botão sem handler em 800 arquivos, e acharam
pouquíssimo.

O que roda sozinho — crons, lembretes, alertas, webhooks, e-mail, gates de CI — **está
majoritariamente inoperante**, e inoperante do jeito que não gera chamado: sem erro visível.
Sete das doze Edge Functions nunca são chamadas por ninguém, os dois únicos crons que
chamam Edge Function apontam para **outro projeto Supabase** e ainda bateriam 401, três dos
quatro gates de CI estão vermelhos ou morrem antes de rodar, e a fila de webhooks não tem
quem a alimente nem quem a esvazie.

E há **um risco crítico isolado**, que não é de produto e sim de reconstrutibilidade: o estado
final declarado nas migrations **revoga `EXECUTE` de `has_role`** — função usada dentro das
policies RLS de 75 migrations. Reproduzi isso num Postgres descartável: com o `REVOKE`
aplicado, uma consulta trivial em tabela com RLS falha com `permission denied for function
has_role`. Ou o banco vivo divergiu do repositório, ou o repositório não reconstrói o banco.
Qualquer uma das duas exige resposta.

Depois de fechada, esta auditoria foi **submetida a verificadores adversariais encarregados de
derrubá-la** (docs [10](docs/estado/10-verificacao-codigo-morto.md),
[11](docs/estado/11-verificacao-banco.md), [12](docs/estado/12-lacunas-e-contradicoes.md)). O
diagnóstico acima sobreviveu, mas a rodada revelou **três superfícies que a primeira passagem não
olhou** — o bucket de arquivos em uso não tem policy, três assinaturas realtime apontam para
tabelas não publicadas, e há 18 vulnerabilidades de dependência com 2 críticas — e **um erro meu**:
eu havia afirmado que não existe autenticação externa, e existe (login com Google, ligado e
funcional). Tudo já corrigido no corpo do documento.

---

## Contagem por classificação

| Classificação | Qtd | % |
|---|---:|---:|
| ✅ **IMPLEMENTADO_TOTAL** | 239 / 296 | **80,7%** |
| 🟨 **IMPLEMENTADO_PARCIAL** | 45 / 296 | **15,2%** |
| 🟦 **SUGERIDO_OU_INICIADO** | 3 / 296 | **1,0%** |
| ⬛ **MORTO_OU_ABANDONADO** | 9 / 296 | **3,0%** |

**Ressalva de honestidade sobre este número:** as 296 unidades são heterogêneas — rotas,
hooks, funcionalidades de negócio, capacidades transversais, utilitários e Edge Functions.
Somá-las dá a ordem de grandeza certa, não uma métrica exata. A leitura por dimensão abaixo
é mais informativa que o total. A recontagem adversarial confirmou as 28 células das duas
tabelas, com uma imprecisão conhecida: `useI18n` é contado duas vezes (🟨 no doc 02, 🟦 no
doc 05) — a classificação correta é 🟦, pelo motivo no risco nº 11.

| Dimensão | Unidade | ✅ | 🟨 | 🟦 | ⬛ | Detalhe |
|---|---|---:|---:|---:|---:|---|
| Páginas e rotas | 34 rotas | 29 | 5 | 0 | 0 | [01](docs/estado/01-paginas-e-rotas.md) |
| Hooks / lógica | 90 hooks | 74 | 15 | 0 | 1 | [02](docs/estado/02-hooks-e-logica.md) |
| Auditoria, ponto, relatórios | 48 funcionalidades | 39 | 9 | 0 | 0 | [03](docs/estado/03-auditoria-ponto-relatorios.md) |
| Componentes de negócio | 66 funcionalidades | 60 | 5 | 1 | 0 | [04](docs/estado/04-componentes-de-negocio.md) |
| UI, layout, infra de front | 18 capacidades | 9 | 6 | 2 | 1 | [05](docs/estado/05-ui-layout-e-infra-front.md) |
| Bibliotecas e config | 28 módulos | 26 | 1 | 0 | 1 | [06](docs/estado/06-lib-integracoes-e-config.md) |
| Edge Functions | 12 funções | 2 | 4 | 0 | 6 | [08](docs/estado/08-backend-ci-e-documentacao.md) |

O banco declarado ([07](docs/estado/07-banco-de-dados-declarado.md)) e a suíte de testes
([09](docs/estado/09-testes.md)) não entram na contagem por não serem "funcionalidades" —
são avaliados por cobertura e risco.

---

## Riscos estruturais, por gravidade

### 1. 🔴 CRÍTICO — O repositório declara um banco que não funciona

`supabase/migrations/20260723153721_0470eb19-….sql:4-8` revoga `EXECUTE` de `has_role`,
`is_manager_of`, `is_profile_related`, `get_my_manager_id` e `log_security_event` para
`authenticated` e `PUBLIC`. `has_role` aparece **334 vezes em 75 migrations**, dentro das
policies RLS. O único `GRANT` compensatório é **anterior** (`20260514211523_…:37`), e não há
nenhum `GRANT ... ON ALL FUNCTIONS` em lugar nenhum do repositório.

**Verificado empiricamente**, em cluster Postgres 16 descartável (produção intocada):

```
-- policy USING (has_role('admin')) sobre tabela com RLS
SELECT count(*) FROM t;          -- antes do REVOKE → 2 linhas
REVOKE EXECUTE ON FUNCTION has_role(text) FROM authenticated, PUBLIC;
SELECT count(*) FROM t;          -- ERROR: permission denied for function has_role
```

Aplicando o mesmo critério a todo o histórico, respeitando ordem cronológica e destinatário:
**49 funções terminam sem `EXECUTE` para `authenticated`/`PUBLIC`, e 23 delas são chamadas
diretamente pelo frontend** — o painel de Clima inteiro (`get_climate_metrics`,
`get_climate_enps_history`, `get_survey_text_responses`, `get_survey_keyword_cloud`), toda a
aba de Auditoria/cron/diagnóstico, e `notify_user`.

Só há duas leituras possíveis, e ambas são graves: **(a)** o banco vivo divergiu do
repositório e o versionamento não reconstrói o ambiente; ou **(b)** essas telas estão
quebradas em produção. `NAO_VERIFICADO` — é o primeiro item a testar no banco.

### 2. 🔴 CRÍTICO — A camada de automação agendada está inoperante

| Automação | Estado medido |
|---|---|
| `notify-training-deadlines` | cron aponta para **outro projeto** (`ylwiaaelvwkdaocpojke`) e manda `Bearer <anon>`; a função exige `SERVICE_ROLE_KEY` ou `x-cron-secret` (`index.ts:139-144`) → **401** |
| `notify-one-on-one-reminders` | idem (`20260422111634_…:37-50`) → **401** |
| `notify-compensation-alerts` | **nenhum `cron.schedule` versionado** a referencia |
| `notify-cron-failures` | **nenhum `cron.schedule` versionado** — mas a fixture `job-history-view.test.tsx:44-54` descreve um job `*/5 * * * *` com `net.http_post`, indício de **cron existente fora do versionamento** |
| `notify-sensitive-action-bursts` | **nenhum `cron.schedule` versionado** |
| `ponto-reminders` | o docblock `:2` afirma execução por pg_cron a cada 5 min; **nenhum `cron.schedule` versionado** — mesmo indício de cron fora do versionamento |
| `send-email` (Resend) | **nenhum chamador** em todo o repositório |
| Webhooks | `enqueue_webhook` **não é chamada por nada** e **nada drena** `webhook_deliveries` — a tabela só é **lida** pela UI (`AdminIntegracoes.tsx:174-186`) |

Confirmei o JWT embutido nas migrations decodificando o payload: `{"ref":"ylwiaaelvwkdaocpojke",
"role":"anon"}`. **Não é vazamento de `service_role`** — chave `anon` é pública por construção.
O defeito é o alvo errado somado à autorização incompatível.

Efeito prático: **nenhuma notificação automática do sistema é entregue por caminho versionado.**
Prazo de treinamento, lembrete de 1:1, alerta de banco de horas, alerta de falha de cron, rajada
de ação sensível, lembrete de bater ponto — nada dispara a partir do que está no repositório. E
falha em silêncio: como ninguém recebe erro, nada disso vira chamado.

> **Ressalva de precisão** (verificação adversarial, [doc 10](docs/estado/10-verificacao-codigo-morto.md)):
> para `notify-cron-failures` e `ponto-reminders` há indício de que o job **existe no banco sem
> estar versionado**. Se for o caso, essas duas podem estar rodando — e o problema deixa de ser
> "automação morta" e passa a ser "ambiente não reconstruível", que é o mesmo risco da seção 1.
> Uma consulta resolve: `SELECT jobname, schedule, active FROM cron.job;`.

### 2b. 🟠 ALTO — Autorização quebrada em `notify-sensitive-action-bursts`

`supabase/functions/notify-sensitive-action-bursts/index.ts:59-74`: quando o bearer não é o
`CRON_SECRET` nem a `SERVICE_ROLE_KEY`, a função **sonda** `/rest/v1/user_roles?select=user_id&limit=1`
com esse bearer e, **se a resposta for HTTP 200, conclui que o chamador é `service_role`**. Mas o
PostgREST responde **200 com `[]`** quando a RLS filtra tudo — então qualquer JWT válido passa no
teste. Edge Functions do Supabase são alcançáveis por URL, logo qualquer usuário autenticado pode
invocá-la.

Impacto medido, sem exagero: o corpo devolvido ao chamador traz metadado
(`bursts_detected`, `admins_notified`, `threshold`, `window_minutes`, `cooldown_minutes`), **não**
as linhas sensíveis. O dano concreto é poder disparar notificações a administradores à vontade e
descobrir os limiares de alerta. A lógica de autorização, essa, está simplesmente errada.

### 2c. 🟡 MÉDIO — MFA não pode ser concluído pela interface

`src/components/configuracoes/SecurityTab.tsx:30-46` chama `supabase.auth.mfa.enroll({factorType:'totp'})`
e exibe um toast pedindo para escanear o QR Code — **mas o QR Code nunca é renderizado**. O próprio
código admite em comentário (`:37-38`) e joga o payload do enrollment no `console.log` (`:40`).
Faltam `mfa.challenge` e `mfa.verify`: é impossível ativar MFA pela UI, embora a tela ofereça.

### 3. 🟠 ALTO — O CI está vermelho há duas semanas, e três dos quatro gates não protegem nada

**29 das 30 últimas execuções de workflow em `main` falharam**, de 02/08 a 16/08/2026
(consultado via API do GitHub Actions). Nesse período, `CI`, `Accessibility Tests` e
`Route + Smoke Regressions` tiveram **zero execuções bem-sucedidas** — o único verde da janela
é uma execução de configuração do Dependabot. Os gates não estão só quebrados: estão quebrados
sem ninguém olhando.

Executado por mim neste commit, não lido do YAML:

| Gate | Comando | Resultado real |
|---|---|---|
| `ci.yml:18` lint | `npx eslint .` | ❌ **exit 1 — 35 erros** |
| `ci.yml:19` typecheck | `npx tsc --noEmit` | ✅ **passa, 0 erros** |
| `a11y.yml:19` | `npx vitest run src/test/a11y` | ❌ **exit 1 — 2 violações de axe** (`aria-required-parent`) |
| `regressions.yml:31-42` | gate inline de datas | ❌ **falso positivo em comentário** |

O gate de datas casa um **comentário** em `src/test/regressions/dates-timezone-shift.test.ts:24`
(a linha cita `new Date(start_date...)` em prosa). Com `set -e` e sem `if: always()` nos passos
seguintes, **o job morre antes de rodar a suíte de regressão que ele existe para proteger**.
Além disso, `ci.yml:5-7` escuta o branch `master`, que não existe; três pipelines concorrem sem
`concurrency:`; e os testes `Deno.test` das Edge Functions (615 linhas) não são executados por
runner nenhum.

### 4. 🟠 ALTO — A suíte de testes não protege permissão, e um teste fala com produção

- **RBAC não tem teste.** `src/test/mocks/auth.tsx:28` define `hasRole: () => true` e
  `:36-38` troca `ProtectedRoute` por um passa-tudo; **38 arquivos** importam esse mock.
  Nenhum teste é capaz de detectar vazamento de permissão.
- **O único teste de RLS é vacuamente verdadeiro e aponta para produção.**
  `src/test/rls/feature_flags.test.ts` importa o cliente real (que lê o `.env` versionado,
  apontando ao projeto de produção), chama `signOut()` contra ele, e assere
  `expect(data?.length || 0).toBe(0)` — que **passa quando a rede falha**, porque `data` vira
  `null`. Nunca reprova por RLS quebrada.
- **Teste-espelho já divergente:** `src/test/regressions/cron-failure-notifications.test.ts:28-113`
  reimplementa a Edge Function e usa `.eq()` onde a produção usa `.like()`. Verde testando a si mesmo.
- **Um teste trava e impede a suíte de terminar.** Rodei os 114 arquivos **um a um**, com
  timeout de 90s cada, porque `npx vitest run` estourou 25 minutos duas vezes sem concluir.
  O culpado é `src/test/regressions/audit-log-reload-and-reset.test.tsx`, que nunca retorna —
  consistente com o `useEffect` de `AuditLogTab.tsx:78-88`, cuja dependência é um objeto
  recriado a cada render, chamando `setSearchParams` em laço.

**Resultado real da execução** (114 de 114 arquivos, individualmente):

| | |
|---|---:|
| Arquivos verdes | **112** |
| Arquivos vermelhos | **1** (`src/test/a11y/pages.test.tsx` — 2 falhas, 6 passes) |
| Arquivos travados | **1** (`audit-log-reload-and-reset.test.tsx`) |
| Testes passando | **1.077** |

### 5. 🟡 MÉDIO — Bypass de papel e dado fictício no Dashboard

- **Bypass de role:** `src/App.tsx:117` protege `/status` com `role="admin"`; `:119` monta
  **a mesma página** em `/realtime-status` **sem role**. Trocar a URL contorna a restrição.
- **Progresso de carreira inventado:** `src/hooks/useCareerProgress.ts:18-23` inicializa
  "Júnior II → Pleno I, 65%, 184 dias"; `:83` grava `progress: 45, // Fallback dinâmico para demo`
  **mesmo no ramo com registro real no banco**; `:90` mantém os mocks quando não há registro,
  com `loading:false`. O `EvolutionCard` do Dashboard exibe isso como se fosse dado do usuário.
- **`disabled` sem efeito:** `AdminIntegracoes.tsx:399` passa `disabled` a um `<a>` via `Slot`
  (`button.tsx:43-45`), onde é ignorado — e `ReportRunner.tsx:61-63` busca a definição só por
  `code`, **sem filtrar `is_active`**. Relatório desativado continua executável.
- **Meta diária divergente no Ponto:** quatro componentes fixam 480 min
  (`HoursBankCard.tsx:12`, `AnalyticsCard.tsx:23`, `AiInsightsCard.tsx:16`,
  `TeamAttendanceHeatmap.tsx:9`) enquanto outros três respeitam `config.workMinutesPerDay`.
  A mesma tela pode mostrar cards que se contradizem.

### 6. 🟡 MÉDIO — A documentação canônica afirma o que não existe

| Documento | Afirma | Realidade |
|---|---|---|
| `docs/rpcs.md:14,17,18` | `analyze_survey_sentiment`, `cleanup_old_data`, `get_diagnostics_summary` | **não existem** em nenhuma migration nem nos tipos gerados |
| `docs/rpcs.md` | dicionário de RPCs | lista 7 de **87** funções |
| `docs/architecture.md:63` | cron `analyze-hot-tables-weekly` mantém estatísticas | job **nunca foi agendado**; existe só dentro de um `COMMENT ON FUNCTION` |
| `docs/architecture.md:55` | índice `idx_survey_responses_created` | nome real é `_survey_created` |
| `docs/slo.md:22,28` | >70% de cobertura por build; 0 vulnerabilidades semanais | **nenhum gate** verifica: sem `thresholds` no vitest, sem `audit` em workflow |
| `README.md:10,19,163` | link do projeto | placeholder `REPLACE_WITH_PROJECT_ID` |

### 7. 🟠 ALTO — O bucket de arquivos em uso não tem uma única policy

Descoberto na verificação adversarial, depois de a auditoria principal ter fechado: **o Supabase
Storage nunca foi coberto**. Medindo agora:

- `src/components/configuracoes/ProfileTab.tsx:35-44` sobe avatar para o bucket **`avatars`**.
- **Nenhum bucket é declarado em migration** (`grep "storage.buckets|INSERT INTO storage"` → 0).
- As **10 policies de storage** que existem (`20260717115558_…:3-24`) protegem
  `candidate-resumes` e `organization-docs` — **buckets que nenhuma linha de código toca**.
- O bucket `avatars`, o único em uso, **não tem policy alguma** no repositório. E o caminho do
  arquivo é `${user.id}-${Math.random()}.${ext}` (`:33`), sem prefixo de pasta — então o padrão
  usual `foldername(name)[1] = auth.uid()` nem seria aplicável.
- Quatro dessas policies chamam `has_role`, o que estende o **risco crítico nº 1** ao Storage.

Isso também qualifica a afirmação de reconstrutibilidade: o esquema nasce do repositório, o
**Storage não**.

### 8. 🟠 ALTO — Três assinaturas realtime que nunca receberão evento

22 tabelas estão em `ALTER PUBLICATION supabase_realtime` (6 literais mais 16 publicadas dentro
de um bloco `DO $$ ... EXECUTE format` em `20260418163614:19-38`, invisível a grep literal).
O código de produção assina 23. As três que faltam:

| Tabela assinada | Assinada em | Publicada? |
|---|---|---|
| `time_entries` | `src/hooks/ponto/usePonto.ts` | ❌ |
| `training_reviews` | `src/hooks/useTrainings.ts` | ❌ |
| `notification_rate_limits` | `src/hooks/useCleanupDiagnostics.ts` | ❌ |

O canal sobe e reporta `SUBSCRIBED`; o evento simplesmente nunca chega. Falha silenciosa
clássica. **Corrige a classificação anterior**: Realtime não é ✅ TOTAL, é 🟨 PARCIAL.

### 9. 🟠 ALTO — 20 vulnerabilidades de dependência, 2 críticas

`npm audit --omit=dev` (executado por mim, nunca antes rodado nesta auditoria):
**20 vulnerabilidades — 2 críticas, 12 altas, 6 moderadas**, incluindo `react-router`, `dompurify`
e `ws`. O `docs/slo.md:28` fixa a meta de **0 vulnerabilidades críticas/altas**, medida semanal.
A meta não está só sem gate — está **violada hoje, por 14 críticas/altas**. **Correção desta
auditoria:** a medição original dizia que `npm audit fix` resolveria; **não resolve** —
reexecutado em 01/01/2027 o `fix` mexeu só no grafo de desenvolvimento e o runtime continuou em 20.
Todas as 20 exigem bump de major (`react-router`, `vitest`, `jsdom`, `zod`, `dompurify`).
Ver `docs/estado/12-lacunas-e-contradicoes.md`.

### 10. 🟢 BAIXO — Higiene

`.env` está versionado (`git ls-files .env` → presente; `.gitignore` só cobre `*.local`).
Decodifiquei a chave: `role: anon` — **pública por construção** num app Vite, então não é
vazamento. O custo real é indireto: é esse `.env` commitado que faz o teste de RLS apontar
para o projeto de produção durante o CI.

Também: 18 módulos sem consumidor algum (`useFeatureFlag.ts`, `src/schemas/index.ts`,
`NavLink.tsx`, `OKRProgressChart.tsx`, 14 componentes shadcn/ui gerados) e um `INSERT`
hardcoded concedendo `admin` a um UUID fixo (`20260419142059…:1`).

### 11. 🟡 MÉDIO — Achados menores da verificação adversarial

| Achado | Evidência | Por que importa |
|---|---|---|
| **Dois grafos de dependência divergentes** | `ci.yml:16` usa `bun install` (`bun.lock`, último commit **23/07**); `a11y.yml:18` e `regressions.yml:30` usam `npm ci` (`package-lock.json`, **16/08**). O `dependabot.yml` só cobre `npm` | Os PRs do Dependabot — que dominam o histórico recente — atualizam um lockfile que o job `build` **não lê**. Ele testa um grafo 24 dias defasado |
| **i18n montado e sem um único consumidor** | `I18nProvider` em `src/App.tsx:12,86`; `grep useI18n` fora do próprio hook devolve **só esse import**. Nenhum componente chama `t()`; há seed de idiomas, nenhum de `i18n_translations` | Duas consultas ao Supabase a cada boot cujo resultado ninguém lê. Classificação correta: 🟦 SUGERIDO |
| **`robots.txt` libera indexação total** | `public/robots.txt` — `User-agent: *` / `Allow: /`, com `Allow` explícito para Googlebot, Bingbot, Twitterbot e facebookexternalhit; `index.html` sem `<meta name="robots" content="noindex">` | Sistema interno de RH indexável, se o domínio for público |
| **CSP com `unsafe-inline` e sem `frame-ancestors`** | `index.html:27` | `script-src 'self' 'unsafe-inline'` neutraliza boa parte da proteção contra XSS; sem `frame-ancestors` não há defesa contra clickjacking por essa via |
| **`reports/*.json` defasados** | último commit em `reports/` foi **23/07**, 24 dias atrás; `protected-routes-report.json` declara `totalRoutes: 22` contra 28 casadas hoje | São artefatos gerados pelo job de regressão que não roda desde então |

---

## O que está bom

Não é um sistema frágil, e distorcer isso para parecer rigoroso seria desonesto.

- **O ambiente é reconstruível a partir do repositório — no esquema.** Cruzei o contrato
  gerado `src/integrations/supabase/types.ts` com as 164 migrations: **121 tabelas × 121
  `CREATE TABLE`**, interseção perfeita nos dois sentidos, zero drift. Funções: 70 no contrato
  × 87 nas migrations, e a diferença são **exatamente as 17 funções de trigger**, que por
  definição não entram no PostgREST. Nenhuma tabela órfã, nenhum `DROP TABLE`. Isso costuma
  ser o achado mais grave de uma auditoria; aqui é um ponto forte. **Ressalva:** vale para o
  esquema (tabelas, funções, views, enums) — **não para o Storage**, que não tem bucket algum
  versionado (risco nº 7).
- **RLS declarada em 121 de 121 tabelas (100%)**, 310 policies, e **99 statements
  `SECURITY DEFINER` — nenhum sem `SET search_path`**. É melhor que a média do mercado.
- **Nenhuma RPC fantasma no frontend.** As 49 RPCs chamadas (por `supabase.rpc` e pelo
  wrapper `typedRpc`) têm `CREATE FUNCTION` versionado. Cruzamento fechado.
- **Praticamente não há código morto no produto.** Zero componentes de negócio órfãos em
  74 arquivos; zero páginas órfãs em 119; 1 hook morto em 90. O que existe de órfão é periférico
  (biblioteca shadcn/ui gerada, um wrapper de `NavLink`, um gráfico de OKR).
- **O build de produção passa** (`vite build`, 26s), com aviso de chunk de 668 kB no entry —
  há code-splitting por rota (`App.tsx` usa `lazy`), não há splitting de vendor.
- **Praticamente não há dado fictício.** Fora de `useCareerProgress`, os `Math.random()` do
  código são legítimos (jitter de backoff em `realtime.ts:78`, nome de arquivo, largura de
  skeleton). Zero `TODO`/`FIXME` reais.
- **`tsc --noEmit` passa limpo** sob `strict: true` em ~84 mil linhas de TypeScript.
- **A suíte é grande e disciplinada onde é boa:** 114 arquivos, ~1.085 testes, e **nenhum**
  `describe.skip`/`it.skip`/`.only`, nenhum import quebrado, nenhum teste sem `expect`,
  nenhum arquivo fora do `include` do runner.
- Acessibilidade levada a sério de verdade (contrato `LiveAnnouncer`, suíte axe dedicada) —
  o problema é o gate estar vermelho, não a intenção.

---

## Inventário do que foi planejado ou sugerido

### Roadmap de Engajamento — `.lovable/plan.md` (Etapas A–H)

| Etapa | O que o plano promete | Estado medido |
|---|---|---|
| **A** — Pilares e fatores | Taxonomia `engagement_pillars`/`engagement_factors` + `get_engagement_scores` | ✅ **TOTAL** — migrations + `useEngagement.ts:140` + `PillarsTab` montado em `Clima.tsx:180` |
| **B** — Pesquisa contínua (pulso) | `pulse_programs`, `pulse_dispatches`, `get_pulse_trend`, aba de tendência | 🟨 **PARCIAL e reinterpretado** — virou atributo da pesquisa (`generate_pulse_occurrence`); as três entidades do plano têm **0 ocorrências** e não há aba de tendência |
| **C** — Construtor avançado | Drag-and-drop, tipos ricos, lógica condicional | 🟦 **só plano** — `src/components/clima/builder/` não existe |
| **D** — Comparação de grupos | `get_survey_group_comparison` com k-anonimato | 🟦 **só plano** — RPC inexistente |
| **E** — Planos de ação | `action_plans`, `action_plan_tasks` | 🟦 **só plano** — tabelas inexistentes |
| **F** — Canal de opiniões | `opinion_channel_messages` anônimo | 🟦 **só plano** — tabela inexistente |
| **G** — Camada de IA | Edge function `engagement-insights`, `ai_insights`, alertas preditivos, score de liderança | 🟦 **só plano** — função inexistente. O que existe de IA é outra coisa: `analyze-sentiment` e `ponto-insights` |
| **H** — Linguagem visual | Refino visual, paleta a definir | 🟦 **só plano** — o próprio documento diz que depende de decisão sua |

**Uma etapa de oito entregue, uma parcial, seis apenas planejadas.** A ordem de valor proposta
pelo plano era A → C → B → D → E → G → F → H; o que andou foi A e um pedaço de B.

### Integrações — sugeridas, planejadas e reais

| Integração | Onde está | Estado |
|---|---|---|
| **Supabase** (Postgres, Auth, Realtime, Edge) | núcleo do sistema | 🟨 **PARCIAL** — canais realtime sempre com `removeChannel` no cleanup, mas **3 assinaturas apontam para tabelas não publicadas** (risco nº 8) |
| **Lovable AI Gateway** (`ai.gateway.lovable.dev`) | `analyze-sentiment`, `ponto-insights` | ✅ **TOTAL** — validação de entrada, CORS, trata 429/402, sem `service_role` |
| **Resend** (`api.resend.com`) | `send-email` | ⬛ **MORTA** — nenhum chamador; opera com `service_role` **sem autorização própria** |
| **pg_cron + pg_net** | 5 jobs declarados | 🟨 **PARCIAL** — 3 chamam SQL local; os 2 que chamam Edge Function apontam para outro projeto e bateriam 401 |
| **API pública** (tokens Bearer) | `public-api`, `AdminIntegracoes.tsx` | 🟨 **PARCIAL** — emissão/revogação de token funcionam; `/employees` consulta coluna `profiles.user_id` **inexistente** e devolve `{"data":null}` com **status 200** |
| **Webhooks de saída** | tabelas + aba na UI | 🟦 **SUGERIDO** — `enqueue_webhook` não é chamada por nada e nada drena `webhook_deliveries` |
| **LGPD/GDPR** (exportar e excluir dados) | `gdpr-export-user-data`, `gdpr-delete-user` | ⬛ **MORTAS** — implementadas e corretas, sem nenhuma UI que as invoque |
| **OAuth externo (Google)** | `src/pages/Auth.tsx:45-60`, `src/integrations/lovable/index.ts:14` | ✅ **TOTAL** — botão "Entrar com Google" ligado a `lovable.auth.signInWithOAuth("google")`, com tratamento de erro. O wrapper também aceita `apple` e `microsoft`, mas só `google` tem UI |
| **SSO corporativo / SAML / LDAP** | — | **não existe** |
| **Supabase Storage** | `ProfileTab.tsx:35-44` (bucket `avatars`) | 🟨 **PARCIAL e sem policy** — ver risco nº 7 |

---

## O que esta auditoria não cobriu

Declarado, não escondido.

1. **O banco vivo.** A rede desta sessão bloqueia `smcbyapunlwwukpoixrj.supabase.co`
   (gateway responde 502 ao CONNECT). O único Supabase alcançável por MCP é de **outro
   sistema** — 360 tabelas de Departamento Pessoal em português, sem `evaluations`,
   `objectives`, `climate_surveys` nem `notifications`; conferi tabela a tabela. Usá-lo como
   runtime produziria uma auditoria inteiramente falsa. Logo: **nenhuma afirmação sobre
   tabela vazia, volume de dados, migration aplicada, ou drift real** entre repositório e banco.
2. **Execução de crons e Edge Functions.** Se rodaram, se falharam, com que frequência.
3. **Comportamento em navegador.** Nenhum teste E2E, nenhuma verificação visual.
4. **Segurança em profundidade.** As policies RLS foram inventariadas, não testadas contra
   tentativas de bypass.
5. `src/vite-env.d.ts` (1 linha de diretiva de tipos) ficou fora de todos os lotes.

**Confiabilidade da cobertura:** a recontagem cruzou os 401 arquivos citados nos 9 documentos
contra a árvore real do repositório. Só 2 citações não existem — e ambas são **provas
negativas** (agentes demonstrando que um barrel `index.ts` **não** existe). Nenhuma evidência
fabricada. Nenhum arquivo caiu entre dois escopos.

**Verificação adversarial da própria auditoria.** Depois de fechada, a auditoria foi submetida a
três verificadores encarregados de **refutá-la**, não de confirmá-la. Resultados em
[doc 10](docs/estado/10-verificacao-codigo-morto.md), [doc 11](docs/estado/11-verificacao-banco.md)
e [doc 12](docs/estado/12-lacunas-e-contradicoes.md). O que isso derrubou já está incorporado
acima. Um resultado merece destaque, porque é o erro mais perigoso que uma auditoria pode
cometer:

> **Não existe lista de código SQL morto neste sistema.** Uma leitura intermediária apontou "38
> funções declaradas e nunca chamadas pelo frontend". O número está certo e é inofensivo enquanto
> lido como "não chamadas **pelo frontend**" — mas seria desastroso como lista de remoção: **32
> das 38 estão vivas**, por trigger, policy, cron ou Edge Function. `has_role` sozinha é
> referenciada em **170 linhas de `CREATE POLICY`/`USING`**. Apagá-las derrubaria a RLS do
> sistema inteiro. Só 5 são comprovadamente inalcançáveis.

Também foi corrigido o método de detecção de órfãos em `src/components/ui/`: o teste original
usava **um símbolo por arquivo** (testando `Sidebar` num arquivo com 24 exports) e excluía a
própria pasta `ui/` do grep. Refeito com 110 símbolos e sem a exclusão, a conclusão se manteve —
mas o método, como estava documentado, produziria falso-positivo numa próxima rodada.

**Correções aplicadas durante a auditoria** (registradas em voz alta, como o método exige):
meu primeiro cruzamento de RPCs contou 37 chamadas porque meu regex só via `supabase.rpc(` e
ignorava o wrapper `typedRpc()` — o número correto é 49. E o enquadramento inicial do JWT nas
migrations como "segredo hardcoded" foi rebaixado após eu decodificar o payload: é chave
`anon`, pública por construção.

---

## Próximos passos

### Barato e seguro — posso fazer sozinho, sem tocar em produção

1. **Consertar o gate de datas do CI** (`regressions.yml:36`): acrescentar
   `dates-timezone-shift.test.ts` ao `EXCLUDE`, ou restringir o padrão a linhas que não sejam
   comentário. Destrava a suíte de regressão inteira, que hoje nunca roda.
2. **Zerar os 35 erros de lint** e as 2 violações de axe, devolvendo `ci.yml` e `a11y.yml` ao verde.
3. **Fechar o bypass de papel**: `role="admin"` na rota `/realtime-status` (`App.tsx:119`) — ou
   remover a rota duplicada.
4. **Remover o dado fictício de carreira** (`useCareerProgress.ts:18-23,83,90`): exibir estado
   vazio quando não há trilha, em vez de "Júnior II, 65%".
5. **Corrigir `is_active` no ReportRunner** (`ReportRunner.tsx:61-63`) — a validação real, já
   que o `disabled` do botão é inoperante por construção.
6. **Unificar a meta diária do Ponto** nos quatro componentes que a fixam em 480 min.
7. **Sincronizar a documentação**: reescrever `docs/rpcs.md` a partir das migrations, corrigir
   os dois erros de `docs/architecture.md`, e marcar os SLOs de `docs/slo.md` como aspiracionais
   enquanto não houver gate.
8. **Corrigir `public-api`**: `profiles.user_id` → `profiles.id`, e checar o erro do PostgREST
   antes de responder 200.
9. **Tirar `.env` do versionamento** e apontar o teste de RLS para um projeto de teste — ou
   removê-lo, já que hoje ele passa por acidente.
10. **`npm audit fix`** — resolve as 18 vulnerabilidades (2 críticas, 14 altas) segundo o próprio
    relatório do npm. Verificar a suíte depois, já que `react-router` está entre os pacotes.
11. **Corrigir a lógica de autorização de `notify-sensitive-action-bursts`** (`:59-74`): trocar a
    sonda "HTTP 200 = service_role" por comparação direta de segredo. Enquanto a função não tem
    cron, o risco é contido — mas o conserto é de poucas linhas.

### Exige decisão sua — toca produção ou muda escopo

1. **Testar o `REVOKE` de `has_role` no banco vivo** (uma consulta de leitura basta). O
   resultado decide entre "o repositório não reconstrói o banco" e "há telas quebradas em
   produção" — e os dois consertos são diferentes. **É o item nº 1 da lista inteira.**
2. **Decidir o destino da camada de automação:** reagendar os crons apontando para o projeto
   correto e com `x-cron-secret`/`SERVICE_ROLE_KEY`, ou assumir que notificação automática não
   faz parte do produto hoje e remover as sete funções mortas. O estado atual — código
   presente, nada executando — é o pior dos dois mundos.
3. **`send-email` e `ponto-reminders` operam com `service_role` sem autorização própria.**
   Enquanto não houver chamador, o risco é latente; se forem ligadas como estão, deixa de ser.
4. **LGPD:** `gdpr-export-user-data` e `gdpr-delete-user` estão implementadas e sem UI. Expor
   ou remover é decisão de conformidade, não técnica.
5. **Retomar ou arquivar as Etapas C–H** do roadmap de engajamento. Seis etapas planejadas há
   meses, com o plano ainda versionado em `.lovable/plan.md`.
6. **Criar policy para o bucket `avatars`** e versionar os buckets em migration. Hoje o único
   bucket em uso não tem regra de acesso declarada no repositório, e as policies existentes
   protegem buckets que ninguém usa. Exige migration, logo é decisão sua.
7. **Publicar `time_entries`, `training_reviews` e `notification_rate_limits`** em
   `supabase_realtime`, ou remover as três assinaturas do código. Também exige migration.
