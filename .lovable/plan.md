

## Resumo textual de mudanças no modal de Detalhes da Auditoria

Hoje o modal mostra **Antes** e **Depois** como JSON cru lado a lado. Para entender o que mudou, o admin precisa comparar os dois objetos visualmente. Esta iteração adiciona um **resumo legível** acima dos JSONs, listando cada campo alterado no formato "Campo: valor antigo → valor novo".

### Como funciona

Um utilitário puro `diffAuditPayload(old, new)` percorre as chaves de ambos os objetos e produz uma lista de mudanças tipadas:

- `added` — chave só existe no `new_data`
- `removed` — chave só existe no `old_data`
- `changed` — existe em ambos com valores diferentes
- (chaves iguais são omitidas)

Cada item vira uma linha no modal, com label amigável (PT-BR) para campos conhecidos e fallback para o nome técnico nos demais. Valores são formatados conforme o tipo (string, boolean, null, objeto/array → JSON inline curto).

### Mudanças

**1. Novo arquivo — `src/lib/auditDiff.ts`**

Exporta:

```ts
type AuditChange =
  | { kind: 'added'; key: string; label: string; newValue: unknown }
  | { kind: 'removed'; key: string; label: string; oldValue: unknown }
  | { kind: 'changed'; key: string; label: string; oldValue: unknown; newValue: unknown };

function diffAuditPayload(oldData: unknown, newData: unknown): AuditChange[]
function formatAuditValue(value: unknown): string
function getFieldLabel(key: string): string
```

- Trata `old`/`new` como `Record<string, unknown>` quando ambos são objetos planos; se um deles for `null`/array/primitivo, devolve uma única mudança no nível raiz.
- Comparação de igualdade: `JSON.stringify(a) === JSON.stringify(b)` para cobrir objetos/arrays aninhados sem dependência externa.
- `formatAuditValue`:
  - `null`/`undefined` → `"—"`
  - `boolean` → `"Sim"`/`"Não"`
  - `string` → entre aspas, truncada em 80 chars com "…"
  - `number` → toString
  - objetos/arrays → `JSON.stringify` truncado em 80 chars
- `getFieldLabel` — mapa estático com os campos mais comuns nas tabelas auditadas hoje:
  - `role` → "Papel"
  - `user_id` → "Usuário"
  - `is_public` → "Público"
  - `message` → "Mensagem"
  - `type` → "Tipo"
  - `full_name` → "Nome"
  - `email` → "E-mail"
  - `manager_id` → "Gestor"
  - `job_title` → "Cargo"
  - `department` → "Departamento"
  - `avatar_url` → "Avatar"
  - Fallback: o próprio `key` em `font-mono`.

**2. Novo arquivo — `src/lib/__tests__/auditDiff.test.ts`**

Casos:
- `old` e `new` ambos `null` → lista vazia.
- Mesmo objeto → lista vazia.
- Campo alterado → 1 entrada `changed` com valores corretos.
- Chave nova no `new` → entrada `added`.
- Chave removida → entrada `removed`.
- Boolean false→true → labels "Não"/"Sim".
- Valor longo truncado em 80 chars.
- `old=null` + `new={...}` (insert/grant) → todas as chaves como `added`.

**3. UI — `src/components/audit/AuditLogTab.tsx`**

No bloco do `<Dialog>`, **acima** do grid "Antes/Depois", adicionar uma seção "Resumo das mudanças":

```text
Resumo das mudanças
  • Papel: "user" → "admin"
  • Público: Sim → Não
  • [N] campos alterados
```

- Computar `changes = useMemo(() => selected ? diffAuditPayload(selected.old_data, selected.new_data) : [], [selected])`.
- Se `changes.length === 0` (ambos vazios, ou caso raro onde JSONs são iguais): mostrar texto cinza "Sem alterações de campos detectadas — veja os payloads abaixo".
- Renderizar como `<ul>` com até 8 itens visíveis; se >8, mostrar os primeiros 8 e um `<details>` "Ver mais (N)" com o restante.
- Cada linha:
  - `added` — badge verde "+" + label + ` ${formatAuditValue(newValue)}`
  - `removed` — badge vermelho "−" + label + ` ${formatAuditValue(oldValue)}`
  - `changed` — label + ` ${formatAuditValue(oldValue)} → ${formatAuditValue(newValue)}` (seta `→` em cor neutra; valores em `<code>`)
- Manter os blocos JSON Antes/Depois logo abaixo (alguns admins ainda querem o detalhe completo).

### Critérios de sucesso

- Ao clicar no olho de um evento `role_granted`, o resumo mostra "Papel: — → admin" (antes vazio, depois com role).
- Ao clicar num `profile_updated_by_other` que mudou só `job_title`, aparece exatamente uma linha "Cargo: …antigo… → …novo…", sem ruído de campos iguais.
- Eventos `feedback_deleted` (apenas `old_data`) listam todos os campos como removidos.
- Campos sem label conhecido aparecem com a chave técnica em `font-mono` — sem quebrar.
- Strings longas são truncadas em 80 chars com "…"; o JSON completo continua disponível abaixo.
- Sem regressão visual nos blocos Antes/Depois existentes.
- Testes unitários cobrem cada `kind` e o caso "sem mudanças".

### Detalhes técnicos

- Lógica 100% pura em `src/lib/auditDiff.ts` — sem chamadas de banco, sem deps novas.
- Comparação por `JSON.stringify` é suficiente: payloads são pequenos (linhas de tabela) e a ordem de chaves no `jsonb` do Postgres é estável dentro de uma mesma versão.
- O mapa de labels é hard-coded; se uma nova tabela passar a aparecer na auditoria, o fallback `font-mono` evita quebras enquanto o mapa não é atualizado.
- Sem mudanças em RPC, hook, schema ou índices.

### Fora de escopo

- Diff visual estilo "code review" (linhas verdes/vermelhas no JSON).
- Diff profundo dentro de objetos aninhados (mostraria só a chave de topo alterada).
- Tradução de valores enum (ex.: `'admin'` → "Administrador") — exibimos o valor cru por enquanto.
- Copiar resumo para clipboard.

