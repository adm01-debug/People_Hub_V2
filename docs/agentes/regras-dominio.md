# Regras de domínio que o código não deixa óbvio — referência para agentes

Ler quando mexer em acessibilidade/anúncios, datas, gráficos, rotas, notificações, ponto ou permissões.
Cada regra abaixo já custou retrabalho e está presa por lint ou por teste de regressão: quebrou a regra,
o CI acusa — ou pior, não acusa e o bug vai a produção.

## Acessibilidade — todo anúncio passa pelo LiveAnnouncer

- Um único `<LiveAnnouncer/>` na raiz do app, com duas regiões `aria-live` portaladas
  (`role="status"` polite e `role="alert"` assertive). Consumo só pelos hooks de
  `src/hooks/useAnnounce.ts`: `useAnnounce()` (genérico, polite), `useAnnounceError()` (assertivo, 0 ms),
  `useAnnounceSuccess()` (assertivo, **120 ms** por padrão — o atraso deixa o toast assentar antes do
  leitor de tela anunciar). Fora do provider todos são no-op (seguro em teste).
- **Toda mutação anuncia:** erro → `toast` destrutivo + `announceError`; sucesso → `toast` +
  `announceSuccess`. Referência canônica: `src/hooks/usePDIMutations.ts`.
- Mensagem = "entidade qualificada + particípio" ("Plano PDI concluído"), nunca "Item criado".
- Contrato completo e checklist de revisão: `docs/a11y-assertive-announces.md`. Testes que prendem:
  `src/test/regressions/mutations-announce.test.tsx`, `pdi-announce-delay.test.tsx`,
  `announce-success-delay-param.test.tsx`, `announce-noop-without-provider.test.tsx`,
  `src/test/a11y/live-announcer.test.tsx`.

## Datas — coluna Postgres `date` nunca vai para `new Date()`

- Colunas `date` chegam como `YYYY-MM-DD`; `new Date("2026-03-01")` é interpretado em UTC e volta um dia
  atrás no fuso do Brasil. Use `parseLocalDate()` / `toLocalDateString()` / `dateFromDb()` / `dateToDb()` de
  `src/lib/dates.ts`.
- Preso em três camadas: regra `no-restricted-syntax` em `eslint.config.js` (para `start_date`, `end_date`,
  `due_date`), guard `grep` inline no `regressions.yml` e os testes
  `src/test/regressions/no-raw-date-parsing.test.ts`, `dates-timezone-shift.test.ts`,
  `training-due-date-no-shift.test.tsx`, `clima-survey-dates.test.tsx`.
- O guard do workflow é `grep` com lista de exclusão fixa: ele **já deu falso positivo em comentário**
  (`docs/estado/08`). Se bater em algo legítimo, a correção é ajustar a exclusão do workflow — e isso toca
  `.github/workflows/`, então chame o dono.

## Gráficos (Recharts) — eixo nunca entra em wrapper

- `CartesianGrid` e `PolarGrid` vêm de `@/components/charts/recharts-fixes` (os wrappers calam o warning de
  ref do React). **Os eixos (`XAxis`, `YAxis`, `PolarAngleAxis`, `PolarRadiusAxis`) vêm direto de
  `recharts`**: envolvê-los em `forwardRef` ou re-exportá-los quebra a identidade de tipo e o `<Radar>`
  estoura com "Specifying a(n) angleAxisId requires a corresponding angleAxisId…".
- Também proibido `export * from '@/components/charts/recharts-fixes'` — propaga wrapper sem querer.
- Preso por `no-restricted-syntax`/`no-restricted-imports` em `eslint.config.js` e pelos testes
  `src/test/regressions/radar-axes.test.tsx`, `dashboard-radar-axes.test.tsx`,
  `clima-no-ref-warning.test.tsx`. Repro documentado em `docs/repro-radar-axes.md`.

## Rotas — um único Router, flags centralizadas

- `src/components/router/AppRouter.tsx` é o **único** lugar que instancia `<BrowserRouter>`; as future flags
  (`v7_startTransition`, `v7_relativeSplatPath`) vivem em `src/lib/routerFutureFlags.ts`
  (`ROUTER_FUTURE_FLAGS`) e são aplicadas também em todo `MemoryRouter` de teste. **Nunca** adicione um
  segundo Router.
- `src/test/regressions/routes-smoke.test.tsx` falha o build se alguma rota emitir o warning "React Router
  Future Flag"; `routes-splat-relative.test.tsx` e `routes-navigation.test.tsx` prendem o comportamento das
  rotas splat (`/avaliacao/*`, `/metas/*`, `/feedback/*`, `/one-on-one/*`, `/clima/*`, `/treinamentos/*`,
  `/configuracoes/*`). Com `v7_relativeSplatPath`, `<Link to="..">` relativo dentro dessas árvores resolve a
  partir do segmento splat — link absoluto não muda.
- Rota nova: registrar no `AppRouter`, com `ProtectedRoute` e entrada de menu; o relatório
  `reports/protected-routes-report.md` (gerado pelo CI, publicado no artefato `regression-reports` de cada
  execução — não versionado) é a conferência.

## Permissões — a suíte não protege RBAC

- `src/test/mocks/auth.tsx` define `hasRole: () => true` e substitui `ProtectedRoute` por um passa-tudo;
  **40 arquivos de teste importam esse mock** (`docs/estado/09`; recontado em 2027-01-01). São 123
  arquivos de teste no total, então **um terço da suíte não enxerga RBAC**. Teste verde **não** significa que a
  permissão está certa.
- Papéis vivem em `user_roles` com `admin`, `gestor`, `colaborador`, e a checagem real é a função
  `has_role` (`SECURITY DEFINER`) no banco + `ProtectedRoute` no front. Mexeu em permissão → prove com
  consulta/request real, não com teste unitário.

## Integrações geradas — não editar à mão

`src/integrations/supabase/client.ts` e `src/integrations/lovable/index.ts` são gerados (cabeçalho
"automatically generated"/"auto-generated by Lovable"). `src/integrations/supabase/types.ts` também é
gerado (pelo `types-sync`/CLI do Supabase a partir do schema real), **mas sem cabeçalho** — começa direto
em `export type Json = ...`; não confie no início do arquivo para identificá-lo, confie no caminho.
Mudança em qualquer um dos três é sobrescrita na próxima geração: ajuste a fonte (schema no Supabase,
configuração no Lovable) — ver `docs/agentes/lovable.md`.

## Automação só é viva se o chamador existir

Auditoria de 16/08/2026 encontrou 6 edge functions sem nenhum chamador, 2 crons que falham na autorização e
2 tabelas assinadas em realtime que nunca foram publicadas (`docs/agentes/banco.md`). O repositório tem hoje
**14 edge functions**. Os 2 crons seguem quebrados: apontam para o projeto `ylwiaaelvwkdaocpojke` (o oficial é
`smcbyapunlwwukpoixrj`) e mandam um JWT anon que a função rejeita — ela exige `x-cron-secret` ou a
`service_role` (`docs/estado/07`, achado 2). Antes de declarar uma automação pronta: aponte o `cron.schedule`,
o `functions.invoke` ou o consumidor externo, e mostre que a autenticação dele casa com o que a função exige.
