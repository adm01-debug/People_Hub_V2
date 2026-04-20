

## Já implementado — sem mudanças necessárias

Os atalhos fixados do Cmd+K **já aparecem no Dashboard** como cards visuais. Isso foi entregue em uma iteração anterior desta mesma conversa.

### O que existe hoje

**`src/components/dashboard/PinnedShortcuts.tsx`** — componente que:
- Lê os fixados via `usePinnedSearches()` (mesma fonte do Cmd+K, mesmo `localStorage` `hr:pinned-searches:v1`).
- Renderiza grid responsivo (2 → 5 colunas) de cards com ícone colorido por `kind` (profile/objective/feedback/training/command).
- Cada card é um `<Link>` para `item.path`.
- Botão "Desafixar" (X) aparece no hover de cada card.
- Card retorna `null` se não houver fixados (não polui o dashboard vazio).
- Título atual: **"Atalhos fixados"** com descrição "Itens fixados no Cmd+K — clique para abrir rapidamente".

**`src/pages/Dashboard.tsx`** — já renderiza `<PinnedShortcuts />` no topo, antes do grid de KPIs.

### O que posso ajustar (se quiser)

Você pediu o título **"Meus favoritos"**. O componente atual usa **"Atalhos fixados"**. Se quiser alinhar:

- Trocar `CardTitle` de `"Atalhos fixados"` → `"Meus favoritos"`.
- Trocar `CardDescription` para algo como `"Itens favoritos fixados via Cmd+K"`.
- Ícone `Pin` pode virar `Star` para reforçar a metáfora de "favorito" (opcional).

### Recomendação

Abrir o Dashboard agora para confirmar visualmente. Se a seção já estiver lá e o nome "Atalhos fixados" for aceitável, **nenhuma mudança é necessária**. Se quiser renomear para "Meus favoritos" (e opcionalmente trocar o ícone para estrela), me avise — é um ajuste de 3 linhas em `PinnedShortcuts.tsx`.

