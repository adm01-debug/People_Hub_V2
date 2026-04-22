

## Tratamento de data vazio no Radar do Dashboard

### Diagnóstico

`src/components/charts/PerformanceRadarChart.tsx` é o único Radar usado no Dashboard (`src/pages/Dashboard.tsx`) e em `Avaliacao.tsx`. Hoje o componente já tem um `FALLBACK` interno quando `data` é vazio — mas o fallback é renderizado **dentro** do mesmo `<RadarChart>`, e existe um caminho onde o componente pode receber `data=[]` durante o carregamento inicial do `useDashboard` antes do `setCompetencies` rodar.

Cenários de risco:
1. **`data=[]` explícito** (loading inicial): se o fallback estiver mal aplicado, `<Radar dataKey="score">` aponta para um array vazio — Recharts ainda monta os eixos sem itens, mas sem garantia de correspondência se os eixos vierem antes dos dados.
2. **`data=undefined`** (não há prop): mesma rota do `??`, mas se o consumer passar `null`, o `??` não dispara (nullish), beleza, mas se passar `[]`, o `||` seria necessário.
3. **`data` com items sem `subject`/`score`**: Recharts vai tentar plotar e gerar ticks vazios, podendo emitir warning de chave única.
4. **Mudança de identidade do array entre renders** (loading→loaded): pode causar reconciliation onde Radar tenta achar eixos que ainda não montaram.

### Solução

Centralizar o noop no `PerformanceRadarChart` com 3 camadas defensivas:

1. **Sanitização de input**: helper `useMemo` que retorna sempre um array válido — filtra items sem `subject` (string não-vazia) ou sem `score` numérico finito; se resultado for vazio, usa `FALLBACK`.
2. **Renderização guardada**: se mesmo após sanitização o array final tiver `length < 3` (Radar precisa de no mínimo 3 vértices para fazer sentido visual), renderizar um `EmptyState` ao invés do chart — evita Radar degenerado.
3. **Estabilidade de identidade**: o `useMemo` garante que enquanto o input não muda referencialmente, o array sanitizado também não muda — Recharts não precisa reconciliar eixos.

### Mudanças

**Modificado: `src/components/charts/PerformanceRadarChart.tsx`**

1. Importar `EmptyState` de `@/components/ui/empty-state` e ícone `Radar` de `lucide-react` (ou `BarChart3` se Radar não existir).
2. Adicionar `useMemo` para `safeData`:
   - Se `data == null` ou não-array → `FALLBACK`.
   - Filtrar items: `typeof item?.subject === "string" && item.subject.trim() && Number.isFinite(item?.score)`.
   - Se filtrado vazio → `FALLBACK`.
   - Caso contrário → array filtrado.
3. Early return: se `safeData.length < 3`, renderizar `<EmptyState icon={Radar} title="Sem dados suficientes" description="O radar precisa de pelo menos 3 competências para ser exibido." />`.
4. Passar `safeData` para `<RadarChart data={...}>` e `<Radar data={...}>` (consistência).
5. Manter `FALLBACK` exportado/interno como antes (compat).

**Modificado: `src/pages/Dashboard.tsx`** (verificar consumo, sem mudança esperada)
- O Dashboard hoje passa `competencies` direto. Como `useDashboard` inicializa `competencies` como `[]`, o novo guard cobre. Nada a fazer no Dashboard se a prop interface não muda.

### Critérios de sucesso

- Com `data={[]}` → renderiza `EmptyState`, sem warning Recharts no console.
- Com `data={undefined}` → mesma coisa.
- Com `data=null` → mesma coisa (sem crash).
- Com `data=[{subject: "A", score: 80}]` (1 item) → `EmptyState` (degenerado).
- Com 3+ items válidos → renderiza Radar normalmente, sem mudança visual em relação ao comportamento atual.
- Items inválidos (sem `subject`, score `NaN`/`null`) são filtrados antes do Radar, sem propagar para Recharts.
- `radar-axes.test.tsx` continua verde — o teste já cobre Avaliacao com Supabase mockado vazio (caminho do fallback).
- Sem mudança de assinatura pública do componente.
- Sem novo deps; sem mudanças em hooks ou na página.

### Detalhes técnicos

- Por que `length < 3`? Radar com 1-2 vértices vira linha/ponto degenerado e é o cenário mais comum de bug visual silencioso.
- Sanitização com `Number.isFinite` cobre `NaN`, `Infinity`, `null`, `undefined`, strings — tudo o que pode vir de divisão por zero em `useDashboard` (`v.sum / v.count` quando `count=0`).
- `EmptyState` já é o padrão do projeto para "sem dados" (ver `PDI.tsx`, `Treinamentos.tsx`).
- Sem mexer em `recharts-fixes.tsx` — eixos continuam importados direto de `recharts` no `PerformanceRadarChart` (regra ESLint preservada).

### Arquivos

**Modificados:**
- `src/components/charts/PerformanceRadarChart.tsx` — adicionar `useMemo` para `safeData`, early return com `EmptyState`, propagar `safeData` para `RadarChart`/`Radar`.

**Sem mudanças em:** `Dashboard.tsx`, `useDashboard.ts`, `Avaliacao.tsx`, `recharts-fixes.tsx`, `eslint.config.js`, testes (regressão existente continua válida).

### Fora de escopo

- Adicionar prop `minVertices` configurável — 3 é razoável como padrão fixo.
- Skeleton específico para o Radar enquanto `loading=true` no Dashboard — Dashboard já tem skeletons de KPI; cobrir o chart pode ser próxima iteração.
- Animar transição EmptyState ↔ Radar quando dados chegam — overkill.
- Aplicar mesma defesa a `EngagementPieChart`/`OKRProgressChart` — Pie/Bar toleram melhor arrays vazios; criar tarefa separada se aparecer regressão.
- Telemetria de quantas vezes o EmptyState aparece — ruído.

