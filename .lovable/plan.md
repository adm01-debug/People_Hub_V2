

## Navegação por teclado nos cards de "Meus favoritos"

### Objetivo

Permitir Tab pelos cards do widget `PinnedShortcuts` no Dashboard e ativar o link (Enter) e o botão de desafixar (Enter/Espaço) com teclado, sem depender de hover para revelar controles.

### Estado atual

Em `src/components/dashboard/PinnedShortcuts.tsx`:
- O `<Link>` já é focável (recebe Tab) e ativa com Enter — OK.
- Os botões de **reordenar** (handle), **buscar similares** e **desafixar** ficam com `opacity-0 group-hover:opacity-100 focus-visible:opacity-100`. Ou seja: tecnicamente já aparecem ao receber foco — **mas só se o foco chegar até eles**.
- Problema real: a ordem natural de Tab passa pelo `<Link>` → handle de drag (`{...attributes} {...listeners}`) → botão buscar → botão desafixar. O `useSortable` injeta `tabIndex={0}` no handle, e o `onClick` do handle faz `e.preventDefault()`, então **Enter/Espaço no handle não faz nada útil** (só ativa drag por teclado do dnd-kit). Isso confunde: o usuário tabula, vê o handle focado, aperta Enter e nada acontece visivelmente.
- Botão de desafixar usa `<Button onClick={...}>` — Enter/Espaço já funcionam (semântica nativa). Só precisa estar visível ao foco — o que já está via `focus-visible:opacity-100`, mas **só nele mesmo**, não nos irmãos. Ou seja: ao tabular do Link para o handle, o handle aparece, mas os outros dois continuam invisíveis até o foco chegar neles individualmente. Confuso visualmente.

### Solução

**1. Revelar todos os controles quando qualquer elemento do card recebe foco**

Trocar a classe de visibilidade dos três botões (handle, buscar, desafixar) de:
```
opacity-0 group-hover:opacity-100 focus-visible:opacity-100
```
para usar `focus-within` no container do card:
```
opacity-0 group-hover:opacity-100 group-focus-within:opacity-100
```

Tailwind já suporta `group-focus-within:` nativamente. Resultado: ao tabular para o `<Link>`, todos os três controles aparecem juntos, sinalizando claramente que são interativos.

**2. Ordem de Tab previsível e sem armadilha no handle de drag**

O handle do `useSortable` precisa continuar focável para o reorder por teclado (Espaço para "pegar", setas para mover) — isso é acessibilidade legítima do dnd-kit. Manter como está, mas:

- Garantir `aria-label="Reordenar {item.label}"` (já existe).
- Adicionar `title` igual ao `aria-label` para tooltip de mouse.
- Ordem visual/DOM atual já é razoável: handle (top-left), Link (corpo), buscar (top-right antes de X), desafixar (top-right). A ordem de Tab segue o DOM: handle → Link → buscar → desafixar. Aceitável.

**3. Confirmar Enter/Espaço no botão de desafixar**

`<Button>` do shadcn é `<button type="button">` nativo — Enter e Espaço já disparam `onClick`. Nenhuma mudança de código necessária; o teste novo cobre regressão.

**4. Anel de foco visível**

Os botões de ícone do shadcn já têm `focus-visible:ring-2 focus-visible:ring-ring` via variantes. O `<Link>` precisa garantir o mesmo — já tem `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`. OK.

### Mudanças

**Modificados:**
- `src/components/dashboard/PinnedShortcuts.tsx` — trocar `focus-visible:opacity-100` por `group-focus-within:opacity-100` nos três botões (handle de drag, buscar similares, desafixar). Adicionar `title` no handle.

**Sem mudança em:** `usePinnedSearches`, hook de DnD, estilos globais.

**Novos:**
- `src/test/regressions/dashboard-pinned-keyboard-nav.test.tsx`:
  - Tab a partir de antes do widget chega no `<Link>` do primeiro card e Enter navega (verificado via `useNavigate` mock).
  - Tab continua para handle, buscar, desafixar do mesmo card antes de ir ao próximo.
  - Espaço ou Enter no botão "Desafixar" remove o item do estado (`usePinnedSearches.unpin` chamado).
  - Ao focar qualquer elemento do card, os três controles ficam visíveis (computed style `opacity: 1` via `group-focus-within`).

### Critérios de sucesso

- Tab percorre cards em ordem previsível: handle → link → buscar → desafixar → próximo card.
- Enter no `<Link>` navega para `item.path`.
- Enter ou Espaço no botão "Desafixar" remove o card.
- Ao focar qualquer parte de um card, os três controles aparecem juntos (não só o focado).
- Anel de foco visível em todos os elementos interativos.
- Sem regressão na suíte existente; novo teste passa.

### Detalhes técnicos

- **`group-focus-within` vs `focus-visible` por elemento**: `focus-within` no container revela todos os controles juntos quando qualquer descendente tem foco — bem mais claro visualmente que cada controle aparecer isolado conforme o Tab avança.
- **Por que não trocar handle para `tabIndex={-1}`**: removeria o reorder por teclado, que é uma feature de a11y do dnd-kit. O preço é que o handle "não faz nada visível" no Enter — mitigado pelo `aria-label` explicativo e pelo fato de Espaço ativar o modo drag.
- **Testes via `userEvent.tab()`**: já é o padrão no projeto (ver `GlobalSearch.keyboard-reorder.test.tsx`).

### Fora de escopo

- Atalho global "ir para favoritos" — escopo é navegação dentro do widget.
- Reorder por teclado no widget do Dashboard — já existe no Cmd+K e na página `/configuracoes/favoritos`, e o widget herda do dnd-kit por baixo.
- Reordenar a sequência DOM dos botões — atual já segue uma lógica espacial defensável.

