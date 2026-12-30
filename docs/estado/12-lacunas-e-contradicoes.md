# 12 — Lacunas e contradições da auditoria

> **Objeto auditado:** não é o sistema — é a **auditoria** (`ESTADO_ATUAL.md` + `docs/estado/01..09`).
> Duas perguntas: **o que ela não olhou** e **onde ela se contradiz**.
> Método: para cada superfície, primeiro `grep` nos 10 documentos para saber se foi coberta;
> só depois medição própria no código, com evidência `arquivo:linha`. Repositório em
> `/home/user/people-hub-v2`, commit `14ef1b9`.
> **Nada foi alterado.** Somente leitura + `npm audit` + inspeção do `dist/` já existente.

> **Atualização de estado — 01/01/2027.** Esta auditoria é um **retrato histórico** (commit
> `14ef1b9`) e fica preservada como está abaixo. A tabela registra o que já foi corrigido
> depois dela; onde houver divergência, **vale o código**, não este documento.
>
> | Lacuna | Estado hoje | Onde |
> |---|---|---|
> | 1 — bucket `avatars` sem policy, caminho sem isolamento por usuário | **Resolvida.** Migration cria o bucket (público p/ leitura, 2 MB, `image/*`) com policies de INSERT/UPDATE restritas à pasta `<uid>/`, DELETE do dono ou admin; `ProfileTab.tsx` passou a gravar em `<uid>/<uuid>.<ext>`. | PR #66 (`216dfa0c`) — **regra 8, aguarda o dono** |
> | 3 — `time_entries`/`training_reviews` fora do `ALTER PUBLICATION` | **Falso alarme.** As duas tabelas já estão publicadas em `supabase/migrations/20260418163614_….sql:23-32`; conferido no `pg_publication_tables`. | — |
> | 4 — `robots.txt` liberando indexação; `index.html` sem noindex | **Resolvida.** `robots.txt` virou `Disallow: /`; `index.html` ganhou `<meta name="robots" content="noindex, nofollow">` e `lang="pt-BR"`. | PR #65 (`3d9d1657`) |
> | 5 — CSP sem `object-src`/`base-uri`/`form-action` | **Resolvida** na mesma CSP. `frame-ancestors` **não pode** ir no `<meta>` (só por header) — pendência registrada, depende do host de deploy. | PR #65 |
> | 8 — bundle sem splitting de vendor (entry de 668 KB) | **Resolvida.** `manualChunks` no `vite.config.ts` + `jspdf` virou import dinâmico + lazy nos 3 gráficos pesados. Entry: **696 kB → 192,8 kB (−72%)**. | PR #65 |
> | 7 — `npm audit` (SLO de zero críticas/altas violado) | **Não resolvida — e mais grave que a medição original.** `npm audit --omit=dev` hoje: **20 vulnerabilidades (2 críticas, 12 altas, 6 moderadas)**, contra 18 antes. `npm audit fix` não move uma única delas: todas exigem bump de major (`react-router`, `vitest`, `jsdom`, `zod`, `dompurify`) e mudam o contrato das libs — não cabe em PR de hardening. Fica como dívida declarada, com o SLO de `docs/slo.md` corrigido para o estado real. | pendente |
> | 10 — três lockfiles, CI usando `bun`, `tsc` no-op | **Resolvida.** `ci.yml` migrado para npm com `npm run typecheck` (`tsc -b --force`, o mesmo comando do ratchet); `bun.lock`/`bun.lockb` removidos — `package-lock.json` passa a ser o único grafo. | PR #67 (`9b56128b`) — **regra 8, aguarda o dono** |
> | 10 (b) — `tsconfig.strict.json` órfão | **Confirmado redundante.** `tsconfig.app.json:25` já traz `strict: true`; nenhum script ou workflow o invoca. Remover de uma vez é churn sem ganho — fica registrado aqui como dívida de documentação. | — |
> | Item de código morto correlato | `OKRProgressChart` tinha dados fixos e **nenhum consumidor**. Passou a receber props e está ligado em `/metas` com os objetivos reais agrupados por período. | PR #67 (`aa49b1b8`) |
>
> **Segunda rodada (01/01/2027) — dependências externas e higiene de UI:**

- **SLO de segurança** (`docs/slo.md` §4): reescrito para o estado real — 20 vulnerabilidades
  (2 críticas, 12 altas, 6 moderadas), meta violada, sem gate de audit em nenhum workflow.
- **`ESTADO_ATUAL.md` §9**: número corrigido de 18 para 20, e a afirmação de que
  `npm audit fix` resolve foi **retirada** — reexecutado, ele não move nenhuma das 20 de runtime.
- **`docs/estado/07` Achado 2**: deixa de pedir rotação da chave `anon` (pública por construção,
  já no `.env` versionado). O achado real é o cron apontando para `ylwiaaelvwkdaocpojke`
  (projeto alheio; o correto é `smcbyapunlwwukpoixrj`, em `config.toml:1` e `.env:3`) e o `Bearer`
  `anon` onde a função exige `SERVICE_ROLE_KEY`/`x-cron-secret` (`index.ts:135-144`) → 401.
  **Continua aberto:** exige migration (regra 8).
