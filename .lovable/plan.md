

## Filtro por intervalo de data — já implementado

Esta funcionalidade já está presente em `src/pages/Notificacoes.tsx` (implementada em iteração anterior do plano de filtros + persistência). Não há mudanças a fazer.

### O que já existe

- **Tipo e estado**: `type DateRange = "7d" | "30d" | "all"` + `useState<DateRange>` inicializado por `loadFilters()` (lê localStorage).
- **Helper**: `matchesDateRange(n, range)` calcula cutoff a partir de `Date.now()`.
- **Aplicado em**:
  - `filtered` (lista principal)
  - `categoryCounts` (badges das tabs Todas / Feedback / 1:1 / Avaliação / Outras)
  - `unreadCountInScope` (badge ao lado do Switch "Apenas não lidas")
- **UI**: `NativeSelect` (regra do projeto: Radix Select banido) ao lado do Switch, dentro do mesmo container `flex-wrap` para responsividade mobile.
- **Persistência**: `localStorage` key `notificacoes:filters:v1` salva `{ category, unreadOnly, dateRange }` com validação de valores ao carregar.
- **Opções renderizadas**:
  - `"all"` → "Todo período" (default)
  - `"7d"` → "Últimos 7 dias"
  - `"30d"` → "Últimos 30 dias"

### Verificação visual no teste E2E anterior

O screenshot do teste end-to-end já mostrou o `NativeSelect "Todo período"` posicionado à esquerda do Switch "Apenas não lidas", confirmando layout e funcionamento.

### Ação recomendada

Nenhuma. Se você quiser uma variação (ex.: adicionar "Últimos 90 dias", trocar por date picker de intervalo arbitrário, ou mover o controle para outro lugar do layout), descreva a mudança desejada e eu preparo um novo plano.

