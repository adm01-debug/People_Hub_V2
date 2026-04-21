

## Investigação — erro `angleAxisId` no `PerformanceRadarChart`

### Diagnóstico

O erro vem do Recharts quando `<Radar>` não consegue localizar seu `PolarAngleAxis` correspondente. A causa, **já documentada no próprio repo** em `src/components/charts/recharts-fixes.tsx`, é:

> Recharts localiza eixos polares por **identidade de tipo** (`child.type === PolarAngleAxis`). Envolver `PolarAngleAxis`/`PolarRadiusAxis` em `forwardRef` quebra essa comparação e dispara o invariant.

O arquivo `recharts-fixes.tsx` deixa isso explícito e lista esses dois axes como **DO NOT WRAP**.

### Onde está o problema

**`src/components/charts/PerformanceRadarChart.tsx`** está correto: importa `PolarAngleAxis` e `PolarRadiusAxis` direto de `recharts` e só usa o wrapper para `PolarGrid`. **Não é a fonte do erro.**

A fonte é **`src/pages/Avaliacao.tsx`** (linhas 39-50): importa `PolarAngleAxis` e `PolarRadiusAxis` direto de `recharts` (ok), mas o `RadarChart` da aba Analytics renderiza com `radarData` vindo de estado assíncrono iniciado vazio. **Quando `radarData.length === 0` o gráfico nem entra em tela** (guard `EmptyState`), então o erro só aparece **depois** que dados chegam — e aí entra outro problema:

O cálculo de `radarData` usa `useMemo` com efeito assíncrono dentro (`(async () => { … setRadarData(…) })()`). Isso é antipattern: o `useMemo` retorna `undefined`, dispara `setState` durante render em alguns paths e re-renderiza o `RadarChart` várias vezes com children mudando de identidade entre passes. Em combinação com StrictMode, o reconciliador pode reordenar children e o `Radar` perde o axis no primeiro commit pós-update.

### Hipóteses ranqueadas

1. **Mais provável**: `useMemo` + `async` em `Avaliacao.tsx` causa render instável → Radar avalia children antes do axis estar montado no mesmo commit.
2. Possível: alguma versão futura do `MotionCard` ou wrapper envolvendo o `<Card>` que contém o chart pode forwardar ref e mexer na árvore — **não é o caso hoje** (varredura recente confirmou 0 consumidores de `MotionCard`).
3. Improvável: bug do Recharts com `domain` custom — o `PerformanceRadarChart` usa `[0, 100]` e `Avaliacao` usa `[0, 5]`, ambos válidos.

### Correção proposta (1 arquivo)

**`src/pages/Avaliacao.tsx`**

Substituir o `useMemo` async por `useEffect` correto:

```tsx
const [radarData, setRadarData] = useState<{ subject: string; score: number }[]>([]);

useEffect(() => {
  let cancelled = false;
  (async () => {
    if (!myReceived.length || !competencies.length) {
      if (!cancelled) setRadarData([]);
      return;
    }
    const all: Record<string, number[]> = {};
    for (const ev of myReceived) {
      const ratings = await fetchEvaluationRatings(ev.id);
      ratings.forEach((r) => {
        all[r.competency_id] ??= [];
        all[r.competency_id].push(r.rating);
      });
    }
    const data = competencies
      .filter((c) => all[c.id])
      .map((c) => ({
        subject: c.name,
        score: all[c.id].reduce((a, b) => a + b, 0) / all[c.id].length,
      }));
    if (!cancelled) setRadarData(data);
  })();
  return () => { cancelled = true; };
}, [myReceived, competencies]);
```

Adicionar `useEffect` ao import do React.

### Não escopo

- **Não tocar** em `recharts-fixes.tsx` — comportamento correto e bem documentado.
- **Não envolver** `PolarAngleAxis`/`PolarRadiusAxis` em `forwardRef` — provocaria exatamente o erro investigado.
- **Não alterar** `PerformanceRadarChart.tsx` — está correto e não é consumido por `Avaliacao.tsx` (página implementa o radar inline).
- Avaliar em iteração futura: refatorar `Avaliacao.tsx` para reutilizar `PerformanceRadarChart` em vez de inline (reduz duplicação).

### Validação

- Abrir `/avaliacao` → aba **Analytics** com pelo menos uma avaliação recebida.
- Console limpo, sem `Invariant failed: Specifying a(n) angleAxisId…`.
- Radar renderiza com as competências e médias corretas.
- `npm run build` sem erros TS.

