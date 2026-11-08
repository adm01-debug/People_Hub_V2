---
name: people-hub-v2
description: Convenções de código e commit do People Hub V2 / RH360 (TypeScript, React, Conventional Commits). Use ao alterar código, criar testes ou escrever mensagem de commit neste repositório; as regras operacionais ficam em AGENTS.md.
---

# People Hub V2 (RH360) — convenções

As regras de trabalho (banco, fluxo Git, PR, comunicação) estão em `AGENTS.md` na raiz — este skill só
resume convenções de código e commit. Detalhe por tema em `docs/agentes/`.

## Commits

Padrão Conventional Commits, cobrado pelo hook `commit-msg` (`scripts/ci/commit-msg-lint.mjs`):
`<tipo>(<escopo>): <descrição>` — escopo opcional e minúsculo; assunto com pelo menos 10 caracteres,
sem ponto final; tipos: `feat fix docs style refactor perf test build ci chore security revert`.
Mensagem em PT-BR, modo imperativo, primeira linha curta.

Exemplo: `fix(ponto): corrige fuso na leitura de banco de horas`

## Código

- Linguagem: TypeScript (front Vite + React 18 em `src/`, edge functions Deno em `supabase/functions/`).
- **Import por alias `@/`** (`@/components/...`, `@/hooks/...`, `@/lib/...`) — 2.087 ocorrências contra 56
  relativos; relativo só dentro da mesma pasta.
- **Componente e hook: export nomeado** (`export function Card…`, `export const useX…`) — 189 arquivos em
  `src/components` com export nomeado contra 1 com `export default`. **Página de rota: `export default`**
  (22 arquivos em `src/pages`), que é o que o carregamento de rota espera.
- Funções `camelCase`, componentes/tipos `PascalCase`, constantes `SCREAMING_SNAKE_CASE`.
- Dados do servidor sempre por hook de `src/hooks/` com TanStack Query v5 — nunca `supabase.from()` dentro
  de componente. Formulário: react-hook-form + schema zod em `src/schemas/`.
- Mutação segue o padrão de `src/hooks/usePDIMutations.ts`: erro → `toast` destrutivo + `announceError`;
  sucesso → `toast` + `announceSuccess` (ver `docs/agentes/regras-dominio.md`).
- Data de coluna Postgres `date`: `parseLocalDate()`/`dateFromDb()` de `@/lib/dates` — nunca `new Date(...)`
  direto (o lint barra).
- Eixos do Recharts importados direto de `recharts`; `CartesianGrid`/`PolarGrid` de
  `@/components/charts/recharts-fixes` (o lint barra o contrário).
- Nunca editar `src/integrations/supabase/{client,types}.ts` nem `src/integrations/lovable/index.ts` — são
  gerados.
- Testes: regressão em `src/test/regressions/`, a11y em `src/test/a11y/`, hooks em
  `src/hooks/__tests__/`; rode só o que tocou: `npx vitest run <caminho>`.
- Siga os padrões já existentes no módulo; não desvie sem motivo registrado na PR.