- **`docs/agentes/vercel-deploy.md`**: registra que o projeto está **pausado por contenção de
  gastos** — não há deploy automático; verificação em produção fica pendente até a
  reativação.
- **`src/components/ui/chart.tsx`**: `grep` confirma **zero** importadores. Não é trabalho perdido
  — é o wrapper shadcn que veio com o projeto e cujos componentes (`ChartContainer`,
  `ChartTooltip`, `ChartLegend`) não são usados; as páginas montam `recharts` direto. Mantido
  (não apagar trabalho de terceiro) e sem efeito no bundle: o Rollup descarta o módulo morto.

**Contradições da Parte 2 — veredito final:** `ESTADO_ATUAL.md` estava certo sobre OAuth
> (Google ativo em `src/pages/Auth.tsx:46-59`) e sobre a chave `anon` não precisar de rotação;
> `07:437-443` deve ser lido com essa correção. As demais seis "contradições" eram escopos
> diferentes, como o próprio documento concluiu.

---

## Resumo

| | |
|---|---:|
| Superfícies investigadas | 10 |
| **Lacunas reais** (nenhum dos 10 documentos olhou) | **5** — sendo **2 graves** |
| Superfícies cobertas de forma incompleta | 2 |
| Superfícies já bem cobertas (não são lacunas) | 3 |
| **Contradições entre documentos** | **10 examinadas → 4 reais, 6 falsos positivos** |
| **Erros de aritmética em `ESTADO_ATUAL.md`** | **1** (mais 2 herdados/internos nos documentos de detalhe) |

**As duas lacunas graves:**

1. **Supabase Storage nunca foi auditado como superfície.** Nenhum bucket é declarado no
   repositório (`INSERT INTO storage.buckets` → **0 ocorrências**), o frontend faz upload para um
   bucket `avatars` que **não tem uma única policy**, e as 8 policies que existem protegem dois
   buckets que **nenhuma linha de código toca**. Isso derruba parcialmente a afirmação
   "o ambiente é reconstruível a partir do repositório" (`ESTADO_ATUAL.md:220`).
2. **Duas tabelas assinadas em realtime nunca foram publicadas.** `time_entries` (Ponto) e
   `training_reviews` (Treinamentos) são assinadas pelo código mas não constam de
   `ALTER PUBLICATION supabase_realtime`. Feature morta em silêncio — exatamente a categoria de
   defeito que a auditoria se propôs a caçar, e ela classificou Realtime como ✅ **TOTAL**.

**Sobre a aritmética:** a tabela "Contagem por classificação" e a tabela por dimensão de
`ESTADO_ATUAL.md` foram recontadas **célula por célula** contra os 7 documentos-fonte.
**Todas as 28 células batem.** O único erro numérico do documento executivo está fora dessas
tabelas (seção "Higiene", linha 210: diz 9, são 18).

---

## Parte 1 — Superfícies não cobertas

