
Likely culprit: `PDIPlanForm`'s default trigger uses a `Button` inside `DialogTrigger asChild`, which forwards a ref into the child. Same pattern works elsewhere because shadcn `Button` already forwards refs. Let me check what's unique to PDI page.

Looking at PDI.tsx: it renders `<PDIPlanForm />` directly in the header (no custom trigger). PDIPlanForm uses default Button — that's fine.

But `PDIPlanCard` likely uses `PDIActionForm` and possibly other dialogs. The warning typically comes from a custom component used as `asChild` child in Radix triggers/tooltips without forwardRef.

I need to inspect: `PDIPlanCard.tsx`, `PDITimeline.tsx`, and any custom trigger usage. Also check `EmptyState` since it's used on `/pdi` analytics tab — if EmptyState is a function component used somewhere with `asChild`, that triggers the warning. Also `AppSidebar` NavLink wrapping with Tooltip's `asChild`.

I'll inspect these files to find the exact component missing forwardRef before planning the fix.

# Plano — Corrigir warning de refs em /pdi

## Investigação necessária (read-only)
Preciso ler estes arquivos para localizar o componente sem `forwardRef` usado como `asChild` filho de Radix:
- `src/components/pdi/PDIPlanCard.tsx`
- `src/components/pdi/PDITimeline.tsx`
- `src/components/ui/empty-state.tsx`
- `src/components/layout/AppSidebar.tsx` (Tooltip asChild + NavLink)
- `src/components/NavLink.tsx` (já usa forwardRef ✅)

## Hipóteses prováveis
1. **EmptyState** é function component sem forwardRef — se algum lugar o passa como `asChild` filho ele dispara o warning. Mais provável: não é o caso direto, mas vale converter por segurança.
2. **PDIPlanCard / PDITimeline** podem ter um componente customizado (ex.: badge wrapper, item de lista) usado dentro de `Tooltip`/`DialogTrigger` com `asChild`.
3. **AppSidebar** envolve `NavLink` em `Tooltip asChild` no modo collapsed — `NavLink` já tem forwardRef, mas se houver wrapper extra (ícone+label) sem ref, dispara aqui (e apareceria em qualquer rota, não só /pdi — então menos provável ser isso isolado).

## Correção planejada
Após inspeção, aplicar `React.forwardRef<HTMLElement, Props>` ao(s) componente(s) identificado(s), tipando ref conforme o elemento raiz (geralmente `HTMLDivElement` ou `HTMLButtonElement`), e propagando `ref` para o elemento DOM raiz. Adicionar `displayName`.

## Arquivos potencialmente editados
- 1–2 arquivos entre os listados acima, dependendo do achado da inspeção.

## Validação
- Recarregar `/pdi` → console limpo, sem warning "Function components cannot be given refs".
- Funcionalidade de tooltips/dialogs intacta.

## Próximas etapas
- Etapa 13: segurança final (linter Cloud + RLS audit).
