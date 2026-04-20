

## Filtros rápidos de status com contadores em `/notificacoes`

### Estado atual

A página já tem tabs por categoria (Todas / Feedback / 1:1 / Avaliação / Outras) **sem contadores**, um switch binário "Apenas não lidas" e busca textual.

### Decisões de UX

1. **Substituir o switch "Apenas não lidas"** por um `ToggleGroup` segmentado de 3 estados: **Todas (N) · Não lidas (N) · Lidas (N)**.
   - Switch binário não cobre o caso "ver só lidas" (auditar histórico). Trio segmentado mostra todos contadores ao mesmo tempo e é mais escaneável.
2. **Adicionar contador em cada `TabsTrigger`** (Todas / Feedback / 1:1 / Avaliação / Outras).
3. **Contadores reativos cruzados**: 
   - Contagem de status responde a **categoria + busca** (ignora o próprio status).
   - Contagem de categoria responde a **status + busca** (ignora a própria categoria).
   - Evita o anti-padrão "tab diz 5 mas a lista tá vazia".
4. Estado puramente local (sem query params), alinhado ao restante do app.

### Mudanças de código

**`src/pages/Notificacoes.tsx`**
- Trocar `onlyUnread: boolean` por `readFilter: "all" | "unread" | "read"`.
- Computar via `useMemo`:
  - `statusCounts: { all, unread, read }` aplicando categoria + busca.
  - `categoryCounts: { all, feedback, oneonone, evaluation, other }` aplicando status + busca.
- Reescrever `filtered` para usar `readFilter`.
- Renderizar `ToggleGroup type="single"` (já em `@/components/ui/toggle-group`) com 3 itens: rótulo + `Badge` de contador.
- Cada `TabsTrigger` recebe `Badge` quando count > 0.
- Remover `Switch` (e `MailOpen` se não usado em outro lugar — verificar).

### Acessibilidade

- `ToggleGroup` Radix entrega navegação por seta + `aria-pressed`.
- Cada toggle tem texto visível + `aria-label` descritivo (`"Mostrar não lidas — 3 notificações"`).
- Badges de contador `aria-hidden` (número já está no `aria-label`).
- Mudança de filtro **não** dispara announce (resultado visual imediato; evitar ruído).

### Não escopo

- Sem persistência entre sessões (sem localStorage).
- Sem filtro por data.
- Sem mudanças no popover do sino — só na página dedicada.

### Validação

1. Abrir `/notificacoes` com 2 notif lidas → "Todas (2) · Não lidas (0) · Lidas (2)" e tabs com contadores.
2. Marcar uma como não lida → contadores reagem em tempo real.
3. Alternar "Não lidas" → lista filtra; contadores de categoria refletem o subset.
4. Digitar busca → todos contadores recalculam.
5. "Marcar todas como lidas" → "Não lidas" vai a 0, filtro permanece.