| Superfície | A auditoria cobriu? | O que encontrei (arquivo:linha) | Gravidade |
|---|---|---|---|
| **1. Supabase Storage** | ❌ **Lacuna real.** Duas menções tangenciais que nunca se cruzaram: `07:245` cita "8 policies (buckets `orgdocs` e `resumes`)" e `05:392` cita o upload de avatar **apenas** como uso de `Math.random()` para nome de arquivo. Nenhum documento perguntou *quais* buckets existem, *quem* escreve neles, ou *se* estão declarados. | **(a) Nenhum bucket é declarado no repositório.** `grep -rn "storage.buckets\|INSERT INTO storage" supabase/` → **0 resultados**. As 8 policies de `supabase/migrations/20260717115558_3c9363f8-….sql:3-24` presumem buckets criados fora do versionamento. **(b) O bucket que o produto realmente usa não tem policy alguma:** `src/components/configuracoes/ProfileTab.tsx:36` faz `.storage.from('avatars').upload(...)` e `:42` `getPublicUrl` — `grep -rn "avatars" supabase/migrations/` → **0**. **(c) Sem isolamento por usuário possível:** o caminho é `` `${user.id}-${Math.random()}.${fileExt}` `` (`ProfileTab.tsx:33`) — sem prefixo de pasta, então o padrão `(storage.foldername(name))[1] = auth.uid()::text` usado nas outras policies (`…115558:18,20`) **não é aplicável** a `avatars`. **(d) As 8 policies existentes são letra morta:** protegem `organization-docs` (`…115558:4,6,8,11`) e `candidate-resumes` (`…115558:15,18,20,23`); `grep -rn "organization-docs\|candidate-resumes" src/ supabase/functions/` → **0 resultados**. **(e) O achado CRÍTICO nº 1 da auditoria também atinge o Storage** e ninguém notou: 4 das 8 policies chamam `has_role(auth.uid(),'admin')` (`…115558:6,8,11,16,24`) — a mesma função cujo `EXECUTE` é revogado em `20260723153721_…:3`. | 🔴 **ALTA** — superfície de segurança inteira fora do escopo + reconstrutibilidade parcialmente falsa |
| **2. Configuração de Auth** | 🟡 **Coberta pela metade.** `07:289-295` registra corretamente que `supabase/config.toml` só declara `project_id` e que não há bloco `[auth]` (`NAO_VERIFICADO`). `01:30` classifica a tela `/auth` como ✅. Mas **nenhum documento avaliou o endurecimento de autenticação como superfície**. | **As tabelas sugeridas não existem:** `grep -rn "password_policies\|user_mfa\|login_attempts\|webauthn"` em `supabase/migrations/`, `src/` e `src/integrations/supabase/types.ts` → **0 resultados nos três**. Logo não há tabela órfã aqui — há **ausência total** da capacidade. **A política de senha é só de UI:** `src/pages/Auth.tsx:16` — `z.string().min(8).max(72)`, validada no cliente (`:75`, `:108`); o mínimo real é o do Supabase Auth, que está fora do repositório. **MFA não existe** em lugar nenhum (0 ocorrências). Não há tabela nem contador de tentativas de login. | 🟡 **MÉDIA** — não é defeito, é capacidade inexistente nunca registrada como tal |
| **3. Publicação Realtime** | ❌ **Lacuna real.** `02:285-305` inventaria os 13 canais e as tabelas escutadas; `ESTADO_ATUAL.md:266` conclui ✅ **TOTAL**. **Nenhum documento cruzou a lista de tabelas assinadas com `ALTER PUBLICATION`.** | **Publicadas: 20 tabelas.** 16 pelo bloco `DO $$` de `supabase/migrations/20260418163614_e4250d68-….sql:23-32`, mais `feedbacks`/`feedback_reactions` (`20260418122836_e1693280-….sql:3-4`), `user_pinned_searches` (`20260422141246_f964696e-….sql:96`) e `user_view_preferences` (`20260422190706_df8d419c-….sql:73`). **Assinadas pelo código: 22 tabelas distintas.** **Divergência de 2, ambas mortas em silêncio:** `time_entries` — assinada em `src/hooks/ponto/usePonto.ts:83` (canal `ponto-rt-*`, filtro `user_id=eq.`) — e `training_reviews` — assinada em `src/hooks/useTrainings.ts:169` (canal `trainings-rt-*`). Nenhuma das duas aparece em nenhum `ALTER PUBLICATION` do repositório (verificado: `grep -rn "ALTER PUBLICATION" supabase/migrations/` devolve exatamente 5 linhas, todas listadas acima). Efeito: `subscribe()` retorna `SUBSCRIBED`, o canal fica verde no painel de status, e **nenhum evento chega jamais** — a marcação de ponto de outro dispositivo não atualiza a tela, e a avaliação de treinamento não aparece sem F5. As 8 tabelas de `REALTIME_TABLES` (`src/hooks/useDashboard.ts:365-374`) estão todas publicadas — o Dashboard está correto. | 🔴 **ALTA** — feature silenciosamente morta, e classificada ✅ TOTAL pelo documento executivo |
| **4. `public/`** | ❌ **Lacuna real.** `grep -rni "public/\|manifest\|service worker\|PWA\|robots"` nos 10 documentos → **0 resultados**. O diretório nunca foi aberto. | Três arquivos: `public/favicon.ico` (20 KB), `public/placeholder.svg` (3,2 KB), `public/robots.txt` (160 B). **Não há PWA:** sem `manifest.json`, sem `manifest.webmanifest`, sem ícones além do favicon. **Não há service worker:** `grep -rn "serviceWorker\|workbox\|manifest.json" src/ index.html vite.config.ts` → **0 resultados** — logo a pergunta "quem registra o SW" é vazia: não existe SW para registrar. **`robots.txt` libera indexação total** de um sistema interno de RH: `User-agent: *` / `Allow: /`, mais quatro `Allow: /` explícitos para Googlebot, Bingbot, Twitterbot e facebookexternalhit; e `index.html` não tem `<meta name="robots" content="noindex">`. `placeholder.svg` é artefato de scaffolding sem referência em `src/` nem em `index.html`. | 🟢 **BAIXA** (o `robots.txt` é 🟡 MÉDIA se o domínio for público) |
| **5. `index.html`** | ✅ **Coberta.** `06:294` descreve linha a linha: CSP em `<meta http-equiv>` (l.27), script inline de pré-hidratação (l.28-53), `og:image`/`twitter:image` apontando para bucket de sandbox Lovable em `pub-…r2.dev`, `twitter:site` `@Lovable`, `lang="en"` num produto PT-BR. `06:381-382` repete os dois últimos como divergência. | Confirmei tudo. **Acréscimo que o documento não fez:** a CSP é citada mas nunca **avaliada**. Ela permite `script-src 'self' 'unsafe-inline'` (o que neutraliza boa parte da proteção contra XSS, e é necessário justamente por causa do script inline das linhas 28-53), e **omite** `frame-ancestors`, `object-src`, `base-uri` e `form-action` — sem `frame-ancestors` não há proteção contra clickjacking por essa via. | 🟢 **BAIXA** — não é lacuna; é cobertura descritiva sem avaliação |
| **6. Internacionalização** | ✅ **Coberta — duas vezes, com classificações diferentes.** `02:68` (🟨) e `05:61` (🟦), mais `02:348-349` com a prova de grep. Vai para a Parte 2 como contradição. | Reconfirmei e acrescentei o que falta: **1 idioma de fato.** A infraestrutura é real — 2 tabelas (`i18n_languages` e `i18n_translations`, `supabase/migrations/20260717105218_89697e38-….sql:183,216`), provider montado em `src/App.tsx:86`, `t()` com interpolação `{{var}}` (`src/hooks/useI18n.tsx:19-24,72-80`), `document.documentElement.lang` sincronizado (`:68-70`). **E zero consumo:** `grep -rn "useI18n\|useTranslation\|I18nProvider" src/` devolve **8 linhas, todas dentro de `useI18n.tsx` e do import/montagem em `App.tsx:12,86,130`** — nenhum componente chama `t()`. **Zero strings traduzidas:** o único seed é de `i18n_languages` (`…105218:251,255`, per `07:517`); não há seed de `i18n_translations`. Custo corrente: 2 consultas ao Supabase a cada boot (`useI18n.tsx:40,54`) cujo resultado ninguém lê. | 🟢 **BAIXA** — coberto; a divergência de classificação é o achado |
| **7. `dependabot.yml` + segurança de dependências** | 🟡 **Coberta pela metade.** `08:145` audita o `dependabot.yml` (weekly, npm + github-actions, **não cobre bun**, que é o gerenciador de `ci.yml:16`). `08:240` registra que `docs/slo.md:28` promete "0 vulnerabilidades críticas/altas" e que **não há passo de audit em workflow nenhum**. Mas **ninguém rodou o audit** — a auditoria mediu a ausência do gate, não o estado real. | Executei `npm audit --omit=dev`: **18 vulnerabilidades — 2 críticas, 14 altas, 2 moderadas.** As de maior alcance no bundle de produção: `@remix-run/router <=1.23.2` / `react-router` / `react-router-dom` — **XSS via open redirect** (GHSA-2w69-qvjg-hvjx) e redirect de mesma origem com `//` reinterpretado como protocol-relative (GHSA-2j2x-hqr9-3h42), **severidade alta**; `dompurify <=3.4.12` com 13 avisos de bypass de sanitização (moderada); `brace-expansion` (DoS, alta); `ws 8.0.0-8.20.1` (divulgação de memória + DoS, alta); `vitest <3.2.6` (leitura/execução arbitrária de arquivo pela UI, **crítica**). `npm audit fix` está disponível para todas. **O SLO de `docs/slo.md:28` não está só sem gate — está violado hoje, por 16 itens críticos/altos.** | 🟠 **ALTA** — número novo, mensurável, que contradiz um SLO publicado |
| **8. Bundle e performance** | ❌ **Lacuna real.** `grep -rni "chunk\|bundle\|code-split"` nos 10 documentos: as únicas ocorrências de "bundle" são `06:246` (variáveis `VITE_` são embutidas no bundle) e `06:287` (`moduleResolution: "bundler"`). **Ninguém mediu o build.** | **Code-splitting por rota é real:** 32 `lazy(() => import(...))` em `src/App.tsx:20-51` (contagem própria: `grep -c "lazy(" src/App.tsx` → 32), materializados em mais de 100 chunks no `dist/assets/`. **O que não existe é splitting de vendor:** `vite.config.ts` (16 linhas, lido integralmente) **não tem bloco `build`** — nem `rollupOptions.manualChunks`, nem `chunkSizeWarningLimit`. Cinco maiores artefatos do `dist/` atual: `index-DY9h4CXx.js` **668 KB**, `jspdf.es.min-*.js` **408 KB**, `generateCategoricalChart-*.js` (recharts) **360 KB**, `AppLayout-*.js` **228 KB**, `html2canvas.esm-*.js` **200 KB**. Os 668 KB do entry são baixados em **toda** primeira visita, antes de qualquer rota. `jspdf` + `html2canvas` somam **608 KB** para exportação de PDF. Não há orçamento de bundle, nem gate de tamanho em `.github/workflows/`, nem menção em `docs/slo.md`. | 🟡 **MÉDIA** — dívida de performance real, nunca registrada |
| **9. `reports/*.json`** | ✅ **Bem coberta.** `08:269-281` mede arquivo por arquivo: `protected-routes-report.json` declara `totalRoutes: 22` contra 28 rotas casadas hoje (6 faltando, nomeadas); `stderr-warnings-report.json` com `~4 meses` de defasagem e `totalLinesScanned: 23`; `vitest-routes-smoke.json` é o único ainda fiel (75/75). | Confirmei a defasagem por data: `git log -1 --format=%ad -- reports/` → **Thu Jul 23 15:36:37 2026**; último commit do repositório → **Sun Aug 16 21:09:29 2026**. **24 dias de defasagem**, e o `stderr-warnings` vem de abril. O documento 08 acertou; acrescento só o número de dias, que ele não deu. | ✅ **Sem lacuna** |
| **10. Outras superfícies fora de escopo** | ❌ **Lacunas reais menores.** | **(a) Três lockfiles para dois gerenciadores:** `bun.lock` (194 KB), `bun.lockb` (198 KB) e `package-lock.json` (364 KB) convivem na raiz. `08:145` notou que `bun.lock` está congelado em 2026-07-23 enquanto `package-lock.json` foi atualizado em 2026-08-16, mas ninguém registrou que **o repositório tem dois grafos de dependência divergentes**, e que o CI (`ci.yml:16`) resolve pelo `bun` — ou seja, os PRs do Dependabot atualizam um lockfile que o CI não usa. **(b) `tsconfig.strict.json` órfão** — coberto por `06:289,377-378` e `08:244`, mas vale reter: existe, promete ser baseline (`docs/onboarding.md:19`) e **nenhum script ou workflow o invoca**. **(c) `dist/` está corretamente fora do Git** (`.gitignore:dist`, `git ls-files dist` → vazio) — registro para fechar a dúvida. | 🟢 **BAIXA** |

