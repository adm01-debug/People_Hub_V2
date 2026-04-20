

## Smoke test de rotas — já existe

O arquivo `src/test/regressions/routes-smoke.test.tsx` já implementa exatamente o que foi pedido:

- Monta isoladamente as 9 rotas protegidas: Dashboard, Metas, Feedback, OneOnOne, Avaliacao, PDI, Clima, Treinamentos, Configuracoes.
- Falha se qualquer rota lançar erro durante o render (`try/catch` em torno de `renderWithProviders`).
- Bônus: também falha se a rota emitir `console.error` crítico (filtra ruídos conhecidos como `act()` e `ResizeObserver`), o que pegou warnings recentes como o de `forwardRef` no `LiveAnnouncer`.
- Usa mocks isolados (`mocks/supabase`, `mocks/auth`) para não depender de backend nem de sessão real.
- Timeout de 15s por rota; aguarda `<h1>` aparecer como heurística de "página renderizou".

### O que NÃO precisa ser feito

- Criar o arquivo — já existe.
- Configurar Vitest, `setup.ts`, `renderWithProviders`, mocks de Supabase/Auth — tudo pronto.
- Adicionar workflow CI — `.github/workflows/a11y.yml` já roda Vitest; basta confirmar que ele inclui `src/test/regressions` (o `include` global em `vitest.config.ts` já cobre `src/**/*.test.tsx`).

### Possíveis melhorias futuras (não fazer agora salvo pedido explícito)

- Adicionar a rota `Notificacoes` (10ª) ao array — hoje não está coberta.
- Criar workflow CI dedicado para `src/test/regressions` separado do de a11y, para falhar rápido em PR.
- Snapshot leve do `<h1>` de cada página para detectar mudança acidental de título.

### Recomendação

Se quiser apenas validar que o teste continua passando após as últimas mudanças (forwardRef do LiveAnnouncer, anúncios em hooks), basta rodá-lo. Se quiser uma das melhorias acima, me diga qual e eu aplico.

