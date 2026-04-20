

## CI dedicado para smoke tests de rotas

Adicionar workflow GitHub Actions que executa `src/test/regressions/routes-smoke.test.tsx` em todo push/PR contra `main`, falhando o check (e bloqueando merge quando branch protection estiver ativo) se alguma rota regredir.

### Novo arquivo: `.github/workflows/regressions.yml`

```yaml
name: Route Regression Tests

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  smoke:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: "npm"
      - run: npm ci
      - name: Run route smoke tests
        run: npx vitest run src/test/regressions
```

### Por que workflow separado (e não estender `a11y.yml`)

- **Falha rápida e atribuível**: o check aparece como "Route Regression Tests" no PR, separado de "Accessibility Tests". O autor identifica imediatamente se quebrou rota ou a11y.
- **Paralelismo**: roda em paralelo ao job de a11y, sem aumentar o tempo total do PR.
- **Escopo limitado**: `src/test/regressions` cobre todos os testes de regressão futuros (não só smoke), sem precisar editar o workflow novamente.

### Bloqueio de merge

Após o primeiro run no `main`, o usuário precisa ativar o check como obrigatório:

1. GitHub → Settings → Branches → Branch protection rules → `main`
2. Marcar "Require status checks to pass before merging"
3. Adicionar `smoke` (job do workflow `Route Regression Tests`) à lista de checks obrigatórios

Essa etapa é manual no GitHub e fora do código — será incluída como instrução no chat ao final.

### Sem mudanças

- `vitest.config.ts` (o `include` já cobre `src/**/*.test.tsx`).
- Testes existentes, mocks, `setup.ts`.
- Workflow `a11y.yml` permanece intacto.

### Validação

- Após merge, abrir um PR de teste introduzindo erro proposital em uma rota (ex.: `throw new Error()` em `Dashboard.tsx`) → check "Route Regression Tests / smoke" deve falhar em vermelho.
- Reverter → check verde.