---

## Parte 2 — Contradições entre documentos

Dez afirmações confrontadas. **Quatro são conflitos reais**; seis são recortes diferentes que
*parecem* conflito e precisam ser desarmados para não virarem retrabalho.

| Afirmação A (doc:seção) | Afirmação B (doc:seção) | É conflito real? | Valor correto |
|---|---|---|---|
| `ESTADO_ATUAL.md:273` (Integrações) — **"SSO / SAML / OAuth externo: não existe."** Com nota metodológica de que `grep sso` só devolve substrings em português | `01:30` — `/auth` usa **`lovable.auth.signInWithOAuth`** (`src/pages/Auth.tsx:49`), classificado ✅, "OAuth Google". E `06:272-275` — `src/integrations/lovable/index.ts:14` expõe `signInWithOAuth` para **`"google" \| "apple" \| "microsoft"`** via `@lovable.dev/cloud-auth-js` | ✅ **SIM — conflito real e grave.** Verifiquei no código: `src/pages/Auth.tsx:46-59` (`handleGoogleSignIn`) e `src/integrations/lovable/index.ts:12-20`. O botão de login com Google **existe e está ligado**. A nota metodológica de `ESTADO_ATUAL.md:273` explica só por que `grep sso` foi descartado — e o autor concluiu do grep errado. | **OAuth externo EXISTE** (Google, ativo na tela de login; Apple e Microsoft suportados pelo wrapper e não usados na UI). O que **não** existe é **SSO/SAML corporativo**. Correção adicional: a tabela "Integrações" de `ESTADO_ATUAL.md:264-273` **omite inteiramente** o **Lovable Cloud Auth** como integração — é a terceira dependência Lovable do sistema (junto do AI Gateway e do `lovable-tagger` de `vite.config.ts:4`) e não aparece em nenhuma linha da tabela |
| `02:68` classifica `useI18n.tsx` como **🟨 IMPLEMENTADO_PARCIAL** (na dimensão "90 hooks") | `05:61` classifica **a mesma unidade** como **🟦 SUGERIDO** (na dimensão "18 capacidades") | ✅ **SIM — conflito real de classificação**, com efeito na contagem: o mesmo objeto é contado **duas vezes** dentro dos 296, em **colunas diferentes** (1 em 🟨 e 1 em 🟦). Isso significa que **um terço da coluna 🟦 inteira (1 de 3) é uma duplicata mal classificada.** | **🟦 SUGERIDO_OU_INICIADO** é o correto e a evidência é dos próprios documentos: `t()` tem **zero** call sites, não há seed de `i18n_translations`, e toda a copy é literal PT-BR (`05:402-407`). "Parcial" implicaria que parte da UI está traduzida — nenhuma está. Efeito na contagem: 🟨 45 → 44, 🟦 3 → 3, denominador 296 → 295 (removendo a duplicata) |
| `07:437-443` (Achado 2, **CRÍTICO**) — o JWT nos crons é **"Segredo hardcoded"**; "a chave anon está no histórico Git e **precisa de rotação**" | `ESTADO_ATUAL.md:116-118` e `:299-302` — "Confirmei o JWT decodificando o payload… **Não é vazamento de `service_role`** — chave `anon` é pública por construção", e registra o rebaixamento como correção aplicada durante a auditoria | ✅ **SIM — conflito real não reconciliado.** `ESTADO_ATUAL.md` corrigiu o enquadramento, mas **o documento 07 nunca foi atualizado** e continua pedindo rotação de chave como item CRÍTICO. Quem ler `07` isoladamente (é o documento de referência do banco) abre uma tarefa de rotação desnecessária e de alto atrito | **`ESTADO_ATUAL.md` está certo.** A chave `anon` é pública por construção num app Vite — ela já está no `.env` versionado e embutida no bundle. O defeito real dos crons é **project ref divergente** (`ylwiaaelvwkdaocpojke` vs `smcbyapunlwwukpoixrj` do `config.toml`) **somado a autorização incompatível** (`anon` onde a função exige `SERVICE_ROLE_KEY`) — que é como `08` e `ESTADO_ATUAL.md:2` o descrevem. `07:437-443` deve ser reescrito |
| `08` (tabela A) — `notify-sensitive-action-bursts` tem chamador **"Nenhum"** mas é classificada **🟨 PARCIAL** | `08` (mesma tabela) — as outras 6 funções sem chamador (`gdpr-delete-user`, `gdpr-export-user-data`, `notify-compensation-alerts`, `notify-cron-failures`, `ponto-reminders`, `send-email`) são todas **⬛ MORTO** | ✅ **SIM — inconsistência interna de critério no doc 08.** É ela que produz o *aparente* erro do documento executivo, e por isso precisa ser desarmada explicitamente (linha seguinte) | O critério "sem chamador ⇒ ⬛" deveria valer também para `notify-sensitive-action-bursts`. Com o critério uniforme: **⬛ 7, 🟨 3**. A classificação 🟨 parece ter sido dada pelo achado de segurança (o probe contornável de `index.ts:59-74`), não pelo critério de vitalidade |
| `ESTADO_ATUAL.md:31` — **"Sete das doze Edge Functions nunca são chamadas por ninguém"** | `ESTADO_ATUAL.md:66` e `08` — a contagem por classificação dá **⬛ 6** e **🟨 4** | ❌ **NÃO — o documento executivo está CERTO.** Recontei os chamadores na tabela A do doc 08: exatamente **7 linhas** dizem "Nenhum" (as 6 ⬛ + `notify-sensitive-action-bursts`). `public-api` é "externo por design" e as outras 4 têm chamador. As duas frases medem coisas diferentes ("nunca chamada" ≠ "classificada ⬛") e ambas estão corretas | **7 nunca chamadas** e **6 ⬛** são simultaneamente verdadeiros. A responsabilidade pela aparência de erro é da inconsistência do doc 08 (linha acima), não do `ESTADO_ATUAL.md` |
| `02:186` — **"Total: 46 RPCs distintas"** | `03:237` lista **22** nomes · `04:223` lista **17** · `ESTADO_ATUAL.md:228` afirma **49 RPCs chamadas** | ❌ **NÃO — são quatro escopos distintos, não quatro medições do mesmo universo.** Medi eu mesmo, com o mesmo padrão que o `ESTADO_ATUAL.md` declara ter usado (`supabase.rpc(` **e** `typedRpc(`): `src/hooks/` → **46** ✔ (bate com 02); `src/` inteiro sem testes → **49** ✔ (bate com o executivo). Os 22 e os 17 são listas **por escopo** (auditoria/ponto/relatórios e componentes de negócio), com sobreposição entre si e com os hooks | **49** é o número do sistema; **46** é o número de `src/hooks/`. Ambos corretos. Sugestão: o `ESTADO_ATUAL.md` deveria dizer "49 no `src/` inteiro (46 a partir de `src/hooks/`)" para matar a dúvida na origem |
| `02:8-15` — denominador de **90** arquivos em `src/hooks/` | `09:31` e `09:488` — **"50 dos 76 hooks (`src/hooks/*.ts*`)"** sem teste | ❌ **NÃO — globs diferentes, nenhum dos dois errado.** Contei: `ls src/hooks/*.ts*` → **76** (só primeiro nível, que é literalmente o padrão que `09:31` cita); `find src/hooks -name "*.ts*"` sem testes → **90** (inclui `src/hooks/ponto/` e `src/hooks/pinned/`) | Ambos corretos. Mas os dois documentos afirmam denominadores incompatíveis para o **mesmo diretório** sem que nenhum declare o glob no texto corrido — vale uma nota de rodapé em cada |
| `09:9-11` — **"1.085 testes"** executados em 113 arquivos que reportaram | `ESTADO_ATUAL.md:174` — **"Testes passando: 1.077"** · `:236` — "~1.085 testes" | ❌ **NÃO — reconcilia exatamente.** 1.085 − 2 falhas de axe (`ESTADO_ATUAL.md:172`) − 6 pulados por fuso (`09:29`) = **1.077 passando** | Consistente. Total 1.085, passando 1.077 |
| `09:41-49` — **"A execução não completou. 113 dos 114 arquivos reportaram"**, sob contenção de 18 processos vitest simultâneos | `ESTADO_ATUAL.md:161-167` — "Rodei os 114 arquivos **um a um**, com timeout de 90s cada… **114 de 114**" (112 verdes + 1 vermelho + 1 travado) | ❌ **NÃO — são duas execuções diferentes**, e o executivo declara a metodologia (arquivo a arquivo) justamente porque a do doc 09 não terminou. Os resultados convergem: 1 arquivo travado nos dois | Consistente. O arquivo travado é `src/test/regressions/audit-log-reload-and-reset.test.tsx` nos dois documentos |
| `07:245` — 8 policies em `storage.objects` para os buckets **`orgdocs` e `resumes`** | Código-fonte da migration | ✅ **SIM — erro factual (menor) no doc 07.** `orgdocs` e `resumes` são os **prefixos dos nomes das policies** (`"orgdocs read authenticated"`), não os buckets | Os `bucket_id` reais são **`organization-docs`** (`20260717115558_3c9363f8-….sql:4,6,8,11`) e **`candidate-resumes`** (`:15,18,20,23`). Importa porque foi essa confusão que impediu o cruzamento com o bucket `avatars`, que o código realmente usa |

