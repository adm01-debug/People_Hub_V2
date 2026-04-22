

## ESLint guard: bloquear wrappers de `PolarAngleAxis`/`PolarRadiusAxis`

### Contexto

`eslint.config.js` já tem 3 regras protegendo a identidade de tipo dos eixos do Recharts:

1. `no-restricted-syntax` — bloqueia `export ... from 'recharts'` dos eixos em qualquer arquivo.
2. `no-restricted-syntax` — bloqueia `forwardRef(...)` com nome de eixo em qualquer arquivo.
3. Override em `recharts-fixes.tsx` — bloqueia exports/declarações de eixos lá dentro.

Faltam **duas brechas**:

- **Importar eixos de `@/components/charts/recharts-fixes`** (qualquer arquivo) — hoje só `CartesianGrid`/`PolarGrid` estão restritos via `no-restricted-imports` apontando para `recharts`. Se alguém adicionar `XAxis` ao `recharts-fixes` e importar de lá em outra página, nenhuma regra atual pega no consumer.
- **Re-exports indiretos** (`export { PolarAngleAxis } from '@/components/charts/recharts-fixes'` ou `export * from '@/components/charts/recharts-fixes'`) — a regra #1 só cobre `source.value='recharts'`.

### Mudanças

**Modificado: `eslint.config.js`**

1. **Adicionar a `no-restricted-imports`** (bloco global, já existe apontando para `recharts`):
   - Novo entry com `name: "@/components/charts/recharts-fixes"` + `importNames: ["PolarAngleAxis", "PolarRadiusAxis", "XAxis", "YAxis"]` + mensagem explicando que `recharts-fixes` não pode exportar eixos e que devem ser importados direto de `recharts`.
   - Manter o entry existente para `recharts` (CartesianGrid/PolarGrid).

2. **Adicionar selectors a `no-restricted-syntax`** (bloco global) cobrindo re-exports a partir do `recharts-fixes`:
   - Selector: `ExportNamedDeclaration[source.value='@/components/charts/recharts-fixes'] ExportSpecifier[exported.name=/^(PolarAngleAxis|PolarRadiusAxis|XAxis|YAxis)$/]` — bloqueia `export { PolarAngleAxis } from '@/components/charts/recharts-fixes'`.
   - Selector: `ExportAllDeclaration[source.value='@/components/charts/recharts-fixes']` — bloqueia `export * from '@/components/charts/recharts-fixes'` (varre tudo, perigoso).
   - Manter os selectors existentes (recharts re-export, forwardRef wrapper, `new Date(...)`).

3. **Reforçar override em `recharts-fixes.tsx`** (já existe):
   - Adicionar selector adicional: `ImportSpecifier[imported.name=/^(PolarAngleAxis|PolarRadiusAxis|XAxis|YAxis)$/]` dentro de `ImportDeclaration[source.value='recharts']` — proíbe sequer importar os eixos no arquivo (não há motivo para tê-los lá; reduz tentação de wrappear).
   - Manter os selectors existentes.

### Critérios de sucesso

- Tentar `import { PolarAngleAxis } from "@/components/charts/recharts-fixes"` em qualquer arquivo → erro ESLint com mensagem clara apontando para `recharts`.
- Tentar `export { PolarAngleAxis } from "@/components/charts/recharts-fixes"` → erro ESLint.
- Tentar `export * from "@/components/charts/recharts-fixes"` → erro ESLint (varre tudo).
- Tentar `import { PolarAngleAxis } from "recharts"` dentro de `recharts-fixes.tsx` → erro ESLint.
- `npm run lint` continua passando no estado atual do código (ninguém faz nada disso hoje — verificado: `PerformanceRadarChart.tsx` e `Avaliacao.tsx` importam `PolarAngleAxis`/`PolarRadiusAxis` direto de `recharts` ✅).
- Workflow `regressions.yml` continua verde.
- Sem mudanças em código de produção, testes ou config Vitest.

### Detalhes técnicos

- `no-restricted-imports` aceita múltiplos paths no array `paths` — basta adicionar segundo entry.
- Selectors de AST do ESLint usam esquema esprima/typescript-eslint — sintaxe `[source.value='...']` é o padrão usado no resto do arquivo.
- A regra de `import` em `recharts-fixes.tsx` precisa de exceção: o arquivo **precisa** importar `CartesianGrid` e `PolarGrid` originais para wrappear. O selector usa regex apenas para os 4 nomes de eixos, então `CartesianGrid`/`PolarGrid` continuam liberados.
- Mensagens em português curto, alinhadas com o estilo das mensagens existentes.

### Arquivos

**Modificados:**
- `eslint.config.js` — 1 entry novo em `no-restricted-imports` global, 2 selectors novos em `no-restricted-syntax` global, 1 selector novo em override de `recharts-fixes.tsx`.

**Sem mudanças em:** `recharts-fixes.tsx`, `PerformanceRadarChart.tsx`, `Avaliacao.tsx`, testes, workflows CI.

### Fora de escopo

- Cobrir outros aliases do path (`./recharts-fixes`, `../charts/recharts-fixes`) — projeto usa `@/` consistentemente; se alguém burlar com path relativo, a regra de `forwardRef` global ainda pega o wrapping em si.
- Criar regra para forçar import de `CartesianGrid`/`PolarGrid` de `recharts-fixes` (já existe via `no-restricted-imports` em `recharts`).
- Teste unitário do ESLint config (RuleTester) — overkill; a regressão de runtime em `radar-axes.test.tsx` já cobre o impacto.
- Migrar para Flat Config schema diferente — já está em flat config.

