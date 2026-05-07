## Objetivo

Criar `src/test/regressions/clima-comments-no-pii.test.tsx` que monta o componente `CommentsTab` (aba Comentários do `/clima`) e garante que apenas o texto livre é renderizado — sem `user_id`, nome ou email do respondente em nenhum card. Regressão aqui = vazamento de PII com impacto LGPD.

## Estratégia

Component-level test usando `renderWithProviders` (mesmo padrão de `clima-no-ref-warning.test.tsx`), com mocks dos 3 hooks de dados que `CommentsTab` consome. Os mocks injetam comentários cujo TEXTO é benigno, mas com campos extras `user_id` / `user_email` / `user_name` que **não fazem parte do contrato `ClimateComment`** — se o componente renderizar qualquer um por engano (spread, serialização), o teste falha.

## Verificações no DOM renderizado

1. **Sanity positivo**: os 3 comentários benignos aparecem (sem isso, um componente vazio passaria trivialmente).
2. **Nenhum email**: regex `\b[\w.%+-]+@[\w.-]+\.[A-Z]{2,}\b` não casa em nada do `textContent`.
3. **Nenhum UUID v4**: regex de UUID (formato `user_id` do Supabase) não casa.
4. **Canários explícitos**: strings injetadas (`respondente.secreto@empresa.com`, `Maria Canário Confidencial`, UUID fixo, "João Silva Vazado", "Ana Pessoa") não aparecem.
5. **Por card**: varre cada `<div class="rounded-lg border …">` individualmente — pega vazamento localizado (1 card ruim entre vários).
6. **UX guard**: o aviso "sem identificação / preservar o anonimato" continua presente.
7. **Sanity-check do detector**: garante que as regex de PII funcionam (e não geram falsos positivos triviais como `preço @ R$ 10`).

## Mocks

- `@/hooks/useClimate` → `useClimateComments` retorna 3 comentários síncronos com PII injetada nos campos extras; mantém `Survey` e demais exports via `vi.importActual`.
- `@/hooks/useSentimentAnalysis` → `() => ({})` (badge sem PII).
- `@/hooks/useKeywordCloud` → `() => ({ terms: [], loading: false })` (evita rede).
- `../mocks/supabase` e `../mocks/auth` (já existentes) — para não tocar rede real.

## Arquivo a criar

- `src/test/regressions/clima-comments-no-pii.test.tsx` (~140 linhas)

## Como rodar

```
bunx vitest run src/test/regressions/clima-comments-no-pii.test.tsx
```

## Notas técnicas

- **Não é browser E2E**: rodar Playwright/Chromium contra `/clima` exigiria seed de dados, login admin e RLS quebrada. Component-level com mocks de hooks dá a mesma garantia funcional (o que o admin vê na tela) com fixture determinístico.
- Os campos extras (`user_id`, `user_email`, `user_name`) são intencionalmente **fora do tipo** `ClimateComment` — uso `as unknown as` no mock se TypeScript reclamar, ou apenas confio em que `vi.mock` aceita o objeto. O ponto é simular um payload "ruim" da RPC e provar que o componente filtra.
- Pertence a `regressions/` por contrato: bloqueia merge se alguém adicionar `{c.user_email}` ou `<pre>{JSON.stringify(c)}</pre>` por engano.