---

## Parte 3 — Erros de aritmética no `ESTADO_ATUAL.md`

### Recontagem célula por célula — o que **bate**

Reconferi as duas tabelas do documento executivo contra o "Resumo" de cada documento-fonte.

**Tabela "Contagem por classificação" (`ESTADO_ATUAL.md:46-51`):**

| Célula | Declarado | Recontado | Veredito |
|---|---:|---:|:--:|
| ✅ | 239 / 296 · 80,7% | 239 · 80,74% | ✔ |
| 🟨 | 45 / 296 · 15,2% | 45 · 15,20% | ✔ |
| 🟦 | 3 / 296 · 1,0% | 3 · 1,01% | ✔ |
| ⬛ | 9 / 296 · 3,0% | 9 · 3,04% | ✔ |
| Soma | — | 239+45+3+9 = **296** | ✔ |

**Tabela por dimensão (`ESTADO_ATUAL.md:58-66`)** — cada linha contra o "Resumo" do seu documento:

| Dimensão | Declarado (✅/🟨/🟦/⬛ de N) | Fonte | Veredito |
|---|---|---|:--:|
| Páginas e rotas | 29/5/0/0 de 34 | `01:10-15` idêntico | ✔ |
| Hooks / lógica | 74/15/0/1 de 90 | `02:10-15` idêntico | ✔ |
| Auditoria, ponto, relatórios | 39/9/0/0 de 48 | `03:71-76` idêntico (e as parciais 21+20+7=48 fecham) | ✔ |
| Componentes de negócio | 60/5/1/0 de 66 | `04:134-139` idêntico (distribuição por domínio também soma 66) | ✔ |
| UI, layout, infra de front | 9/6/2/1 de 18 | `05:183-188` idêntico | ✔ |
| Bibliotecas e config | 26/1/0/1 de 28 | `06` não traz tabela-resumo; **recontei a tabela de evidência de `06:175-202`**: 26 ✅ + `stateMachine.ts` 🟨 + `schemas/index.ts` ⬛ = 28 | ✔ |
| Edge Functions | 2/4/0/6 de 12 | Recontei a tabela A de `08`: ✅ `analyze-sentiment`, `ponto-insights`; 🟨 `notify-one-on-one-reminders`, `notify-sensitive-action-bursts`, `notify-training-deadlines`, `public-api`; ⬛ os outros 6 | ✔ |
| **Colunas** | 239 / 45 / 3 / 9 | 29+74+39+60+9+26+2 = **239** · 5+15+9+5+6+1+4 = **45** · 0+0+0+1+2+0+0 = **3** · 0+1+0+0+1+1+6 = **9** | ✔ |
| **Denominadores** | 296 | 34+90+48+66+18+28+12 = **296** | ✔ |

