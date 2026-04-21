

## Adicionar `/notificacoes` ao smoke test

Incluir `Notificacoes` na lista de rotas cobertas por `src/test/regressions/routes-smoke.test.tsx`, fechando a lacuna da 10ª página protegida.

### Mudanças

Arquivo único: `src/test/regressions/routes-smoke.test.tsx`.

1. Adicionar `import Notificacoes from "@/pages/Notificacoes";` junto aos demais imports de páginas.
2. Adicionar a entrada `["Notificacoes", Notificacoes]` ao array `routes` (após `Configuracoes`).

### Comportamento esperado

- O `describe.each` passa a executar os 2 testes existentes (monta sem lançar + sem `console.error` crítico) também para `Notificacoes`.
- Total de casos: 10 rotas × 2 testes = 20.
- Mocks atuais (`../mocks/supabase`, `../mocks/auth`) e `renderWithProviders` já cobrem tudo que `Notificacoes` consome (Supabase client, auth, query client, router, theme, live announcer). Sem necessidade de novos mocks.
- O `useEffect` de auto-swap em `Notificacoes` não dispara no render inicial (sem datas custom inválidas em estado default), então não introduz `console.error`.

### Notas

- Atualizar o comentário do header do arquivo de "9 rotas protegidas" para "10 rotas protegidas" para manter a documentação consistente.

