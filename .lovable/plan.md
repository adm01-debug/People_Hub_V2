

## Filtros "Vencidos" / "Próximos do prazo" no Catálogo de Treinamentos

Adicionar barra de filtros acima do grid do Catálogo permitindo segmentar por status de prazo.

### Filtros

- **Todos** (default)
- **Vencidos** — `due_date < hoje` e matrícula ≠ `completed` (ou sem matrícula)
- **Próximos do prazo** — `due_date` entre hoje e hoje+7 dias, e matrícula ≠ `completed`
- **Sem prazo** — `due_date` é `null`

### Arquivo a editar

`src/pages/Treinamentos.tsx`

### Mudanças

1. Novo estado `catalogFilter: 'all' | 'overdue' | 'soon' | 'no_due'` (default `'all'`).
2. Helper local `filterByDue(list, filter)` usando `parseLocalDate` de `@/lib/dates` para comparar `due_date` (string `YYYY-MM-DD`) com hoje à meia-noite local — mesmo padrão já aplicado em `TrainingCard` para evitar shift de fuso.
3. Computar contadores por filtro a partir de `trainings` (memoizado) para mostrar badge com contagem em cada botão.
4. Renderizar barra de filtros (componente inline reaproveitando `Button` + `Badge`, padrão visual igual a `PinnedFilters`) **dentro** do `TabsContent value="catalog"`, acima do grid/skeleton.
5. Aplicar `filterByDue(trainings, catalogFilter)` no `renderList` da aba Catálogo. Empty state ganha mensagem contextual ("Nenhum curso vencido", "Nenhum curso com prazo próximo", etc.).
6. Texto do `TabsTrigger` continua mostrando o total geral (`trainings.length`) — os contadores filtrados ficam nos botões de filtro, não na aba.

### A11y

- `role="group"` + `aria-label="Filtrar catálogo por prazo"` no container.
- `aria-pressed` nos botões.
- Sem mudança nos demais comportamentos da aba.

### Critério de sucesso

- Catálogo abre com **Todos** ativo e mesmo conteúdo de hoje.
- Clicar em **Vencidos** mostra apenas cursos com badge vermelho do `TrainingCard` (consistência visual ↔ filtro).
- Clicar em **Próximos do prazo** mostra cursos com badge âmbar/secondary (`due_date` ≤ hoje+7 e ≥ hoje).
- Cursos `completed` pelo usuário atual não aparecem em Vencidos/Próximos (alinhado à lógica do badge).
- Contadores nos botões refletem corretamente os totais.
- Demais abas (Meus Cursos, Certificados, Analytics) **inalteradas**.

### Detalhes técnicos

- Usar `parseLocalDate(t.due_date)` (já existe em `src/lib/dates.ts`) — não usar `new Date(string)` direto.
- "Hoje" calculado uma vez no `useMemo` com `new Date()` zerando hora via `setHours(0,0,0,0)`.
- "Próximo do prazo" inclusivo: `dueDate >= today && dueDate <= today+7d`.
- Filtro **não persiste** entre navegações nesta iteração (estado local). Se o usuário quiser persistência via URL, faremos em iteração separada.

