

## Fallback automático para reordenação quando o DnD falha

### Objetivo

Detectar quando o drag-and-drop por mouse/touch falha (erro no `@dnd-kit`, sensores indisponíveis, contexto bloqueado por extensão, motion-reduce extremo) e oferecer ao usuário uma alternativa por setas + botões — mantendo a persistência server-side já existente, então a ordem sobrevive a reload em qualquer dispositivo.

### Diagnóstico do estado atual

- `PinnedSearches.tsx` (`/configuracoes/favoritos`): usa `@dnd-kit` com `PointerSensor` + `KeyboardSensor`. Não há captura de erro nem detecção de falha.
- `PinnedSection.tsx` (Cmd+K): mesma stack, com Alt+↑↓ já implementado como caminho keyboard-only.
- `usePinnedSearches.reorder()` já é a única operação de mutação de ordem — DnD, Alt+seta e qualquer fallback convergem para ela. `schedulePush` server-side dispara automaticamente, garantindo persistência cross-device.

Portanto: o "fallback" é puramente sobre **detectar a falha + oferecer UI alternativa**. A camada de persistência não muda.

### Sinais de falha detectáveis

1. **Erro lançado pelo `@dnd-kit`** durante `onDragStart`/`onDragEnd` — capturável via `ErrorBoundary` em volta do `DndContext`.
2. **Sensores indisponíveis**: `PointerEvent` ausente (browsers muito antigos), ou `pointerdown` no handle não dispara `onDragStart` em até 800ms (handle clicado mas DnD não inicia).
3. **Usuário tentou arrastar 3× sem sucesso** (drag inicia mas `onDragEnd` chega com `over === null` toda vez) — heurística de fricção.
4. **Manual override**: usuário clica em "Usar setas" no aviso para forçar o modo, sem precisar falhar antes.
5. **`prefers-reduced-motion: reduce`** + flag de usuário "preferir teclado" (opcional — fora de escopo se não pedido).

Sinais 1, 2 e 3 ativam o fallback automaticamente. Sinal 4 é opt-in manual visível sempre.

### Solução

#### 1. Novo componente `PinnedReorderControls.tsx`

Botões inline em cada linha do fixado (mostrados apenas quando o modo fallback está ativo OU em telas touch < 640px onde DnD é notoriamente frágil):

- `↑` (Mover para cima) — desabilitado no índice 0
- `↓` (Mover para baixo) — desabilitado no último
- `⇈` (Mover para o topo) — colapsado em menu "Mais" se espaço apertar
- `⇊` (Mover para a base) — idem

Cada botão chama `reorder(...)` direto via prop, anuncia via `useAnnounce` ("X movido para posição N de M"), e foca o próximo botão da mesma linha após a ação para permitir múltiplas movimentações sem re-Tab.

#### 2. Detector de falha `useDndFallbackDetection.ts` (novo hook)

Estado: `'auto' | 'forced-on' | 'forced-off'`. Persistido em `localStorage` (`hr:pinned-dnd-fallback:v1`) para sobreviver reload — se usuário ligou manualmente, fica ligado.

Heurísticas no modo `'auto'`:
- Conta `failedDragAttempts` em ref (incrementa quando `onDragEnd` retorna sem `over`). Em ≥3 falhas consecutivas em 60s → ativa fallback e dispara toast "Reordenação por arrastar parece não estar funcionando. Ativamos os botões de seta.".
- Watchdog de `pointerdown` no handle: se `onDragStart` não chega em 800ms → conta como falha do sensor.
- Reset do contador a cada drag bem-sucedido (`onDragEnd` com `over` válido e `active.id !== over.id` ou cancelamento intencional via Esc).

API:
```ts
const { fallbackActive, source, enableFallback, disableFallback, recordDragOutcome, recordHandleActivation } = useDndFallbackDetection();
```

#### 3. ErrorBoundary localizado em volta do `DndContext`

Componente `<DndErrorBoundary>` que envolve `DndContext` em ambas as telas. Em caso de erro:
- Log via `console.error` + chamada a `enableFallback("error")`.
- Re-renderiza o `SortableContext` (filhos) **sem** o `DndContext` — apenas a UI estática + os botões de fallback. Ordem continua editável, persistência continua funcionando.
- Banner persistente "Modo arrastar indisponível. Use os botões para reordenar." com link "Tentar novamente" (reseta o boundary e o estado para `'auto'`).

#### 4. Aviso visual `DndFallbackBanner.tsx`

Mostrado em `PinnedSearches.tsx` (não no Cmd+K — espaço apertado e Alt+seta já cobre) quando `fallbackActive === true`:

- Estilo `Alert` (variant info), ícone `MousePointerOff`.
- Texto: "Reordenação por arrastar está indisponível. Use os botões ↑/↓ ao lado de cada item ou as teclas Alt+↑/↓ no Cmd+K."
- Botão "Tentar arrastar novamente" → `disableFallback()` + reseta contador.
- Quando `source === "manual"`, texto muda para "Modo botões ativo (você ativou)" + botão "Voltar para arrastar".
- `role="status"` `aria-live="polite"` para anunciar a transição.

#### 5. Toggle manual nas configurações da página

Em `PinnedSearches.tsx`, adicionar pequeno controle ao lado do header "Pesquisas fixadas":
- `<button>` "Modo arrastar" / "Modo botões" com ícone — toggle visível sempre, permitindo opt-in sem precisar falhar.
- Estado refletido pelo hook (`forced-on` / `forced-off` / `auto`).

