

## Verificar radar de competências no Dashboard

Validar visualmente que `PerformanceRadarChart` renderiza no Dashboard sem o erro de invariante do Recharts (`angleAxisId`/`radiusAxisId`).

### Passos

1. `browser--navigate_to_sandbox` → `/dashboard`
2. Se cair em `/auth`: parar e pedir login ao usuário (não preencher credenciais).
3. `browser--screenshot` da seção do radar
4. `browser--read_console_logs` filtrando por `error|Invariant|angleAxisId|radiusAxisId`
5. Reportar:
   - Radar visível (sim/não)
   - Erros relevantes no console (lista ou "nenhum")
   - Se vazio (sem avaliações submetidas), confirmar que o fallback de 6 competências zeradas aparece

### Critério de sucesso

- Sem `Invariant failed` no console.
- Radar SVG presente no DOM (6 eixos visíveis, mesmo que com score 0).
- Teste de regressão `radar-axes.test.tsx` já cobre isso em CI; esta verificação é apenas visual no preview.

### Fora de escopo

- Sem alteração de código.
- Sem login automatizado.

