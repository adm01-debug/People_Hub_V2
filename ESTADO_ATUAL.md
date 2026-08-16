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
é mais informativa que o total.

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
| `notify-compensation-alerts` | **nunca agendada** — nenhum `cron.schedule` a referencia |
| `notify-cron-failures` | **nunca agendada** (o nome do job só existe em fixture de teste) |
| `notify-sensitive-action-bursts` | **nunca agendada** |
| `ponto-reminders` | comentário diz "via pg_cron a cada 5 min"; **nenhum `cron.schedule` existe** |
| `send-email` (Resend) | **nenhum chamador** em todo o repositório |
| Webhooks | `enqueue_webhook` **não é chamada por nada**; **nada drena** `webhook_deliveries` |

Confirmei o JWT embutido nas migrations decodificando o payload: `{"ref":"ylwiaaelvwkdaocpojke",
"role":"anon"}`. **Não é vazamento de `service_role`** — chave `anon` é pública por construção.
O defeito é o alvo errado somado à autorização incompatível.

Efeito prático: **nenhuma notificação automática do sistema é entregue.** Prazo de treinamento,
lembrete de 1:1, alerta de banco de horas, alerta de falha de cron, rajada de ação sensível,
lembrete de bater ponto — nada dispara. E falha em silêncio: como ninguém recebe erro, nada
disso vira chamado.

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

### 7. 🟢 BAIXO — Higiene

`.env` está versionado (`git ls-files .env` → presente; `.gitignore` só cobre `*.local`).
Decodifiquei a chave: `role: anon` — **pública por construção** num app Vite, então não é
vazamento. O custo real é indireto: é esse `.env` commitado que faz o teste de RLS apontar
para o projeto de produção durante o CI.

Também: 9 módulos sem consumidor algum (`useFeatureFlag.ts`, `src/schemas/index.ts`,
`NavLink.tsx`, `OKRProgressChart.tsx`, 14 componentes shadcn/ui gerados) e um `INSERT`
hardcoded concedendo `admin` a um UUID fixo (`20260419142059…:1`).

---

## O que está bom

Não é um sistema frágil, e distorcer isso para parecer rigoroso seria desonesto.

- **O ambiente é reconstruível a partir do repositório — no esquema.** Cruzei o contrato
  gerado `src/integrations/supabase/types.ts` com as 164 migrations: **121 tabelas × 121
  `CREATE TABLE`**, interseção perfeita nos dois sentidos, zero drift. Funções: 70 no contrato
  × 87 nas migrations, e a diferença são **exatamente as 17 funções de trigger**, que por
  definição não entram no PostgREST. Nenhuma tabela órfã, nenhum `DROP TABLE`. Isso costuma
  ser o achado mais grave de uma auditoria; aqui é um ponto forte.
- **RLS declarada em 121 de 121 tabelas (100%)**, 310 policies, e **99 statements
  `SECURITY DEFINER` — nenhum sem `SET search_path`**. É melhor que a média do mercado.
- **Nenhuma RPC fantasma no frontend.** As 49 RPCs chamadas (por `supabase.rpc` e pelo
  wrapper `typedRpc`) têm `CREATE FUNCTION` versionado. Cruzamento fechado.
- **Praticamente não há código morto no produto.** Zero componentes de negócio órfãos em
  74 arquivos; zero páginas órfãs em 119; 1 hook morto em 90.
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
| **Supabase** (Postgres, Auth, Realtime, Storage, Edge) | núcleo do sistema | ✅ **TOTAL** — 13 canais realtime, todos com `removeChannel` no cleanup |
| **Lovable AI Gateway** (`ai.gateway.lovable.dev`) | `analyze-sentiment`, `ponto-insights` | ✅ **TOTAL** — validação de entrada, CORS, trata 429/402, sem `service_role` |
| **Resend** (`api.resend.com`) | `send-email` | ⬛ **MORTA** — nenhum chamador; opera com `service_role` **sem autorização própria** |
| **pg_cron + pg_net** | 5 jobs declarados | 🟨 **PARCIAL** — 3 chamam SQL local; os 2 que chamam Edge Function apontam para outro projeto e bateriam 401 |
| **API pública** (tokens Bearer) | `public-api`, `AdminIntegracoes.tsx` | 🟨 **PARCIAL** — emissão/revogação de token funcionam; `/employees` consulta coluna `profiles.user_id` **inexistente** e devolve `{"data":null}` com **status 200** |
| **Webhooks de saída** | tabelas + aba na UI | 🟦 **SUGERIDO** — `enqueue_webhook` não é chamada por nada e nada drena `webhook_deliveries` |
| **LGPD/GDPR** (exportar e excluir dados) | `gdpr-export-user-data`, `gdpr-delete-user` | ⬛ **MORTAS** — implementadas e corretas, sem nenhuma UI que as invoque |
| **SSO / SAML / OAuth externo** | — | **não existe.** Registro para evitar falso positivo: `grep sso` devolve 241 ocorrências, todas substring de palavras em português (a**sso**ciado, proce**sso**) |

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
