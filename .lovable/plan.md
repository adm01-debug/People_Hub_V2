

## Atalho de teclado para fixar/desafixar item selecionado no Cmd+K

Adiciona suporte a **Cmd/Ctrl+D** dentro do `CommandDialog` para alternar o pin do item atualmente destacado pela navegação ↑↓ do `cmdk`.

### Como o cmdk expõe o item selecionado

O `cmdk` marca o item ativo via atributo `data-selected="true"` no `[cmdk-item]`. Cada `CommandItem` recebe um `value` único — vou usar esse `value` como ponte para identificar qual item pinnable está selecionado quando o atalho dispara.

### Estratégia

1. **Construir um mapa `value → item pinnable`** (`Map<string, Omit<RecentItem, "ts">>`) com `useMemo`, contendo:
   - Itens fixados (chave: `fixado ${label} ${sublabel}`)
   - Resultados de busca: profiles, objectives, feedbacks, trainings (mesmo `value` usado nos `CommandItem`)
   - **Não inclui** comandos rápidos (não fazem sentido como pin) nem recentes (já são candidatos via search results).

2. **Listener de teclado dentro do dialog**: `useEffect` ativo quando `open === true` que escuta `keydown` em `window`. Quando detecta `(metaKey || ctrlKey) && key === "d"`:
   - `preventDefault()` (evitar bookmark do navegador).
   - Buscar `[cmdk-item][data-selected="true"]` no DOM via `document.querySelector`.
   - Ler `getAttribute("data-value")` (cmdk normaliza o `value` em lowercase nesse atributo).
   - Lookup no mapa (chaves também normalizadas com `.toLowerCase().trim()`).
   - Se encontrar, chamar `togglePin` com o item.

3. **Dica visual**: adicionar texto no rodapé do dialog: `· ⌘D fixar/desafixar` ao lado das outras dicas.

### Mudanças

**`src/components/layout/GlobalSearch.tsx`** apenas:

- Adicionar `pinnableMap` via `useMemo` (depende de `pinnedItems`, `data`).
- Adicionar `useEffect` com listener `keydown` ativo enquanto `open`.
- Helper `getShortcutDLabel()` (mesmo padrão do existente: `⌘D` no Mac, `Ctrl D` no resto).
- Atualizar a barra de dicas no rodapé.

### Não muda

- `usePinnedSearches` (já tem `pin`/`unpin`/`isPinned` — suficientes).
- Estrutura dos `CommandItem`.
- Nada no DnD recém-adicionado.

### Validação

1. Abrir Cmd+K, digitar nome de colaborador, navegar com ↓ até o resultado.
2. `Cmd+D` → ícone pin vira PinOff e item aparece em "Fixados" ao limpar busca.
3. `Cmd+D` novamente no mesmo item selecionado → desafixa.
4. Sem item selecionado (lista vazia) → atalho é no-op silencioso.
5. Em modo comando (`>`) → atalho é no-op (comandos não são pinnable).