**28 de 28 células corretas.** A aritmética central do documento executivo é sólida — e isso
merece ser dito com a mesma clareza com que os erros abaixo são apontados.

Outras conferências numéricas que também batem: **49 RPCs** (`:228`) — recontei, 49 distintas em
`src/` fora de testes; **`has_role` 334 vezes em 75 migrations** (`:80`) — recontei, 334 ocorrências
em 75 arquivos; **87 − 70 = 17 funções de trigger** (`:222-224`) — aritmeticamente exato;
**1.085 − 2 − 6 = 1.077 testes passando** — exato.

### Erro nº 1 — `ESTADO_ATUAL.md:210-212` (seção "Higiene"): diz **9**, são **18**

> "Também: **9 módulos sem consumidor algum** (`useFeatureFlag.ts`, `src/schemas/index.ts`,
> `NavLink.tsx`, `OKRProgressChart.tsx`, **14 componentes shadcn/ui gerados**) …"

A própria enumeração entre parênteses soma **4 nomeados + 14 shadcn = 18**. O cruzamento com os
documentos-fonte confirma 18 e não 9:

| Fonte | Órfãos | Quais |
|---|---:|---|
| `02:61,319` | 1 | `src/hooks/useFeatureFlag.ts` |
| `05:29` | 16 | 14 componentes shadcn/ui + `src/components/NavLink.tsx` + `src/components/charts/OKRProgressChart.tsx` |
| `06:18,202` | 1 | `src/schemas/index.ts` |
| **Total** | **18** | — |

