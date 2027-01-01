# Verificacao E129 - teste de permissao de feature_flags isolado de producao (EA-029, TS-003, TS-004)

Data: 2027-01-01 - Base: `main` `c6e53413`. Branch: `copilot/fix-rls-teste-sem-producao-0101-0120` (PR #174, squash `36b355d6`).

## Causa

`src/test/rls/feature_flags.test.ts` importava o singleton `@/integrations/supabase/client` (aponta para a URL/chave de producao) e rodava `describe` incondicional. Sem as variaveis de teste, a suite batia no banco real; com o ambiente local, o teste falhava por acidente em vez de pular.

## O que mudou

- Importa `createClient` de `@supabase/supabase-js` e cria cliente proprio sem sessao (`persistSession: false`, `autoRefreshToken: false`), lendo `TEST_SUPABASE_URL` e `TEST_SUPABASE_ANON_KEY`.
- `describe.skipIf(!url || !anonKey)`: sem as duas variaveis, o arquivo inteiro e pulado e a suite nao fala com producao.
- Mesma assercao: erro `42501` com `data` nulo ou lista vazia quando o RLS nega a leitura anonima. Nenhum codigo de aplicacao alterado.

## Verificacao local (worktree da PR, Node 24, vitest)

| Comando | Saida |
|---|---|
| `npx vitest run src/test/rls/feature_flags.test.ts` (sem variaveis de teste) | `1 skipped (1)`, exit 0 |
| `TEST_SUPABASE_URL` apontando para URL morta + chave dummy | `1 failed`, `AssertionError: expected '' to be '42501'` |
| `npx eslint src/test/rls/feature_flags.test.ts` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0, sem saida |

## CI da PR #174 (head `3d9e3345`)

- `Route + smoke regressions (Node 22)` pass (2m02s) e `(Node 24)` pass (1m49s) - o job de Node 24 terminou `Test Files 104 passed (104)`, `Tests 547 passed (547)`; o arquivo `src/test/rls/feature_flags.test.ts` nao e coletado por esse job.
- `Sem divida nova de lint ou de tipo`, `a11y`, `build`, `Ratchets`, `Types drift`, `contexto`, `Devin Review` pass.
- PR `OPEN MERGEABLE CLEAN`, mergeada por squash em `36b355d6`; branch remota e worktree removidas.

## Checklist da etapa

- [x] Teste nao le `VITE_SUPABASE_URL`/chave de producao nem o singleton do cliente.
- [x] Sem `TEST_SUPABASE_URL`/`TEST_SUPABASE_ANON_KEY` o arquivo e pulado (1 skipped, exit 0).
- [x] Com URL invalida, o teste exercita o cliente proprio e falha na assercao (prova que nao esta vazio).
- [x] CI verde na PR #174; mergeada por squash.
- [ ] Deploy/verificacao em producao: NAO VERIFICADO (Vercel pausado por contencao de gastos).
