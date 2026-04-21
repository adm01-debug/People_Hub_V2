

## Rodar suíte completa de testes

### Ação

Executar `npx vitest run` na raiz do projeto para validar todas as suítes (a11y, regressions, hooks, components) sem filtro de path.

### Critério de sucesso

- Exit code 0.
- Todos os arquivos em `src/**/*.{test,spec}.{ts,tsx}` passam.
- Sem regressão nas suítes existentes:
  - `src/hooks/__tests__/useNotifications.cooldown.test.ts`
  - `src/hooks/__tests__/useNotifications.cooldown-flows.test.ts`
  - `src/hooks/__tests__/useNotifications.feedback-dedupe.test.ts` (novo)
  - `src/test/regressions/*` (smoke das 9 rotas + realtime)
  - `src/test/a11y/*` (axe nas 8 páginas)
  - `src/components/layout/__tests__/GlobalSearch.test.tsx`

### Em caso de falha

Reportar o(s) arquivo(s) e o(s) teste(s) que falharam com a mensagem de erro, e propor correção em plano separado antes de tocar código.

### Não escopo

- Não alterar nenhum arquivo de produção ou teste.
- Não rodar build (`npm run build`) — escopo é apenas testes.

