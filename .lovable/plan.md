
Implementar LiveAnnouncer global + hook useAnnounce para anúncios a leitores de tela.

## Arquivos novos
- `src/components/a11y/LiveAnnouncer.tsx` — provider com 2 regiões aria-live (polite + assertive), portal no body, contexto expõe `announce(msg, priority?)`.
- `src/hooks/useAnnounce.ts` — hook fino que consome o contexto e retorna `announce`.

## Implementação
**LiveAnnouncer.tsx**
- Context com `announce: (message: string, priority?: "polite" | "assertive") => void`.
- Estado interno: `{ politeMsg, assertiveMsg }`.
- Ao chamar `announce`, set msg correspondente, depois `setTimeout(()=>clear, 1000)` para permitir re-anúncio da mesma string (toggle vazio→texto força SR a falar).
- Render: 2 divs `sr-only` com `role="status"` (polite) e `role="alert"` (assertive), `aria-live`, `aria-atomic="true"`.
- Fallback seguro: se `useAnnounce` for chamado fora do provider, retorna no-op (não quebra testes/SSR).

**useAnnounce.ts**
```ts
export function useAnnounce() {
  const ctx = useContext(LiveAnnouncerContext);
  return ctx?.announce ?? (() => {});
}
```

## Integração
- `src/App.tsx`: envolver as Routes com `<LiveAnnouncer>` (dentro de TooltipProvider, fora do Router não importa).

## Pontos de uso iniciais (mínimo viável pra valer a pena)
1. `useNotifications` — ao receber nova notificação realtime: `announce("Nova notificação: " + title)`.
2. `useFeedbacks` (mutations de criar/responder) — `announce("Feedback enviado")`.
3. Toaster sonner — não tocar (já tem role=status nativo).

Demais hooks/forms ficam para etapas futuras — escopo desta etapa é a infra + 1-2 consumidores reais pra provar o circuito.

## Validação
- Rodar `npx vitest run` — nada deve quebrar (hook é no-op fora do provider).
- Adicionar 1 teste em `src/test/a11y/` que monta `<LiveAnnouncer>` + componente que chama `announce("oi")` e asserta que aparece em `[role=status]`.
- Manual: ativar VoiceOver/NVDA, criar feedback → ouvir "Feedback enviado".

## Modo
Default (3 arquivos novos, 3 edits, rodar vitest).
