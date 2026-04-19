
The user wants two small fixes. Reading the provided file content:

1. **SurveyResponseDialog**: Already filters text questions out of `allAnswered`:
   ```ts
   const allAnswered = surveyQuestions.every((q) => {
     if (q.type === "text") return true;
     ...
   });
   ```
   So this is already correct. I should point this out and confirm no change needed — OR re-verify by viewing the file fresh in case the snapshot is stale.

2. **Skeleton**: Already uses `forwardRef`:
   ```tsx
   const Skeleton = forwardRef<HTMLDivElement, ...>(...)
   Skeleton.displayName = "Skeleton";
   ```
   Also already correct.

Both items appear already implemented in the current code shown. The plan is to verify both files in case the snapshot is outdated, and if confirmed, no code changes — just acknowledge and look elsewhere for the warning source if it persists.

Best to present a verification plan briefly.

# Plano — Verificação dos dois itens

## Status atual (a partir da snapshot)

**1. SurveyResponseDialog** — já está correto:
```ts
const allAnswered = surveyQuestions.every((q) => {
  if (q.type === "text") return true;        // ← text é opcional
  const a = answers[q.id];
  return !!a && a.numeric_value !== undefined;
});
```
Perguntas do tipo `text` retornam `true` imediatamente, sem exigir `text_value`. Nenhuma alteração necessária.

**2. Skeleton** — já usa `forwardRef`:
```tsx
const Skeleton = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("animate-pulse rounded-md bg-muted", className)} {...props} />
  ),
);
Skeleton.displayName = "Skeleton";
```
Também já correto.

## Ação proposta

Ambos os arquivos já implementam exatamente o que foi pedido. Vou:
1. Reler os dois arquivos no modo default para confirmar que a snapshot reflete o estado real do disco (descartar cache antigo).
2. Se já estiverem corretos: nenhum patch, apenas confirmar e investigar a fonte real do warning remanescente — provavelmente outro componente UI (ex.: `Badge`, `EmptyState`, `MotionCard`) que ainda não migrou para `forwardRef`. Vou varrer `src/components/ui/*` por componentes funcionais sem `forwardRef` e propor a próxima correção pontual.
3. Se a snapshot estiver desatualizada e o disco tiver versões antigas: aplicar exatamente as duas mudanças solicitadas.

## Entregável
- Confirmação on-disk dos dois arquivos.
- Caso já estejam OK: lista curta de componentes UI restantes sem `forwardRef` que podem estar gerando o warning, com sugestão do próximo alvo.
