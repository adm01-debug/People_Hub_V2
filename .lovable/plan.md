

## Tooltip no botão de alto contraste

Envolver o botão de alto contraste no `AppHeader` com um `Tooltip` (Radix, já disponível em `src/components/ui/tooltip.tsx` e com `TooltipProvider` montado no `App.tsx`).

### Mudança

**`src/components/layout/AppHeader.tsx`**

1. Importar `Tooltip`, `TooltipTrigger`, `TooltipContent` de `@/components/ui/tooltip`.
2. Remover o atributo `title` do `<Button>` (vira responsabilidade do Tooltip — evita tooltip nativo duplicado).
3. Envolver o `<Button>` de alto contraste:

```tsx
<Tooltip>
  <TooltipTrigger asChild>
    <Button
      variant="ghost"
      size="icon"
      onClick={handleToggleHighContrast}
      aria-pressed={highContrast}
      aria-label={
        highContrast
          ? "Alto contraste: ativado. Desativar (Alt+Shift+H)"
          : "Alto contraste: desativado. Ativar (Alt+Shift+H)"
      }
    >
      {highContrast ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
      <span className="sr-only">
        Alto contraste {highContrast ? "ativado" : "desativado"}
      </span>
    </Button>
  </TooltipTrigger>
  <TooltipContent side="bottom">
    <p className="font-medium">
      {highContrast ? "Desativar alto contraste" : "Ativar alto contraste"}
    </p>
    <p className="text-xs text-muted-foreground">
      Realça bordas e cores para melhor legibilidade · Atalho: Alt+Shift+H
    </p>
  </TooltipContent>
</Tooltip>
```

### Notas

- `TooltipProvider` já existe no `App.tsx` — sem mudanças globais.
- `aria-label` permanece como fonte primária para leitores de tela; o Tooltip é reforço visual para usuários com mouse.
- Texto do tooltip é dinâmico (reflete estado atual) e inclui o atalho documentado.
- `side="bottom"` evita colisão com a borda superior do header.

### Validação

Hover no ícone Eye/EyeOff no header em qualquer página autenticada → tooltip aparece abaixo do botão com título e descrição. Clique alterna estado e o texto do tooltip atualiza no próximo hover.

