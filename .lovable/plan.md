

## Mostrar contador de não lidas ao lado do Switch quando ativo

Pequeno ajuste em `src/pages/Notificacoes.tsx`: exibir o badge com a contagem de não lidas (respeitando busca + categoria atual) ao lado do `Label` do Switch "Apenas não lidas", apenas quando `unreadOnly === true`.

### Mudanças (apenas `src/pages/Notificacoes.tsx`)

**1. Calcular contagem de não lidas no escopo atual (busca + categoria)**

Adicionar um `useMemo` simples:
```tsx
const unreadCountInScope = useMemo(
  () => notifications.filter(
    (n) => !n.read
      && (category === "all" || categoryOf(n.type) === category)
      && matchesQuery(n, normalizedQuery),
  ).length,
  [notifications, category, normalizedQuery],
);
```

**2. Renderizar o badge condicionalmente ao lado do Label**

```tsx
<Label htmlFor="unread-only" className="text-sm cursor-pointer flex items-center">
  Apenas não lidas
  {unreadOnly && renderCountBadge(unreadCountInScope)}
</Label>
```

### Critérios de sucesso
- Switch desligado → apenas o texto "Apenas não lidas" (sem badge).
- Switch ligado → badge com a contagem de não lidas que correspondem à busca + categoria atual.
- Contagem reativa a mudanças em busca, categoria e marcações de leitura/não leitura.

### Fora de escopo
- Mexer em tabs, lista, ou em `useNotifications`.
- Mostrar contador também quando o Switch estiver desligado.

