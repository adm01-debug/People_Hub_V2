
Histórico de buscas recentes no Cmd+K: ao abrir com input vazio, mostrar últimos 5 itens clicados, persistidos em localStorage.

## Abordagem

### 1. Novo hook `src/hooks/useRecentSearches.ts`
- Tipo `RecentItem`: `{ id, kind: 'profile'|'objective'|'feedback'|'training'|'command', label, sublabel?, path, ts }`.
- Estado `items: RecentItem[]` lido de `localStorage` (chave `hr:recent-searches:v1`), parsing seguro.
- `add(item)`: dedup por `id+kind`, prepend, slice(0,5), persistir.
- `clear()`: zera + remove chave.
- Retorna `{ items, add, clear }`.

### 2. Editar `src/components/layout/GlobalSearch.tsx`
- Importar `useRecentSearches`.
- Criar helper `recordAndGo(item, path)` que chama `add(item)` antes de `go(path)`. Substituir todos os `onSelect={() => go(...)}` em colaboradores/objetivos/feedbacks/treinamentos por `recordAndGo` com payload tipado. Comandos rápidos NÃO entram no histórico (são ações, não navegação a item) — manter `go` direto. (decisão simples; se quisermos depois inclui-los, basta mudar.)
- Quando `!isCommandMode && query.trim() === ""`:
  - Se `items.length > 0`: renderizar `CommandGroup heading="Recentes"` com cada item (ícone por `kind`), `onSelect={() => go(item.path)}`.
  - Botão "Limpar histórico" via `CommandItem` no fim do grupo (ícone `Trash2`, `value="limpar histórico recentes"`, `onSelect={clear}` — não fecha o dialog).
  - Abaixo, separador + dica de comandos (já existe no rodapé; manter).
- Quando há `query` ou modo comando: comportamento atual (sem recentes).

### 3. UX detalhes
- Ícones por kind: `User` (profile), `Target` (objective), `MessageSquare` (feedback), `GraduationCap` (training).
- Sublabel já contém info contextual (cargo, período, nomes from→to, tipo).
- Empty state: se `items.length === 0` e input vazio, manter `CommandEmpty` atual ("Nenhum resultado encontrado.") ou trocar por dica `"Comece a digitar ou use '>' para comandos"`. Vou trocar o texto do `CommandEmpty` quando query vazia para essa dica.

## Arquivos
- novo: `src/hooks/useRecentSearches.ts`
- editar: `src/components/layout/GlobalSearch.tsx`

## Validação
- Abrir Cmd+K (vazio) → sem recentes ainda → ver dica.
- Buscar "ana" → clicar colaborador → navega.
- Reabrir Cmd+K → "Recentes" no topo com o colaborador.
- Repetir com objetivo, feedback, treinamento → top 5 mantidos, dedup funciona.
- Clicar "Limpar histórico" → grupo some, dialog continua aberto.
- Recarregar página → recentes persistem.
- Modo comando (`>`) → recentes ocultos.
