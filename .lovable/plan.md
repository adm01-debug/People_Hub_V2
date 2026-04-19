
User wants global Cmd+K search across 4 entities. Need to plan UI + data fetching strategy.

Existing assets:
- `cmdk` already installed, `command.tsx` ready with CommandDialog
- Header has space; add a search trigger button
- Profiles, objectives, feedbacks, trainings all readable via existing RLS for current user

Strategy: client-side search over a pre-fetched lightweight index (small dataset typical for HR app). For larger scale we'd debounce server queries — but for this app, prefetch on dialog first open + cache for 60s is simpler and snappier.

Keyboard: Cmd/Ctrl+K opens, arrows navigate (cmdk built-in), Enter selects, Esc closes. Add visible hint badge "⌘K" in trigger.

# Plano — Busca global (Cmd+K)

## 1. Componente `GlobalSearch`
Novo: `src/components/layout/GlobalSearch.tsx`
- Botão no header: ícone Search + texto "Buscar..." + badge `⌘K` (mostra `Ctrl K` no Windows/Linux via `navigator.platform`)
- Dialog usando `CommandDialog` (cmdk) com `CommandInput`, `CommandList`, `CommandEmpty`, `CommandGroup` por categoria
- Atalho global: `useEffect` registra listener `keydown` para `(e.metaKey || e.ctrlKey) && e.key === "k"` → abre dialog (e.preventDefault)
- Esc fecha (cmdk nativo); Enter navega via `useNavigate`
- Setas ↑↓ navegam (cmdk nativo)

## 2. Hook `useGlobalSearchIndex`
Novo: `src/hooks/useGlobalSearchIndex.ts`
- Faz 4 queries em paralelo na **primeira abertura** do dialog (lazy):
  - `profiles`: id, full_name, job_title, avatar_url, department (limit 200)
  - `objectives`: id, title, period, scope, status (limit 200)
  - `feedbacks`: id, message (truncado 80ch), type, created_at, from→full_name, to→full_name (limit 100)
  - `trainings`: id, title, type, duration_minutes (limit 200)
- Cache em memória (module-level) com TTL 60s — evita refetch ao reabrir
- Retorna `{ data, loading, refresh }`
- RLS faz a filtragem natural: usuário só vê o que pode

## 3. Estrutura do Dialog
4 grupos no `CommandList`:
- **Colaboradores** (👤) — avatar, nome, cargo · navega `/feedback?to={id}` ou abre perfil (sem rota dedicada → vai para `/feedback` com prefil)
- **Objetivos** (🎯) — título, período · navega `/metas?highlight={id}`
- **Feedbacks** (💬) — trecho, tipo · navega `/feedback?id={id}`
- **Treinamentos** (📚) — título, tipo · navega `/treinamentos?id={id}`

cmdk filtra automaticamente por `value` prop de cada `CommandItem` — concatenamos campos buscáveis. Empty state: "Nenhum resultado para '{query}'".

## 4. Atalhos visíveis
- No trigger: `⌘K` (mac) / `Ctrl K` (outros)
- No rodapé do dialog: dica `↑↓ navegar · ↵ abrir · esc fechar` (texto pequeno, muted)

## 5. Highlight nas páginas-alvo (opcional mínimo)
Para feedback visual após navegação, leitura de `?highlight={id}` nas páginas-alvo é fora de escopo desta etapa — basta navegar à página da entidade. Adiciono apenas em `/metas` e `/feedback` se trivial; senão, fica para iteração futura.

**Decisão**: nesta etapa só navego para a página correta (sem highlight). Iteração futura pode scroll-into-view + ring.

## 6. Integração
- `AppHeader.tsx`: substituir o spacer por `<GlobalSearch />` à esquerda das ações; em mobile colapsa para ícone só
- Sem mudanças de rota nem RLS

## 7. Entregáveis
1. `src/hooks/useGlobalSearchIndex.ts` (novo)
2. `src/components/layout/GlobalSearch.tsx` (novo)
3. `src/components/layout/AppHeader.tsx` (editado — incluir o componente)
4. `src/components/layout/index.ts` (export do novo)

## Modo necessário
Default mode (2 arquivos novos + 2 edições).