**Valor correto: 18 módulos sem consumidor algum.** O erro dobra para baixo o tamanho do passivo
de código morto na única frase do documento que o quantifica.

### Erro nº 2 (herdado de `05:21-27`) — a tabela de arquivos do documento 05 não fecha

`05:21` declara o denominador: **"140 em disco (129 de produção + 11 de teste)"**. A tabela
imediatamente abaixo distribui: ✅ 111 + 🟨 5 + ⬛ 16 = **132**, sobre um denominador de **129**.
São **3 arquivos a mais** que o total existente. As porcentagens da mesma tabela somam
**86% + 4% + 12% = 102%**.

Não contamina o `ESTADO_ATUAL.md` — o executivo usa a tabela de **capacidades** de `05` (9/6/2/1
de 18), que está correta — mas invalida a tabela de arquivos de `05` como fonte citável, e é a
origem provável da confusão do Erro nº 1.

### Erro nº 3 (interno, menor) — `02:17-21` se contradiz na mesma frase

> "**8 dos 90 arquivos** não são hooks: **4** são módulos de tipos … e **4** são módulos internos
> do store de favoritos (`pinned/constants.ts`, `pinned/history.ts`, `pinned/serverSync.ts`,
> `pinned/storage.ts`, `pinned/store.ts` — **5, na verdade**)."

