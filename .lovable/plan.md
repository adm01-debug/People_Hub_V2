
User wants WCAG AA accessibility audit across all 8 modules. This is research + remediation. I'll plan a structured audit + targeted fixes.

Scope: 8 modules (Dashboard, Metas, Feedback, 1:1, Avaliação, PDI, Clima, Treinamentos) + shared layout (Header, Sidebar, GlobalSearch).

Strategy: code-only audit (no browser needed for static analysis). Use grep patterns to find common a11y antipatterns, then fix in one consolidated pass.

# Plano — Auditoria WCAG AA + Remediação

## 1. Diagnóstico estático (read-only)
Varredura por padrões conhecidos:

**Contraste**
- Tokens HSL no `index.css`: validar pares texto/fundo (foreground/background, muted-foreground/background, primary/primary-foreground)
- Procurar cores hardcoded fora dos tokens (`text-gray-`, `text-white`, `#hex`) que escapam do design system
- Sidebar dark: verificar `--sidebar-muted` vs `--sidebar-background`

**Labels de formulário**
- `grep` por `<Input` / `<Textarea` / `<Select` sem `<Label htmlFor>` ou `<FormLabel>` próximos
- `<button>` ícone-only sem `aria-label` (NotificationsBell, GlobalSearch trigger mobile, sidebar collapse, theme toggle, table action buttons)

**Foco visível**
- `focus-visible:ring-*` ausente em wrappers clicáveis customizados (Cards clicáveis em ObjectiveCard, FeedbackCard, OneOnOneCard, PDIPlanCard, TrainingCard, SurveyCard) — checar se usam `.focus-ring` utility

**Navegação por teclado**
- `onClick` em `<div>` sem `role="button"` + `tabIndex={0}` + handler de Enter/Space
- Modais: confirmar uso de Dialog/Sheet (Radix já gerencia foco)

**Leitores de tela**
- `<img>` sem `alt` (avatares: AvatarImage do Radix exige alt)
- Ícones decorativos sem `aria-hidden`
- Live regions para toasts (sonner já tem) e mudanças assíncronas (notificações novas)
- Landmarks: `<main>`, `<nav>`, `<header>` presentes? AppLayout tem `<main>` ✓; AppHeader é `<header>`? AppSidebar é `<nav>`?
- Skip-to-content link ausente

## 2. Categorias de fix esperadas (a confirmar na varredura)

| Categoria | Severidade | Fix típico |
|---|---|---|
| Botões ícone-only sem aria-label | A (bloqueante) | Adicionar `aria-label` |
| Cards clicáveis sem foco | AA | Aplicar `.focus-ring` + `tabIndex` + keydown |
| Ícones decorativos sem aria-hidden | AA | `aria-hidden="true"` |
| Falta `<main>` landmark / skip link | AA | Adicionar skip-to-content |
| Avatares sem alt descritivo | A | `alt={fullName}` |
| Contraste muted-foreground em fundos claros | AA (4.5:1) | Ajustar token se < 4.5:1 |
| Inputs sem label visível (ex: GlobalSearch) | A | `aria-label` no CommandInput |
| Sidebar nav sem `<nav aria-label>` | AA | `aria-label="Principal"` |

## 3. Plano de remediação (1 pass consolidado)

### Layout/shell
- `AppLayout`: skip-to-content link + `id="main-content"` no `<main>`
- `AppSidebar`: garantir `<nav aria-label="Navegação principal">`, botão collapse com `aria-label` + `aria-expanded`
- `AppHeader`: theme toggle, notifications bell, mobile menu — todos com `aria-label`
- `GlobalSearch`: trigger button com `aria-label="Buscar (Ctrl+K)"`, `CommandInput` com `aria-label`

### Cards clicáveis
Aplicar padrão consistente nos 6 cards (Objective, Feedback, OneOnOne, PDIPlan, Training, Survey):
- `role="button"` + `tabIndex={0}` + `onKeyDown` (Enter/Space) + `.focus-ring`
- ou usar `<button>` interno se viável

### Ícones decorativos
Lucide icons dentro de botões com texto: adicionar `aria-hidden="true"` (já são decorativos pois o texto descreve)

### Formulários
- Auditar 8 forms (ObjectiveForm, KeyResultForm, FeedbackForm, OneOnOneForm, EvaluationForm, PDIPlanForm, PDIActionForm, SurveyForm, TrainingForm) — `react-hook-form + FormLabel` já cobre na maioria; corrigir os faltantes

### Contraste
- Validar `--muted-foreground` em light (270 10% 45% → ratio vs background 270 20% 99%)
- Calcular: HSL→RGB→ratio; ajustar se < 4.5:1 (provavelmente passa, mas confirmar)
- Validar `--sidebar-muted` (270 20% 40%) vs `--sidebar-background` (270 30% 12%)

### Live regions
- `NotificationsBell` badge: `aria-live="polite"` no contador
- Loading spinners: `aria-busy="true"` no container + `<span className="sr-only">Carregando</span>`

## 4. Entregáveis
1. **Relatório de auditoria** (em chat): matriz de findings por módulo × categoria × severidade
2. **Migration de tokens** (se contraste falhar): ajuste em `src/index.css`
3. **Fixes de código** consolidados em ~10-15 arquivos:
   - `src/components/layout/AppLayout.tsx` (skip link)
   - `src/components/layout/AppSidebar.tsx`
   - `src/components/layout/AppHeader.tsx`
   - `src/components/layout/GlobalSearch.tsx`
   - `src/components/notifications/NotificationsBell.tsx`
   - 6 Card components
   - Forms com label faltando (a identificar)
4. **Sem regressão visual**: todos fixes são semânticos/aria, exceto skip link (visível só em foco)

## 5. Fora de escopo desta etapa
- Testes automatizados de a11y (axe-core) — sugestão futura
- Tradução completa para i18n — apenas pt-BR (já é o caso)
- Animações respeitando `prefers-reduced-motion` — já implementado no `index.css` ✓

## Modo necessário
Default mode (varredura + ~15 edições + possível 1 migration de tokens se contraste falhar).
