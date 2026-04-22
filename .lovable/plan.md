

## Indicador visual de "já fixado" no Cmd+K

### Objetivo

Mostrar um marcador visual claro nos resultados de busca do Cmd+K quando o item já está fixado, para o usuário não tentar fixar de novo.

### Estado atual

- `ResultsSection` (`src/components/layout/global-search/ResultsSection.tsx`) renderiza resultados de busca e usa `PinToggleButton` que troca ícone `Pin` ↔ `PinOff` baseado em `isPinned`.
- O ícone `PinOff` aparece quando já fixado, mas:
  - É discreto (mesmo tamanho/cor dos não-fixados, só mudando o glyph).
  - Fica à direita, fora do fluxo de leitura natural do título.
  - Não tem rótulo textual nem badge — usuários que escaneiam visualmente passam batido.
- `RecentsSection` filtra fixados (`!isPinned(...)`) então o problema só existe em `ResultsSection`.
- Não há tooltip nem texto auxiliar indicando "fixado".

### Solução

**1. Badge "Fixado" inline ao lado do título**

No `ResultsSection`, quando `isPinned(item.id, item.kind) === true`:
- Renderizar um pequeno `<Badge variant="outline">` com ícone `Pin` (3x3) + texto "Fixado", tom primary suave (`bg-primary/10 text-primary border-primary/20`).
- Posicionar à direita do label do item, antes do separador/sublabel — visível no scan vertical.

**2. Realce sutil da linha**

Adicionar classe condicional ao `<CommandItem>` quando fixado:
- `bg-primary/5` (background sutil) + `border-l-2 border-l-primary` (barra lateral) — sinaliza estado "já está nos seus fixados" sem competir com a seleção (`data-selected`).
- Manter contraste do texto para não prejudicar leitura.

**3. Reforço no `PinToggleButton`**

Já existe troca de ícone. Melhorar:
- Quando `pinned`, manter `PinOff` mas adicionar `title`/`tooltip` "Desafixar do Cmd+K (já fixado)".
- `aria-label` permanece descritivo (já está). Sem mudança de comportamento.

**4. Acessibilidade**

- O badge "Fixado" é decorativo visualmente, mas o screen reader já recebe info via `aria-pressed` do `PinToggleButton`. Para garantir, marcar o badge com `aria-hidden="true"` (info redundante para SR).
- Sem mudança em anúncios SR — atalho `Cmd/Ctrl+D` continua funcionando e o LiveAnnouncer já informa "fixado/desafixado".

**5. Cobertura nas 4 seções de resultados**

`ResultsSection` agrupa por: Pessoas, Objetivos, Feedbacks, Treinamentos. Aplicar o badge/realce uniformemente em todas — função helper `renderPinnedDecoration(pinned)` no mesmo arquivo para evitar duplicação.

### Mudanças

**Modificados:**

- `src/components/layout/global-search/ResultsSection.tsx`:
  - Helper local `pinnedItemClass(pinned)` retornando classes condicionais.
  - Helper local `<PinnedBadge />` renderizando o badge inline com ícone `Pin` + "Fixado" + `aria-hidden`.
  - Em cada `<CommandItem>` dos 4 grupos: aplicar classes condicionais e renderizar badge entre label e sublabel quando `isPinned(...)`.

- `src/components/layout/global-search/PinToggleButton.tsx`:
  - Adicionar `title` no `<button>` que reflete estado (`"Desafixar do Cmd+K"` / `"Fixar no Cmd+K"`).
  - Sem mudança de comportamento ou aria.

**Sem mudança em:** hooks de favoritos, `PinnedSection` (já é toda fixada), `RecentsSection` (já filtra fixados), `GlobalSearch.tsx`, `dndA11y`.

**Novos:**

- `src/components/layout/global-search/__tests__/ResultsSection.pinned-indicator.test.tsx`:
  - Render `ResultsSection` com `isPinned` mockado para retornar `true` em um dos resultados.
  - Confirma que o item fixado tem badge "Fixado" visível no DOM.
  - Confirma classe `border-l-primary` (ou marcador equivalente) presente no item fixado e ausente nos demais.
  - Confirma que `PinToggleButton` mostra `PinOff` e tem `title` "Desafixar do Cmd+K".
  - Item não-fixado não recebe badge nem realce.

### Critérios de sucesso

- Resultados já fixados aparecem com badge "Fixado" + barra lateral primária no Cmd+K.
- Distinção visual clara em < 1 fixação visual ("scan-and-skip").
- Tooltip do botão de pin reflete o estado atual.
- Sem regressão nos testes existentes (`GlobalSearch.test.tsx`, `GlobalSearch.keyboard-reorder.test.tsx`, etc.).
- Novo teste passa.
- Acessibilidade preservada: SR continua recebendo info via `aria-pressed`; badge é `aria-hidden`.

### Detalhes técnicos

- **Por que badge + barra lateral em vez de só ícone**: badge textual é escaneável; barra lateral cria âncora visual periférica. Combinados, eliminam o risco de o usuário não notar.
- **Por que `bg-primary/5` em vez de tom mais forte**: precisa ser perceptível sem competir com `data-selected` (que já usa `bg-accent`). Tons baixos preservam hierarquia visual.
- **Por que `aria-hidden` no badge**: `PinToggleButton` já tem `aria-pressed` que comunica o mesmo estado para SR; duplicar geraria ruído.
- **Por que não em `RecentsSection`**: ela já filtra fixados (`filteredRecents`); o caso de uso não existe lá.

### Fora de escopo

- Animação ao mudar estado fixado/não-fixado dentro do Cmd+K — pedido foca em indicação estática.
- Mudar ordenação para empurrar fixados ao topo dos resultados — alteraria UX de busca; fora do escopo.
- Atalho dedicado para "ir aos fixados" a partir de um item fixado encontrado na busca — `Cmd+K` já mostra a seção fixada quando query vazia.

