

## Botão "Limpar todos" nos fixados do Cmd+K

Adicionar ação para remover todos os itens fixados de uma vez no `PinnedSection`, com confirmação inline para evitar perda acidental.

### Mudanças

| Arquivo | Mudança |
|---|---|
| `src/components/layout/global-search/PinnedSection.tsx` | Adicionar prop `onClearAll: () => void`. No heading, ao lado do badge `N/10`, renderizar botão pequeno "Limpar" (ícone `Trash2`). Ao clicar, alternar para estado `confirming` que mostra "Confirmar?" por ~3s; segundo clique chama `onClearAll`. Anunciar via `useAnnounce` (`"X favoritos removidos"`). |
| `src/components/layout/GlobalSearch.tsx` | Extrair `clear` de `usePinnedSearches()` e passar como `onClearAll` para `<PinnedSection>`. |

### Detalhes UX

- Botão fica oculto se `items.length === 0` (seção já não renderiza).
- Padrão "click-to-confirm" inline (sem `AlertDialog`) — Cmd+K já é um overlay, abrir outro modal por cima é ruim. Mesmo padrão usado em listas de remover.
- `aria-label="Limpar todos os fixados"`; após confirmação, `aria-label="Confirmar remoção de N fixados"`.
- Timeout de 3s reseta o estado `confirming` se o usuário não clicar de novo.
- `onMouseDown`/`stopPropagation` para não disparar seleção do `cmdk`.

### Esqueleto

```tsx
// PinnedSection.tsx
const [confirming, setConfirming] = useState(false);
useEffect(() => {
  if (!confirming) return;
  const t = setTimeout(() => setConfirming(false), 3000);
  return () => clearTimeout(t);
}, [confirming]);

const handleClear = (e: React.MouseEvent) => {
  e.stopPropagation();
  if (!confirming) { setConfirming(true); return; }
  const n = items.length;
  onClearAll();
  announce(`${n} favoritos removidos`);
  setConfirming(false);
};
```

Heading novo:
```tsx
<span className="flex items-center justify-between gap-2">
  <span>Fixados</span>
  <span className="flex items-center gap-2">
    <Badge ...>{items.length} / {MAX_PINNED_ITEMS}</Badge>
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={handleClear}
      className={cn(
        "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-normal hover:bg-muted",
        confirming && "text-destructive"
      )}
    >
      <Trash2 className="h-3 w-3" />
      {confirming ? "Confirmar?" : "Limpar"}
    </button>
  </span>
</span>
```

### Validação

- Cmd+K → seção "Fixados" mostra badge + botão "Limpar".
- Clique 1: muda para "Confirmar?" em vermelho.
- Clique 2 em ≤3s: remove tudo, seção some, anúncio SR. Dashboard `PinnedShortcuts` também esvazia (singleton já sincroniza).
- Não clicar: após 3s volta ao estado normal.
- Sem clique acidental ao navegar com setas (botão fora do `CommandItem`).

### Fora de escopo

- Sem undo/toast (página `/pinned` já tem `AlertDialog` completo se o usuário precisar de mais segurança).
- Sem atalho de teclado dedicado.
- Sem teste unitário nesta iteração.

