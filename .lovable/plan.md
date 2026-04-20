
Highlight visual ao chegar via busca global em `/metas?highlight=ID`, `/feedback?id=ID`, `/treinamentos?id=ID`.

## Abordagem

Hook reusável `useHighlightFromQuery(paramNames: string[])` em `src/hooks/useHighlightFromQuery.ts`:
- Lê `useSearchParams`, retorna o primeiro id encontrado entre os params dados.
- Effect: quando id muda e existe, espera próximo frame, busca `document.getElementById(\`hl-\${id}\`)`, faz `scrollIntoView({behavior:'smooth', block:'center'})`, adiciona classe `ring-highlight` por 2.5s, depois remove.
- Limpa o param da URL após disparar (replace state) para não re-disparar em re-render.

CSS em `src/index.css`: classe utilitária
```css
.ring-highlight { @apply ring-2 ring-primary ring-offset-2 ring-offset-background rounded-lg transition-all; animation: highlight-pulse 2.5s ease-out; }
@keyframes highlight-pulse { 0%,100%{box-shadow:0 0 0 0 hsl(var(--primary)/0)} 30%{box-shadow:0 0 0 6px hsl(var(--primary)/0.35)} }
```

## Mudanças por página

**`src/pages/Metas.tsx`**
- `useHighlightFromQuery(['highlight','id'])`.
- Em `ObjectiveCard` (ou wrapper na lista), aplicar `id={\`hl-\${objective.id}\`}` no card raiz. Também trocar tab para a que contém o objetivo, se houver tabs (verificar — se houver filtro por escopo, expandir/setar para "all" antes do scroll).

**`src/pages/Feedback.tsx`**
- `useHighlightFromQuery(['id','highlight'])`.
- Forçar `defaultValue` do `Tabs` para `"all"` (já é) e garantir que o feedback alvo está em `allFeedbacks`. Aplicar `id={\`hl-\${fb.id}\`}` no `FeedbackCard` raiz (passar via prop `id` ou wrapper `<div id=...>`).

**`src/pages/Treinamentos.tsx`**
- `useHighlightFromQuery(['id','highlight'])`.
- Default tab `"catalog"` (já é). Aplicar `id={\`hl-\${t.id}\`}` no `TrainingCard` raiz.

## Componentes a tocar
- `src/components/objectives/ObjectiveCard.tsx`: aceitar prop opcional `id?: string` aplicada no root.
- `src/components/feedback/FeedbackCard.tsx`: idem.
- `src/components/trainings/TrainingCard.tsx`: idem.

(Alternativa sem mudar componentes: envolver em `<div id=...>` no map. Vou usar essa para evitar churn — mais simples.)

## Decisão final
Wrapper `<div id={\`hl-\${item.id}\`}>` no `.map(...)` de cada página → zero alteração nos componentes filhos. Hook único disparando scroll + classe.

## Arquivos
- novo: `src/hooks/useHighlightFromQuery.ts`
- editar: `src/index.css` (keyframe + classe)
- editar: `src/pages/Metas.tsx`, `src/pages/Feedback.tsx`, `src/pages/Treinamentos.tsx`

## Validação
- Abrir busca, selecionar colaborador → vai pra `/feedback?to=...` (sem highlight, fluxo já existente — não mexer).
- Selecionar objetivo → `/metas?highlight=ID` → scroll suave + ring pulsante 2.5s no card → URL limpa.
- Selecionar feedback → `/feedback?id=ID` → idem.
- Selecionar treinamento → `/treinamentos?id=ID` → idem.
- Se id não existe na lista (filtro/tab), nada acontece (graceful).
