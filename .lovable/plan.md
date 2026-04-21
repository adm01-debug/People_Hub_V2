

## Rodar toda a suíte de testes (Vitest)

Validar que o novo `high-contrast-toggle.test.tsx` não regrediu nenhum teste existente e que a manipulação de `document.documentElement.classList`/`localStorage` não vaza entre suites.

### Execução

1. `bun run test -- --run --reporter=verbose` (ou `npx vitest run --reporter=verbose` se `bun` falhar) — uma única passada, sem watch.
2. Capturar: total de arquivos, testes passados/falhos/skipped, duração e qualquer stack trace.

### Análise pós-execução

- **Tudo verde** → reportar contagem (`X files, Y tests passed`) e encerrar.
- **Falhas em `high-contrast-toggle.test.tsx`** → ler erro, ajustar o próprio teste (provável: query do switch, timing do `waitFor`, ou aba "Acessibilidade" não existir em `Configuracoes.tsx`).
- **Falhas em outros regressions** (especialmente `routes-smoke`, `pages.test.tsx` axe, `live-announcer`) com sintoma de classe `hc` presente ou `localStorage` populado → confirmar contaminação de estado global e corrigir adicionando ao novo teste:
  ```ts
  afterEach(() => {
    document.documentElement.classList.remove("hc");
    window.localStorage.clear();
  });
  ```
  e/ou mover a limpeza para `src/test/setup.ts` como `afterEach` global (limpar `hc`, `dark` e chaves `rh360-*`) — decisão tomada após ver o sintoma real.
- **Timeouts** → aumentar `testTimeout` apenas no arquivo afetado, não global.

### Critério de sucesso

- 100% dos testes passando em uma execução limpa.
- Nenhuma ordem-dependência: rodar `vitest run high-contrast-toggle routes-smoke` e `vitest run routes-smoke high-contrast-toggle` produz o mesmo resultado (verificação extra se houver suspeita).

### Fora de escopo

- Sem cobertura (`--coverage`).
- Sem alterar lógica de produção (`useTheme`, `useHighContrastShortcut`, `AppHeader`) — só testes e/ou `setup.ts` se contaminação for confirmada.
- Sem rodar lint/build.

