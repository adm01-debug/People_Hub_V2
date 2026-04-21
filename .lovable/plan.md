

## Contador "X de 10 fixados" no Cmd+K

Adicionar badge na seção "Fixados" do `CommandDialog` mostrando o uso do limite (10 itens, definido em `usePinnedSearches.MAX_ITEMS`).

### Mudança

**`src/components/layout/global-search/PinnedSection.tsx`**

Substituir o `heading="Fixados"` simples do `CommandGroup` por um heading customizado que combina label + badge contador.

```tsx
const MAX_PINNED = 10;
const atLimit = items.length >= MAX_PINNED;

<CommandGroup
  heading={
    <span className="flex items-center justify-between gap-2">
      <span>Fixados</span>
      <Badge
        variant={atLimit ? "destructive" : "secondary"}
        className="h-4 px-1.5 text-[10px] font-normal"
        aria-label={`${items.length} de ${MAX_PINNED} itens fixados${atLimit ? ", limite atingido" : ""}`}
      >
        {items.length} / {MAX_PINNED}
      </Badge>
    </span>
  }
>
```

### Detalhes

- **Cor do badge**: `secondary` (neutra) abaixo do limite; `destructive` quando `items.length === 10`.
- **Tipo do `heading`**: `cmdk` aceita `ReactNode` em `heading` (já confirmado no projeto via `[cmdk-group-heading]` styles em `command.tsx`).
- **Constante**: extrair `MAX_PINNED = 10` no topo do arquivo. Manter em sincronia com `usePinnedSearches.ts` (mesmo valor); como é exibição cosmética, duplicar a constante é aceitável — alternativamente, exportar `MAX_ITEMS` do hook como `MAX_PINNED_ITEMS` e importar (preferido para single source of truth).
- **Decisão**: exportar `MAX_PINNED_ITEMS` de `usePinnedSearches.ts` e importar em `PinnedSection.tsx`. Sem duplicação.

### Arquivos editados

| Arquivo | Mudança |
|---|---|
| `src/hooks/usePinnedSearches.ts` | Renomear `MAX_ITEMS` para `MAX_PINNED_ITEMS` e exportar |
| `src/components/layout/global-search/PinnedSection.tsx` | Importar `MAX_PINNED_ITEMS` + `Badge`; trocar `heading` por nó com badge |

### Acessibilidade

- `aria-label` no badge anuncia "X de 10 itens fixados, limite atingido" (quando aplicável) — leitor de tela informa contexto sem depender do "/" visual.
- Badge não interativo (sem foco), apenas decorativo + label.

### Fora de escopo

- Sem mudar a tela `/configuracoes/favoritos` (já tem contador "X de 10 favoritos" próprio na toolbar).
- Sem feedback visual no botão de pin quando limite atingido (próxima iteração se desejado — atualmente o pin silenciosamente não adiciona quando cheio).
- Sem toast de aviso ao tentar fixar com limite cheio.

