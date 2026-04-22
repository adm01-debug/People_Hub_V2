

## Logs de diagnóstico (dev-only) para Radar sem eixos esperados

### Diagnóstico

Hoje, se o Radar do `PerformanceRadarChart` for montado em condição anômala (eixos com identidade quebrada por wrapper, dados degenerados que escapam do guard, ou regressão futura no `recharts-fixes`), o sintoma aparece só como erro do Recharts no console — sem contexto de qual página, qual prop, qual stack. Falta um "early warning" em dev que:

1. Detecte quando o Radar montou mas os eixos esperados (`PolarAngleAxis`/`PolarRadiusAxis`) não estão presentes no DOM renderizado.
2. Logue stack trace do componente (via `console.trace`) para localizar o consumer (Dashboard vs Avaliacao vs futuro).
3. Seja **silencioso em produção** (`import.meta.env.DEV` guard) — zero overhead para usuários finais.

### Solução

Adicionar um `useEffect` dev-only no `PerformanceRadarChart` que, após o mount, inspeciona o DOM próximo (via `ref` no wrapper) e verifica se elementos com classes Recharts dos eixos polares existem. Se não, dispara `console.warn` + `console.trace` com contexto.

### Mudanças

**Modificado: `src/components/charts/PerformanceRadarChart.tsx`**

1. Adicionar `useRef<HTMLDivElement>(null)` envolvendo o `ResponsiveContainer` num `<div ref={containerRef}>`.
2. Adicionar `useEffect` que roda só quando `import.meta.env.DEV === true`:
   - Após mount (e quando `safeData` muda), aguardar 1 frame (`requestAnimationFrame`) para Recharts terminar de renderizar SVG.
   - Procurar no `containerRef.current`:
     - `.recharts-polar-angle-axis` (classe canônica do `PolarAngleAxis` no SVG do Recharts).
     - `.recharts-polar-radius-axis` (classe canônica do `PolarRadiusAxis`).
   - Se faltar **qualquer um** dos dois, emitir:
     ```
     console.warn(
       "[PerformanceRadarChart] Radar montado sem eixos esperados:",
       { hasAngleAxis, hasRadiusAxis, dataLength: safeData.length, sample: safeData.slice(0,2) }
     );
     console.trace("[PerformanceRadarChart] Stack do componente que renderizou o Radar:");
     ```
3. Cleanup: cancelar `requestAnimationFrame` no return do effect (evita warning em strict mode dev).
4. Sem mudança visual; sem mudança de assinatura.

### Decisões técnicas

- **Por que inspeção de DOM e não introspecção de `children` do Recharts?** Recharts não expõe API pública para "quais eixos foram registrados". Inspecionar SVG renderizado é o único sinal confiável de "eixo realmente existe na árvore".
- **Por que `requestAnimationFrame`?** O `useEffect` roda antes do paint; Recharts pode não ter terminado de inserir SVG ainda. 1 RAF garante que o DOM final foi commitado.
- **Por que `import.meta.env.DEV`?** Vite expõe esse flag; tree-shake remove o bloco em prod build. Confirmado em outros lugares do projeto (ver `RealtimeDebugToggle.tsx`).
- **Classes `recharts-polar-*`**: são classes públicas e estáveis do Recharts (parte do contrato visual via CSS). Usadas inclusive em customização de tema. Risco baixo de quebrar entre minor versions.
- **Stack trace via `console.trace`**: aparece como árvore expansível no DevTools, mostrando o caminho `Dashboard → Card → CardContent → PerformanceRadarChart`. Suficiente para localizar consumer sem instrumentar cada call site.
- **Não logar no `EmptyState` path** (length < 3): esse caso é esperado, não anômalo.
- **Não logar quando `safeData === FALLBACK`**: também esperado (loading inicial). Adicionar flag `usingFallback` no log para deixar claro qual cenário disparou — ajuda a filtrar ruído.

### Critérios de sucesso

- Em dev, abrir Dashboard com dados válidos (3+ competências) → nenhum log (caso saudável).
- Em dev, se alguém wrappar `PolarAngleAxis` em `forwardRef` no `recharts-fixes` (quebrando identidade) → console mostra warn + trace apontando para `Dashboard.tsx` e `Avaliacao.tsx`.
- Em prod build (`npm run build` + preview), o bloco do `useEffect` é eliminado pelo dead-code-elimination do Vite (verificável via `grep` no bundle gerado por "PerformanceRadarChart] Radar"`).
- `radar-axes.test.tsx` continua verde (jsdom não renderiza SVG do Recharts completo, mas o effect é silencioso quando `DEV` é falso ou quando os elementos não estão lá por limitação do jsdom; ajustar para só logar se `containerRef.current.children.length > 0` evita falso positivo em jsdom).
- Sem mudança visual, sem novo deps, sem mudança em `Dashboard.tsx`/`Avaliacao.tsx`.
- Sem regressão de performance (1 effect, 1 RAF, 1 query DOM).

### Arquivos

**Modificados:**
- `src/components/charts/PerformanceRadarChart.tsx` — adicionar `useRef`, wrapper `<div>`, `useEffect` dev-only com inspeção DOM + `console.warn` + `console.trace`.

**Sem mudanças em:** `Dashboard.tsx`, `Avaliacao.tsx`, `useDashboard.ts`, `recharts-fixes.tsx`, `eslint.config.js`, testes (regressão existente continua válida).

### Fora de escopo

- Aplicar o mesmo diagnóstico a outros charts (`FeedbackTrendChart`, `OneOnOneFrequencyChart`) — Radar é o único com histórico de bug de identidade de eixo.
- Enviar logs para telemetria/Sentry — só dev local; sem backend de logging configurado para esse fim.
- Inspecionar `data-*` attributes do Recharts para validar `dataKey` correto — overkill; warn de eixo ausente já cobre o cenário crítico.
- Testar o effect em si com vitest (DOM inspection em jsdom é frágil) — confiar na regressão de runtime existente + verificação manual em dev.
- Adicionar toggle UI para ligar/desligar o log — `import.meta.env.DEV` já é o switch; ruído extra desnecessário.

