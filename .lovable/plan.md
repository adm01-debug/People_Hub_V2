

## Tela dedicada de gerenciamento de buscas fixadas

Nova rota `/configuracoes/favoritos` com UI completa para gerenciar pinned searches: lista reordenável, remoção individual/em massa, e indicador de status de sincronização (assumindo que a sync backend da iteração anterior será aprovada — caso contrário, indicador degrada para "local apenas").

### Arquitetura da tela

```text
/configuracoes/favoritos
├─ Header
│  ├─ Título + descrição
│  ├─ Badge de status: ● Sincronizado | ◐ Sincronizando | ○ Local apenas | ⚠ Erro
│  └─ Botão "Limpar tudo" (com confirm dialog)
├─ Toolbar
│  ├─ Filtro por tipo (chips: Todos · Pessoas · Objetivos · Feedbacks · Treinos · Comandos)
│  ├─ Busca local (input filtra por label/sublabel)
│  └─ Contador "X de 10 favoritos"
├─ Lista (DnD vertical)
│  └─ Para cada item:
│     ├─ Handle GripVertical (drag)
│     ├─ Ícone do kind + tone color
│     ├─ Label + sublabel
│     ├─ Badge do tipo
│     ├─ Botão "Abrir" (navega ao path)
│     └─ Botão "Remover" (lixeira)
└─ Empty state (quando vazio)
   └─ Ilustração + CTA "Abrir Cmd+K para começar a fixar"
```

### Componentes a criar

| Arquivo | Responsabilidade |
|---|---|
| `src/pages/PinnedSearches.tsx` | Página completa, monta header/toolbar/lista/empty |
| `src/components/pinned/PinnedListItem.tsx` | Linha sortable (reusa padrão de `SortablePinnedRow`) |
| `src/components/pinned/SyncStatusBadge.tsx` | Pill com cor + ícone + tooltip explicativo |
| `src/components/pinned/PinnedFilters.tsx` | Chips de filtro por kind |

### Roteamento

- Adicionar rota em `src/App.tsx`: `/configuracoes/favoritos` dentro de `<Protected>`.
- Configurações já tem subrotas (`/configuracoes/*`) — a página vai funcionar como tab/subrota dentro de `Configuracoes.tsx`, ou rota standalone (decisão: standalone, mais focada).
- Adicionar link no `AppSidebar` sob "Configurações" → "Favoritos" (ou item próprio com ícone `Star`).
- Atalho rápido: comando no Cmd+K → "Gerenciar favoritos" abre a tela.

### Status de sincronização

Estados possíveis exibidos no `SyncStatusBadge`:

| Estado | Cor | Ícone | Tooltip |
|---|---|---|---|
| `synced` | success | `CloudCheck` | "Sincronizado entre dispositivos · última sync: há Xs" |
| `syncing` | info | `Cloud` (pulse) | "Sincronizando..." |
| `local_only` | warning | `CloudOff` | "Sincronização backend não disponível · favoritos salvos só neste dispositivo" |
| `error` | destructive | `CloudAlert` | "Erro ao sincronizar · clique para tentar novamente" |

O hook `usePinnedSearches` será estendido para expor `{ syncStatus, lastSyncedAt, retrySync }`. Se a iteração de sync backend ainda não tiver sido aprovada, o badge fica permanentemente em `local_only` com mensagem explicativa.

### Interações

- **Reorder**: drag pelo handle (mesma lib `@dnd-kit/sortable`) → persiste imediatamente.
- **Remover individual**: botão lixeira → confirm inline (botão vira "Confirmar?" por 3s) → chama `unpin`.
- **Limpar tudo**: AlertDialog → "Remover todos os N favoritos?" → chama `clear`.
- **Abrir item**: clica no card ou botão → `navigate(item.path)`.
- **Filtrar por tipo**: clicar em chip filtra a lista (estado local, não persiste).
- **Buscar**: input filtra `label`/`sublabel` (case-insensitive, normalizado).
- **Empty state**: botão CTA dispara abertura do Cmd+K (custom event ou navega para `/dashboard?openCmdk=1`).

### Acessibilidade

- Lista anunciada via `LiveAnnouncer` em mudanças (ex.: "Favorito Ana Silva removido", "Reordenado para posição 2").
- Reorder por teclado: handle focável, Espaço/Enter para pegar, ↑↓ para mover, Espaço para soltar (já vem do `@dnd-kit/sortable` com `KeyboardSensor`).
- Botões com `aria-label` claros.
- Confirm dialogs com foco trap (Radix AlertDialog padrão do projeto).

### Edge cases

| Cenário | Tratamento |
|---|---|
| Lista vazia | Empty state com CTA |
| Filtro sem resultados | "Nenhum favorito do tipo X" + botão "Limpar filtro" |
| Item com `path` quebrado (404) | Não tratado proativamente; navegação cai no NotFound |
| Limite de 10 atingido (info) | Contador "10 de 10" em destaque amarelo |

### Fora de escopo

- Sem editar `label`/`sublabel` dos favoritos (vêm da fonte; renomear seria confuso).
- Sem agrupar por tipo automaticamente (filtros chips bastam).
- Sem export/import de favoritos.
- Sem mudanças no `PinnedSection` do Cmd+K (continua funcional).

