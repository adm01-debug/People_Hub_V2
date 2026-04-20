

## Silenciar warning "Function components cannot be given refs" apontando para `App`

### Diagnóstico

O warning aparece nos testes de smoke (`routes-smoke.test.tsx`) que verificam `console.error` em todas as 9 rotas. A mensagem aponta para `App` porque o ref é encaminhado a partir do topo da árvore. Os candidatos prováveis são componentes que recebem `ref` implicitamente do React quando aninhados sob provedores (`TooltipProvider`, `ToastProvider`, `MotionConfig`).

Inspecionando os wrappers usados em `App.tsx`:

- `Toaster` (shadcn, `toaster.tsx`) — já usa `forwardRef`. ✅
- `Sonner` (`sonner.tsx`) — já usa `forwardRef`. ✅
- `LiveAnnouncer` (`a11y/LiveAnnouncer.tsx`) — **função simples sem `forwardRef`**. ❌ Recebe `children` e é montado diretamente dentro de `TooltipProvider`, que pode tentar encaminhar refs via Radix Slot/Primitive em determinados caminhos.
- `ErrorBoundary` — class component, não é o culpado.
- `ProtectedRoute` — função, mas não é envolvida por componentes que encaminham ref no topo.
- `AuthProvider`, `ThemeProvider` — provedores de contexto puros, sem render de Slot.

O suspeito principal é `LiveAnnouncer`. Ele renderiza um `Provider` + `children` + dois `<div role="status">`. Não precisa de ref próprio, mas como está no caminho onde React tenta repassar ref entre wrappers, o warning é emitido.

### Mudança única em `src/components/a11y/LiveAnnouncer.tsx`

1. Converter `LiveAnnouncer` em `forwardRef`:
   ```tsx
   export const LiveAnnouncer = forwardRef<HTMLDivElement, { children: ReactNode }>(
     function LiveAnnouncer({ children }, _ref) {
       // ...corpo atual inalterado...
     }
   );
   ```
2. O ref é descartado (mesmo padrão usado em `recharts-fixes.tsx`). Sem mudança comportamental.
3. Manter `displayName = "LiveAnnouncer"` para preservar a árvore de debug.

### Verificação adicional

Rodar `grep` por outros componentes simples no caminho raiz/montagem:
- Confirmar que `AppLayout`, `AppHeader`, `AppSidebar`, `Protected` não geram o mesmo warning. Se algum deles aparecer, aplicar o mesmo wrap em `forwardRef`.
- Manter `recharts-fixes.tsx` como referência do padrão.

### Sem mudanças

- `App.tsx`, `Toaster`, `Sonner`, `ErrorBoundary`, hooks, tipos, RLS, schema.
- Comportamento de acessibilidade (anúncios polite/assertive) e estilo permanecem idênticos.

### Validação

- Reexecutar `routes-smoke.test.tsx` (it "não emite console.error crítico"). Esperado: passa em todas as 9 rotas sem o warning.
- Suite a11y existente continua verde.
- Visual e funcional inalterados; sem nova dependência.

### Notas técnicas

- O fix é o mesmo padrão de `recharts-fixes.tsx` ("componentes-folha que não usam ref recebem `forwardRef` para silenciar warnings vindos de wrappers superiores").
- Caso o warning persista após o fix em `LiveAnnouncer`, o próximo candidato é `Protected` (function component dentro de `<Routes>`); aplicaríamos o mesmo wrap.

