

## Atalho global Alt+Shift+H já implementado

Esta funcionalidade **já existe no projeto**. Foi adicionada anteriormente nesta mesma conversa e está ativa.

### Estado atual

**`src/hooks/useHighContrastShortcut.ts`** — hook existente que:
- Escuta `keydown` no `window`
- Dispara em `Alt+Shift+H` (usando `e.code === "KeyH"` para independência de layout)
- Ignora quando o foco está em `<input>`, `<textarea>`, `<select>` ou `contenteditable`
- Chama `toggleHighContrast()` do `useTheme`
- Anuncia via `useAnnounce()` em prioridade `assertive`
- Mostra `toast.success` complementar

**`src/components/layout/AppLayout.tsx`** — já invoca `useHighContrastShortcut()` uma vez, cobrindo todas as rotas autenticadas (não interfere em `/auth` ou `/reset-password`).

**`src/components/layout/AppHeader.tsx`** — botão de alto contraste já documenta o atalho via `aria-label` e `title="Alto contraste (Alt+Shift+H)"`.

**`src/test/regressions/high-contrast-toggle.test.tsx`** — teste de regressão já valida o toggle (via clique no Switch de Configurações).

### Recomendação

Nenhuma mudança de código é necessária. Se você quer:

1. **Validar que funciona** — pressione `Alt+Shift+H` em qualquer página autenticada do preview e confirme o toggle visual + toast.
2. **Cobertura de teste do atalho em si** (não só do Switch) — posso adicionar um caso ao `high-contrast-toggle.test.tsx` que dispara `fireEvent.keyDown(window, { altKey: true, shiftKey: true, code: "KeyH" })` e valida o mesmo efeito colateral (`html.hc`, `localStorage`, mensagem em `role="alert"`).
3. **Outra combinação de teclas** — se `Alt+Shift+H` conflita com algo no seu ambiente, diga qual prefere e eu remapeio.

Diga qual desses caminhos quer seguir (ou se há outro detalhe que falta) e eu sigo na próxima mensagem.

