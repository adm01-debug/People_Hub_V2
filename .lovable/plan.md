

## Lint guard via regex no CI contra `new Date(...start_date|end_date|due_date...)`

Já existe o teste `src/test/regressions/no-raw-date-parsing.test.ts` que faz exatamente esse grep via `execSync` e roda no Vitest (CI). E o ESLint `no-restricted-syntax` (adicionado anteriormente) já cobre o caso AST. Falta apenas uma **terceira barreira: step dedicado no GitHub Actions** que falha rápido (antes do build/test) com mensagem clara, sem depender do Vitest carregar.

### Mudança

**`.github/workflows/regressions.yml`** — adicionar job/step `lint-guard-raw-date-parsing` antes dos demais:

```yaml
- name: Guard — no `new Date(x.start_date|end_date|due_date)` outside src/lib/dates.ts
  run: |
    set -e
    PATTERN='new Date\([^)]*\b(start_date|end_date|due_date)\b[^)]*\)'
    EXCLUDE='^(src/lib/dates\.ts|src/lib/__tests__/dates\.test\.ts|src/test/regressions/no-raw-date-parsing\.test\.ts|src/integrations/supabase/types\.ts):'
    MATCHES=$(grep -RnE --include='*.ts' --include='*.tsx' "$PATTERN" src/ | grep -vE "$EXCLUDE" || true)
    if [ -n "$MATCHES" ]; then
      echo "::error::Found raw `new Date(...)` on date columns. Use parseLocalDate() from @/lib/dates."
      echo "$MATCHES"
      exit 1
    fi
    echo "OK — no violations."
```

### Por que três barreiras

| Barreira | Quando dispara | Custo |
|---|---|---|
| ESLint `no-restricted-syntax` | Editor + `npm run lint` | Imediato, mas requer rodar lint |
| Vitest `no-raw-date-parsing.test.ts` | `npm test` | Roda junto com a suíte |
| **CI grep step (novo)** | Push/PR no GitHub | Falha em ~5s, mensagem `::error::` no PR |

A redundância é intencional: o grep no CI é a barreira **mais rápida e mais visível** no PR, e não depende de toolchain JS.

### Arquivos isentos (mesma lista das outras barreiras)

- `src/lib/dates.ts` — implementação canônica.
- `src/lib/__tests__/dates.test.ts` — testa o helper.
- `src/test/regressions/no-raw-date-parsing.test.ts` — contém o pattern como string.
- `src/integrations/supabase/types.ts` — auto-gerado.

### Critérios de sucesso

- PR contendo `new Date(survey.end_date)` falha o workflow `regressions.yml` no step novo, com annotation visível no GitHub.
- PRs limpos passam o step em <5s.
- Arquivos isentos não disparam o guard.

### Fora de escopo

- Bloquear `new Date("YYYY-MM-DD")` literal — outra iteração.
- Bloquear acesso via alias (`const d = row.start_date; new Date(d)`) — limitação aceita; code review pega.