#### 6. Integração com `SortablePinnedRow.tsx`

Renderizar `<PinnedReorderControls>` inline ao lado do handle:
- Quando `fallbackActive === true`: handle visualmente atenuado (`opacity-40`) e `aria-disabled`, controles de seta visíveis e funcionais.
- Quando `fallbackActive === false`: handle normal, controles ocultos (mas presentes no DOM com `sr-only` — descoberta por leitor de tela como caminho alternativo sempre disponível).

Isso garante: mesmo sem o fallback "ativo", usuário de leitor de tela tem botões `↑/↓` rotulados acessíveis na linha.

#### 7. Persistência da ordem após reload

Já existe via `usePinnedSearches.reorder` → `setPinnedState` → `localStorage` + `schedulePush` → `replace_user_pinned` RPC. Nenhum trabalho novo aqui — só validar nos testes que o caminho dos botões dispara o mesmo pipeline.

### Mudanças

**Novos:**
- `src/hooks/useDndFallbackDetection.ts` — hook com singleton-state + persistência localStorage.
- `src/components/pinned/PinnedReorderControls.tsx` — botões ↑/↓/⇈/⇊ por linha.
- `src/components/pinned/DndErrorBoundary.tsx` — boundary que ativa fallback em erro.
- `src/components/pinned/DndFallbackBanner.tsx` — alerta com toggle.
- `src/test/regressions/pinned-dnd-fallback.test.tsx` — testes:
  - 3 falhas consecutivas ativam fallback automaticamente.
  - Erro no DnD ativa boundary + fallback + UI ainda funcional via botões.
  - Botão ↑ chama `reorder` com índices corretos.
  - Toggle manual liga/desliga e persiste em `localStorage`.
  - Reload simulado (re-mount) preserva ordem (via `usePinnedSearches`) e estado do fallback.
  - Anúncio SR PT-BR em cada movimento.

**Modificados:**
- `src/pages/PinnedSearches.tsx` — envolver `DndContext` em `DndErrorBoundary`, adicionar `DndFallbackBanner` e toggle no header, passar `fallbackActive` para os rows.
- `src/components/pinned/PinnedListItem.tsx` — renderizar `PinnedReorderControls`, alternar visibilidade do handle conforme `fallbackActive`.
- `src/components/layout/global-search/PinnedSection.tsx` — envolver `DndContext` em `DndErrorBoundary` (sem banner, espaço apertado); ao ativar fallback, desabilitar handles e mostrar mini-dica "Use Alt+↑/↓".
- `src/components/layout/global-search/SortablePinnedRow.tsx` — receber `fallbackActive` e renderizar controles `sr-only` para SR mesmo sem fallback ativo.
- `src/components/layout/KeyboardShortcutsDialog.tsx` — adicionar nota sobre o modo fallback.
- `src/lib/storage-keys.ts` — registrar nova chave `pinnedDndFallback`.

**Sem mudança em:** `usePinnedSearches.ts`, `serverSync.ts`, schema do banco — pipeline de persistência já cobre.

### Critérios de sucesso

- Forçar erro em `onDragEnd` (mock no teste) → boundary captura, banner aparece, botões ↑/↓ visíveis e funcionais, ordem persiste após re-mount.
- 3 drags consecutivos sem `over` → toast aparece, fallback ativa, botões disponíveis.
- Reload com fallback ativado manualmente → estado persiste (`localStorage`).
- Reorder via botão dispara `schedulePush` → badge "Sincronizando" → "Sincronizado · via servidor".
- Cross-device: reorder via botão em desktop reflete em mobile via Realtime.
- Leitor de tela anuncia cada movimento em PT-BR.
- Botão "Tentar arrastar novamente" reativa DnD limpo.
- Modo manual sobrevive a reload e logout/login (chave por origem, não por user — comportamento desejado já que é preferência de UX, não dado pessoal).
- Suíte de testes existente sem regressão; novos testes passam.

### Detalhes técnicos

- ErrorBoundary precisa ser de classe (React não tem hook equivalente). Mantém `componentDidCatch` mínimo: log + `enableFallback("error")` + render fallback UI.
- Watchdog de 800ms: usa `setTimeout` agendado em `pointerdown` no handle, cancelado se `onDragStart` chegar a tempo. Threshold conservador para não disparar em throttle de CPU.
- Contador de falhas em `useRef` com timestamp; janela deslizante de 60s para evitar acumulação eterna.
- `recordDragOutcome("success" | "no-drop" | "cancelled")` chamado em `onDragEnd`/`onDragCancel`.
- Toggle manual usa o mesmo singleton para sincronizar entre Cmd+K e página.
- Modo `forced-off` desliga até a heurística automática — útil se usuário rejeitar o fallback proposto.
- Telas touch < 640px **não** ativam fallback automaticamente (usuário pode preferir long-press); só por opt-in ou erro real.

### Fora de escopo

- Animações de transição na reordenação por botão (Framer Motion) — pode entrar em iteração futura.
- Persistir `forced-on/off` por usuário no servidor — preferência local é suficiente; cada device pode ter UX diferente.
- Detectar especificamente quais extensões/contextos quebram DnD — heurística de falhas cobre todos os casos sem precisar enumerar causas.
- Substituir `@dnd-kit` por outra lib em caso de falha repetida — over-engineering.

