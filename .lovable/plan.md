
Etapa 12 já foi parcialmente executada anteriormente (hover-lift, ARIA básico, focus ring no Dashboard/PDI/Treinamentos/Feedback/Sidebar). Agora o usuário pediu uma versão mais completa — incluindo **Framer Motion**, que ainda não está no projeto. Vou auditar gaps reais e propor o complemento.

# Plano — Etapa 12 (completa): Polish geral

## 1. Framer Motion — adicionar microinterações reais
- Instalar `framer-motion`.
- Criar wrapper `<MotionCard>` em `src/components/ui/motion-card.tsx` com entrada `initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}` + `whileHover={{y:-2}}`, respeitando `prefers-reduced-motion`.
- Aplicar **stagger** nos grids de KPI (Dashboard, PDI, Treinamentos, Feedback, Clima) com `motion.div` + `transition delay={i*0.05}`.
- Animação de entrada nos itens de lista (FeedCards, ObjectiveCards, TrainingCards) via `AnimatePresence` + `layout` para reordenação suave em filtros.

## 2. Loading skeletons — consistência
- Criar `<CardSkeleton />` e `<ListSkeleton count={n} />` em `src/components/ui/skeletons.tsx` (forwardRef para silenciar warning identificado no E2E do Clima).
- Substituir blocos `[1,2,3,4].map(...Skeleton)` ad-hoc em **Dashboard, Metas, PDI, Feedback, Clima, Treinamentos, OneOnOne, Avaliacao** por esses componentes.

## 3. Empty states ilustrados
- Estender `EmptyState` com prop opcional `illustration?: "inbox" | "chart" | "target" | "book" | "users" | "sparkles"` que renderiza um SVG inline simples (estilo line-art, `currentColor`, ~120px) acima do ícone atual, ou substitui ele.
- Aplicar nas páginas: Feedback (inbox), Metas (target), PDI (sparkles), Treinamentos (book), Clima (chart), 1:1 (users), Avaliacao (chart).

## 4. Acessibilidade — auditoria final
- **Foco visível**: garantir `focus-visible:ring-2 ring-ring ring-offset-2` em todos os `Card` clicáveis, `TabsTrigger`, `Badge` interativo e botões fantasma; padronizar via classe utilitária `.focus-ring` em `index.css`.
- **ARIA**:
  - `aria-current="page"` no `NavLink` ativo da sidebar.
  - `aria-label` descritivo em todos os botões só-ícone (Pencil/Trash/Star/etc.) — verificação rápida com grep por `<Button` sem `aria-label` e com children só-ícone.
  - `role="status"` + `aria-live="polite"` nos toasts já vem do Sonner — confirmar.
  - Headings hierárquicos: cada page tem 1 `h1`; sub-seções `h2/h3` (auditar Configuracoes e Notificacoes).
- **Contraste**: rodar checagem rápida das combinações `text-muted-foreground` sobre `bg-card` no tema atual; ajustar token se < 4.5:1.
- **Teclado**: Slider, Select, Dialog, Tabs já vêm do Radix (OK). Verificar que `TrainingCard`, `FeedbackCard`, `ObjectiveCard` clicáveis tenham `tabIndex={0}` + `onKeyDown` (Enter/Space) ou virem `<button>`/`<Link>`.
- **Reduced motion**: respeitar `@media (prefers-reduced-motion: reduce)` no CSS — desabilitar `animate-fade-in`, `hover:-translate-y-0.5`, e passar `reducedMotion="user"` no `MotionConfig` raiz (em `App.tsx`).

## 5. Bug fixes pendentes do E2E Clima (já identificados)
- `SurveyResponseDialog`: tornar perguntas `text` opcionais na validação `allAnswered`.
- `Skeleton`: converter para `forwardRef` (encaixa no item 2).
- `SurveyForm`: `forwardRef` se necessário.

## 6. Validação
- Checagem manual com Tab apenas em todas as páginas — anel de foco visível em 100% dos elementos.
- Console limpo (sem warnings de ref).
- DevTools > Rendering > Emulate `prefers-reduced-motion: reduce` → confirmar que entradas/hovers ficam estáticos.
- Lighthouse a11y > 95 em `/`, `/feedback`, `/treinamentos`.

## Arquivos novos
- `src/components/ui/motion-card.tsx`
- `src/components/ui/skeletons.tsx`
- (extensão) `src/components/ui/empty-state.tsx`

## Arquivos editados
- `App.tsx` (MotionConfig)
- `index.css` (`.focus-ring`, `prefers-reduced-motion`)
- `Skeleton`, `SurveyResponseDialog`, `SurveyForm`
- Páginas: Dashboard, Metas, PDI, Feedback, Clima, Treinamentos, OneOnOne, Avaliacao, Configuracoes, Notificacoes
- `AppSidebar` (aria-current)

## Próximas etapas
- Etapa 10: smoke test E2E cross-módulo.
- Etapa 13: linter Cloud + RLS audit final.
