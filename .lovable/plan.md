

## Rodar suíte Vitest completa

Validar que nenhum teste regrediu após as mudanças recentes (modal de atalhos, botão de ajuda no header, wrappers do Recharts).

### Execução

1. `npx vitest run --reporter=verbose` — uma única passada, sem watch.
2. Se falhar por falta de dependências, tentar `bun run test -- --run`.

### Critérios de sucesso

- 100% dos testes passando.
- Nenhum erro novo no console relacionado a Recharts (`Invariant`, `angleAxisId`, `radiusAxisId`).
- Suítes sensíveis a estado global (high-contrast, keyboard-shortcuts, routes-smoke) verdes.

### Em caso de falha

- Reportar arquivo + teste + mensagem.
- Diagnosticar se é regressão real ou contaminação de estado entre suítes.
- Propor correção mínima (não alterar lógica de produção sem nova aprovação).

### Fora de escopo

- Sem `--coverage`.
- Sem lint/build.
- Sem alterar código de produção.

