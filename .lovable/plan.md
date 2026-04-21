

## Testes unitários canônicos para `parseLocalDate` e `formatLocalDateBR`

Append em `src/lib/__tests__/dates.test.ts` (preservar todos os `describe` existentes de "entradas problemáticas") cobrindo os cenários canônicos solicitados.

### Novos blocos

**1. `describe("parseLocalDate — casos canônicos")`**

- **date-only `"2099-06-22"`** → Date local, `getFullYear()===2099`, `getMonth()===5`, `getDate()===22`, `getHours()===0`, `getMinutes()===0`. Garante ausência de shift de fuso (em UTC-3 o bug clássico devolveria dia 21).
- **timestamptz com `Z`** `"2099-06-22T15:30:00Z"` → `getTime() === Date.UTC(2099, 5, 22, 15, 30, 0)`.
- **timestamptz com offset `-03:00`** `"2099-06-22T12:00:00-03:00"` → `getTime() === Date.UTC(2099, 5, 22, 15, 0, 0)` (12:00 em UTC-3 = 15:00 UTC).
- **`null`** → `null`.
- **`undefined`** → `null`.
- **`"not-a-date"`** → `null`.

**2. `describe("formatLocalDateBR — casos canônicos")`**

- **date-only `"2099-06-22"`** → `"22/06/2099"` exato.
- **date-only com `options { day: "2-digit", month: "long", year: "numeric" }`** → contém `"junho"` e `"2099"` (valida repasse de `options` para `toLocaleDateString`).
- **timestamptz `"2099-06-22T12:00:00-03:00"`** → casa regex `^\d{2}\/\d{2}\/\d{4}$` e não é o fallback. Não trava dia exato (depende do fuso do runner) — apenas garante render válido.
- **`null`** → `"—"` (fallback default).
- **`undefined`** → `"—"`.
- **`""`** (string vazia) → `"—"`.
- **`"xyz"` com fallback custom `"N/A"`** → `"N/A"`.

### Critérios de sucesso

- `npm test -- src/lib/__tests__/dates.test.ts` passa 100%, incluindo os testes pré-existentes.
- Nenhum teste depende de fuso do runner (validações usam componentes locais ou regex de formato).
- Sem `vi.useFakeTimers()` — testes puros input/output.

### Fora de escopo

- Testes de `safeFormatDistanceToNow` e `toLocalDateString` — não foram pedidos nesta iteração.

