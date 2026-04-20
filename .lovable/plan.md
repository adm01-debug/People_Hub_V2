

## Rodar smoke + a11y para confirmar ausência de warnings

Tarefa de execução pura — não requer mudanças de código. Em modo plano não posso rodar `vitest`, então o plano é simplesmente: ao aprovar, executo as duas suítes e reporto resultado.

### Comandos a executar

1. `npx vitest run src/test/regressions/routes-smoke.test.tsx` — 18 testes (9 rotas × 2 asserts: render sem throw + zero `console.error` crítico).
2. `npx vitest run src/test/a11y` — suíte axe-core nas 8 páginas principais (WCAG 2 A/AA).

### Critérios de sucesso

- **Smoke**: 18/18 verde. O segundo assert de cada rota (`não emite console.error crítico`) é o que pega regressões de `forwardRef`, keys duplicadas, etc. Se o warning do `LiveAnnouncer` ou de qualquer chart Recharts voltasse, falharia aqui.
- **A11y**: 8/8 verde, zero violações WCAG 2 A/AA. Confirma que as regiões `aria-live` adicionais e os `ToggleGroup`/badges novos em `/notificacoes` (não coberta por essa suíte, mas os componentes compartilhados sim) não introduziram violações nas demais páginas.

### Reporte

Após rodar, devolvo:
- Contagem de testes passando por suíte.
- Tempo total.
- Se houver falha: stack + arquivo + linha, e proposta de correção em mensagem de follow-up.

### Não escopo

- Não vou adicionar `Notificacoes` ao smoke nesta rodada (pendência conhecida, fica para iteração própria).
- Não vou rodar o resto da suíte (`src/test` inteira) — só o que foi pedido.

