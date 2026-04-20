

## Bug crítico: Dashboard quebrado pelos wrappers de PolarAxis

### O que aconteceu no teste E2E

Ao navegar para `/dashboard` no preview, a página renderiza um `ErrorBoundary` com:

> **Invariant failed: Specifying a(n) angleAxisId requires a corresponding angleAxisId on the targeted graphical component Radar**

Não consegui chegar até o botão de alto contraste no header — a tela está completamente substituída pelo fallback de erro. O bug afeta qualquer página que renderize o `PerformanceRadarChart` (Dashboard).

### Causa raiz

A correção anterior (substituir imports diretos de `PolarAngleAxis`/`PolarRadiusAxis`/`PolarGrid` pelos wrappers de `recharts-fixes.tsx`) quebrou a detecção interna do Recharts. O `<Radar>` localiza seu eixo angular percorrendo `children` e comparando **identidade de tipo de componente** com as classes originais do Recharts (`React.Children.forEach` + `child.type === PolarAngleAxis`). Nossos wrappers em `forwardRef` têm tipo distinto, então o `Radar` não encontra um `angleAxis` válido e lança o invariant.

Esta é uma limitação documentada do Recharts: subcomponentes de eixo **não podem ser embrulhados**. Wrappers só funcionam para `CartesianGrid` e `PolarGrid` (que não são referenciados por identidade), mas não para `PolarAngleAxis`/`PolarRadiusAxis`/`XAxis`/`YAxis`.

### Correção

**1. `src/components/charts/PerformanceRadarChart.tsx`** — reverter imports dos eixos para `recharts` direto, mantendo apenas `PolarGrid` do wrapper (se útil):

```ts
import {
  RadarChart, Radar, ResponsiveContainer, Tooltip,
  PolarAngleAxis, PolarRadiusAxis,
} from "recharts";
import { PolarGrid } from "./recharts-fixes";
```

**2. `src/components/charts/recharts-fixes.tsx`** — remover os wrappers `PolarAngleAxis` e `PolarRadiusAxis` (não devem ser usados) e adicionar comentário explicando por quê. Manter apenas `CartesianGrid` e `PolarGrid` que são seguros de embrulhar.

```ts
// PolarAngleAxis / PolarRadiusAxis / XAxis / YAxis NÃO podem ser embrulhados:
// Recharts identifica esses eixos por identidade de tipo (child.type === X)
// dentro do componente pai (Radar, Line, etc.). Um forwardRef wrapper rompe
// essa detecção e causa "Invariant failed: Specifying a(n) angleAxisId...".
// O warning original "Function components cannot be given refs" é benigno
// para esses eixos — preferir conviver com ele a quebrar a renderização.
```

**3. Re-executar teste E2E** após a correção:
   - Navegar `/dashboard` — confirmar que renderiza sem ErrorBoundary.
   - Localizar botão de alto contraste no header (Eye/EyeOff).
   - Validar `aria-pressed="false"` inicial.
   - Clicar → validar que `<html>` ganha classe `hc`, `aria-pressed="true"`, `localStorage["rh360-high-contrast"] === "true"`, e mensagem do `LiveAnnouncer` no DOM (`role="status"` ou `role="alert"`).
   - Repetir o clique em outra rota (`/clima`, `/pdi`) para confirmar comportamento consistente.

### Por que o warning original é aceitável

O warning "Function components cannot be given refs" é puramente de devtools — não afeta usuários em produção, não afeta funcionalidade, não afeta acessibilidade. O Recharts vai resolver isso quando atualizarem para `forwardRef` internamente. Quebrar o Dashboard inteiro para silenciar um warning de console é o trade-off errado.

### Validação

1. Console não deve mais mostrar o invariant error.
2. Dashboard renderiza o `PerformanceRadarChart` normalmente.
3. Toggle de alto contraste funciona em Dashboard, Clima, PDI e demais páginas.
4. Suíte de testes (`high-contrast-toggle.test.tsx` e regressions existentes) continua verde.

