

## Corrigir shift de fuso ao salvar datas de PDI

### Problema

`format(date, "yyyy-MM-dd")` do `date-fns` formata no fuso local, mas em alguns ambientes/casos retorna a data deslocada (22 → 21) porque o `Date` selecionado pelo `Calendar` vem como meia-noite **local**, e ao serializar como ISO ou interpretado em UTC perde um dia para usuários a oeste de Greenwich.

A causa real no código atual: `format` em si respeita o fuso local, mas o problema aparece quando esse string `yyyy-MM-dd` é depois reinterpretado pelo Postgres/Supabase. A solução robusta e sem ambiguidade é montar o string `yyyy-MM-dd` a partir dos **componentes locais** da `Date` (`getFullYear`, `getMonth`, `getDate`), garantindo que o dia salvo é exatamente o dia que o usuário clicou no calendário, independente de fuso.

### Mudanças

**Novo helper `src/lib/dates.ts`** (adicionar à função existente):

```ts
/**
 * Serializa uma Date para "yyyy-MM-dd" usando componentes LOCAIS,
 * evitando shift de fuso ao salvar campos `date` no Postgres.
 */
export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
```

**`src/components/pdi/PDIPlanForm.tsx`**
- Remover `import { format } from "date-fns"`.
- Importar `toLocalDateString` de `@/lib/dates`.
- Trocar `format(start, "yyyy-MM-dd")` → `toLocalDateString(start)`.
- Trocar `format(end, "yyyy-MM-dd")` → `toLocalDateString(end)`.

**`src/components/pdi/PDIActionForm.tsx`**
- Remover `import { format } from "date-fns"`.
- Importar `toLocalDateString` de `@/lib/dates`.
- Trocar `due ? format(due, "yyyy-MM-dd") : null` → `due ? toLocalDateString(due) : null`.

### Por que helper centralizado

Mesmo bug pode reaparecer em qualquer formulário que salve `date` (sem hora) no banco — Objetivos, 1:1, Treinamentos. Centralizar evita repetir a armadilha. Próximas iterações podem migrar esses formulários ao helper, mas fora do escopo agora (pedido foi PDI).

### Validação

1. Em fuso BRT (UTC-3), abrir "Novo PDI", selecionar 22 de qualquer mês como início e fim.
2. Salvar → reabrir o card → datas devem mostrar **22**, não 21.
3. Repetir para "Nova ação" com prazo dia 22.
4. Conferir no banco: `select start_date, end_date from pdi_plans order by created_at desc limit 1;` → `2026-04-22`.

### Não escopo

- Migrar Objetivos / 1:1 / Treinamentos (mesmo padrão `format(date, "yyyy-MM-dd")` pode existir lá — deixar para iteração própria com escopo explícito).
- Mexer em campos `timestamp`/`timestamptz` — esses guardam hora e fuso corretamente; o bug é só de campos `date`.