O autor corrige o segundo número dentro do próprio parêntese e **não propaga a correção para o
primeiro**: 4 + 5 = **9**, não 8. Sem efeito na classificação (os 90 continuam classificados),
mas é ruído numa nota metodológica.

---

## Veredito sobre a confiabilidade da auditoria

**A aritmética é confiável; a definição de escopo não é.**

Os três defeitos numéricos encontrados são periféricos: um está numa frase de rodapé sobre higiene
(9 vs 18), outro numa tabela secundária de um documento de detalhe (132 vs 129), o terceiro numa
nota metodológica que se autocorrige pela metade. **As 28 células das duas tabelas centrais de
`ESTADO_ATUAL.md` estão corretas**, e as afirmações quantitativas que testei por conta própria —
49 RPCs, 334 ocorrências de `has_role` em 75 migrations, 1.077 testes passando, 7 Edge Functions
sem chamador — todas se sustentaram. A auditoria também é honesta onde erra a favor da própria
credibilidade: `ESTADO_ATUAL.md:298-302` registra em voz alta duas correções que fez em si mesma.

O problema é de **outra natureza, e é mais sério**: os nove documentos particionam o repositório
por **diretório do `src/`**, e o que não cai num diretório do `src/` cai fora da auditoria inteira.
Foi assim que **o Supabase Storage** — buckets, policies, quem escreve, quem lê — passou por
dez documentos sem que nenhum perguntasse quais buckets existem; e foi assim que **a publicação
realtime** ficou sem dono: o documento 02 inventariou os 13 canais do lado do cliente, o documento
07 inventariou as migrations do lado do banco, e **o cruzamento entre os dois não pertencia a
ninguém**. As duas tabelas mortas em realtime (`time_entries` e `training_reviews`) só aparecem
quando se lê os dois documentos ao mesmo tempo — que é precisamente o trabalho que um documento
executivo deveria fazer, e que `ESTADO_ATUAL.md` fez para Edge Functions e crons, mas não para
Storage nem para Realtime.

A mesma cegueira de fronteira explica os outros achados: `public/` não é `src/`; o `dist/` não é
código-fonte; `npm audit` exige **executar** algo em vez de ler. Onde a auditoria mediu, mediu bem
— rodou o lint, rodou o typecheck, rodou 114 arquivos de teste um a um, reproduziu o `REVOKE` num
Postgres descartável. Onde ela só leu, deixou passar.

Quanto às contradições: das dez confrontadas, **seis são falsos positivos** — recortes de escopo
que só parecem conflito (46/22/17/49 RPCs, 76 vs 90 hooks, 113 vs 114 arquivos, 7 vs 6 Edge
Functions). Isso é sinal de saúde, não de doença: os documentos não estão brigando, estão medindo
coisas diferentes sem declarar o recorte. **As quatro reais têm gravidades bem distintas**: a
afirmação de que **"OAuth externo não existe"** é a única que engana sobre o produto — há um botão
de login com Google funcionando em `src/pages/Auth.tsx:49`, e o autor concluiu do `grep` errado.
As outras três são dívidas de reconciliação: o documento 07 continua pedindo rotação de uma chave
pública que o executivo já rebaixou, o documento 08 quebrou o próprio critério em uma linha, e o
`useI18n` foi contado duas vezes com dois rótulos diferentes.

**Recomendação de correção, na ordem em que eu faria:**

1. Publicar as duas lacunas graves (Storage sem bucket declarado, 2 tabelas realtime não publicadas)
   — são defeitos de produto, não de auditoria, e a segunda é conserto de uma linha de SQL.
2. Corrigir `ESTADO_ATUAL.md:273` (OAuth existe) e `:210` (18, não 9).
3. Reescrever `07:437-443` para eliminar o pedido de rotação da chave `anon`.
4. Uniformizar o critério de vitalidade em `08` (`notify-sensitive-action-bursts` → ⬛) e a
   classificação de `useI18n` (🟦 nos dois documentos, contado uma vez só).
5. Refazer a tabela de arquivos de `05:21-27` (132 ≠ 129).
6. Acrescentar `npm audit` ao inventário de segurança: **16 vulnerabilidades críticas/altas** hoje,
   contra um SLO publicado de zero.
