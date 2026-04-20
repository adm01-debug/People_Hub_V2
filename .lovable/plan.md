

## Bug: anúncio "Feedback enviado" não é lido pelo screen reader

### Causa-raiz

Há **dois problemas combinados** no fluxo de envio de feedback:

**1. Conflito de regiões `aria-live="polite"` duplicadas**

`LiveAnnouncer` renderiza um `<div role="status" aria-live="polite">` global. Mas `EmptyState` e `Skeleton` também usam `role="status" aria-live="polite"`. Quando o formulário de feedback é enviado, o `FeedList` pode estar mostrando um `<EmptyState>` (se a aba "received" / "sent" do usuário estiver vazia) ou skeleton durante o re-fetch — esses são lidos antes do anúncio chegar, "engolindo" o `Feedback enviado` em alguns leitores (especialmente NVDA/JAWS, que priorizam regiões já visíveis no DOM).

**2. Janela de `requestAnimationFrame` curta demais frente ao toast Sonner**

O `toast.success("Feedback enviado!")` é disparado imediatamente antes do `announce("Feedback enviado")`. O Sonner injeta um `<li role="status" aria-live="polite">` no DOM ao mesmo tempo. Como ambas as regiões `polite` recebem novo conteúdo no mesmo frame, o leitor de tela frequentemente lê apenas a do toast — que aparece visualmente no topo da árvore de prioridade — e nunca chega ao anúncio do `LiveAnnouncer` (que é limpo em 1s).

### Correções

**Arquivo 1: `src/components/a11y/LiveAnnouncer.tsx`**

- Aumentar a janela visível do anúncio de **1000ms → 3000ms** para garantir que leitores lentos terminem de processar antes do clear.
- Adicionar `aria-relevant="additions text"` para forçar leitores a processarem mudanças de texto, não só de nó.
- Manter as duas regiões mas garantir que sejam os **últimos filhos do body** via `Portal`, fora da árvore de skeletons/empty-states. Isso elimina o conflito com regiões locais.

```tsx
// usar createPortal de react-dom
import { createPortal } from "react-dom";
// ...
{typeof document !== "undefined" && createPortal(
  <>
    <div role="status" aria-live="polite" aria-atomic="true" aria-relevant="additions text" className="sr-only">
      {politeMsg}
    </div>
    <div role="alert" aria-live="assertive" aria-atomic="true" aria-relevant="additions text" className="sr-only">
      {assertiveMsg}
    </div>
  </>,
  document.body,
)}
```

E aumentar timeouts:
```ts
politeTimer.current = setTimeout(() => setPoliteMsg(""), 3000);
assertiveTimer.current = setTimeout(() => setAssertiveMsg(""), 3000);
```

**Arquivo 2: `src/hooks/useFeedbacks.ts`** (`sendFeedback`)

- Promover o anúncio para **`assertive`** (sucesso de ação intencional do usuário merece feedback imediato — cai no `role="alert"` que não compete com toasts).
- Atrasar o `announce` em ~120ms via `setTimeout` para garantir que o toast do Sonner já tenha "consumido" sua janela polite antes do nosso anúncio entrar.
- Usar mensagem mais informativa: `"Feedback enviado para <nome>"` quando possível (lookup leve via `cache?.data` ou via input). Mantemos texto curto se nome não disponível: `"Feedback enviado com sucesso"`.

```ts
toast.success("Feedback enviado!");
setTimeout(() => announce("Feedback enviado com sucesso", "assertive"), 120);
```

**Arquivo 3: `src/components/ui/empty-state.tsx`** e **`src/components/ui/skeletons.tsx`**

Trocar `role="status"` por `role="region"` (ou remover o `role` deixando apenas `aria-busy`/`aria-label`) nesses componentes. `role="status"` deve ser exclusivo de regiões de anúncio dinâmico — usá-lo em estados visuais permanentes polui o canal de live regions.

- `EmptyState`: remover `role="status"` e `aria-live="polite"`. É conteúdo estático visível, não anúncio.
- `Skeletons`: manter `aria-busy="true"` + `aria-label="Carregando conteúdo"`, mas remover `role="status"` e `aria-live="polite"` (o estado de loading já é comunicado pelo `aria-busy`).

### Verificação

Cobertura de teste a adicionar (opcional, em mensagem futura): `src/test/regressions/announce-feedback.test.tsx` que monta `<LiveAnnouncer>` + dispara `sendFeedback` mockado e valida que `screen.getByRole("alert")` contém `"Feedback enviado com sucesso"` após ~150ms.

Validação manual: ativar leitor de tela (VoiceOver/NVDA), enviar um feedback no `/feedback` e confirmar que ouve "Feedback enviado com sucesso" após o toast visual.

### Por que não simplesmente confiar no toast do Sonner

O Sonner já anuncia via `aria-live`, mas:
- O anúncio do toast inclui o texto completo + título do toast container, frequentemente verboso ("Notification — Feedback enviado!").
- Toasts são truncados/removidos quando há outro toast em sequência (ex: notificação chegando via realtime), abortando o anúncio.
- Manter um canal próprio (`LiveAnnouncer`) garante mensagens consistentes e desacopladas da camada visual.

