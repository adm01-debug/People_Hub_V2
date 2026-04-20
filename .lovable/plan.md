

## Indicador visual de conexão realtime no header

Adicionar um ponto colorido (verde/amarelo/vermelho) no header que reflete o estado agregado de todos os canais realtime ativos.

### Arquitetura

1. **`src/hooks/useRealtimeStatus.ts`** (novo) — hook global via React Context que:
   - Expõe `registerChannel(name)` / `updateStatus(name, status)` / `unregisterChannel(name)`.
   - Mantém um `Map<string, RealtimeStatus>` interno.
   - Computa estado agregado: `connected` (todos SUBSCRIBED), `reconnecting` (algum em CHANNEL_ERROR/TIMED_OUT), `disconnected` (nenhum canal ativo ou todos em erro).
   - Provider adicionado em `App.tsx`, envolve as rotas autenticadas.

2. **`src/lib/realtime.ts`** (modificação mínima) — `createRealtimeChannel` aceita um callback opcional `onGlobalStatus` ou, mais limpo: exportar um event emitter simples (`realtimeStatusEmitter`) que emite `{ name, status }` em cada mudança. O hook se inscreve nele. Isso evita prop drilling e mantém o factory desacoplado do React.

   Emitter mínimo:
   ```ts
   type Listener = (name: string, status: RealtimeStatus) => void;
   const listeners = new Set<Listener>();
   export const realtimeStatusEmitter = {
     on: (fn: Listener) => { listeners.add(fn); return () => listeners.delete(fn); },
     emit: (name: string, status: RealtimeStatus) => listeners.forEach(fn => fn(name, status)),
   };
   ```
   Chamar `emit` dentro do `subscribe` callback (em SUBSCRIBED, CHANNEL_ERROR, TIMED_OUT, CLOSED) e no `unsubscribe` interceptor (emit CLOSED).

3. **`src/components/layout/RealtimeStatusDot.tsx`** (novo) — componente visual:
   - Consome `useRealtimeStatus()`.
   - Renderiza um `<span>` circular de 8×8px com cores:
     - Verde (`bg-emerald-500`) + pulso suave → `connected`
     - Amarelo (`bg-amber-500`) + animação pulse → `reconnecting`
     - Vermelho (`bg-red-500`) → `disconnected`
   - Tooltip (via existing `Tooltip` component) mostrando texto: "Conectado", "Reconectando…", "Desconectado".
   - `aria-label` acessível com o status em texto.

4. **`src/components/layout/AppHeader.tsx`** (modificação) — inserir `<RealtimeStatusDot />` na área de ações, antes do `NotificationsBell`.

### Detalhes técnicos

- O emitter em `realtime.ts` é vanilla JS (não React), sem dependências externas.
- O hook `useRealtimeStatus` usa `useSyncExternalStore` para assinar o emitter — garante re-renders consistentes.
- Canais são rastreados por nome. Quando `unsubscribe` é chamado (cleanup), o canal é removido do mapa — se não sobrar nenhum canal, estado = `disconnected` (normal em logout/sem dados, então o dot pode ficar oculto quando não há canais registrados).
- Decisão: dot fica **invisível** quando 0 canais ativos (pré-login ou página sem realtime). Aparece apenas quando >= 1 canal existe.

### Arquivos modificados

| Arquivo | Ação |
|---------|------|
| `src/lib/realtime.ts` | Adicionar `realtimeStatusEmitter` + emits nos callbacks |
| `src/hooks/useRealtimeStatus.ts` | Novo — hook com `useSyncExternalStore` |
| `src/components/layout/RealtimeStatusDot.tsx` | Novo — dot visual |
| `src/components/layout/AppHeader.tsx` | Inserir `<RealtimeStatusDot />` |
| `src/components/layout/index.ts` | Exportar `RealtimeStatusDot` |

### Validação

1. Abrir Dashboard (logado) → dot verde aparece ao lado do sino de notificações.
2. DevTools → Network → Offline → dot fica amarelo com pulse após ~1s (primeiro erro), tooltip "Reconectando…".
3. Voltar para No throttling → dot volta a verde quando SUBSCRIBED.
4. Logout → dot desaparece (0 canais).

