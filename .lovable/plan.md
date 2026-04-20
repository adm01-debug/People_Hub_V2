

## Validar ausência do warning de refs no console

Tarefa de verificação no preview (browser automation), sem mudanças de código.

### Passos

1. `navigate_to_sandbox` em `/dashboard`, aguardar render dos charts.
2. `navigate_to_sandbox` em `/clima`, aguardar render (gráficos de tendência/pizza).
3. `navigate_to_sandbox` em `/metas`, aguardar render (OKR progress chart).
4. `navigate_to_sandbox` em `/feedback`, aguardar render (FeedbackCharts/Trend).
5. `browser--read_console_logs` com `level=error,warning` e `search=Function components cannot be given refs` — esperado: zero ocorrências.
6. `browser--read_console_logs` com `level=error,warning` (sem filtro) — capturar quaisquer outros warnings críticos remanescentes.
7. Screenshot final apenas se algum warning aparecer.

### Critérios de sucesso

- Filtro específico do warning de `forwardRef` retorna **0 entradas** nas 4 rotas.
- Wrappers em `src/components/charts/recharts-fixes.tsx` (CartesianGrid, PolarGrid, PolarAngleAxis, PolarRadiusAxis) já cobrem todos os subcomponentes Recharts usados.

### Pré-requisitos

- Sessão logada no preview (rotas são protegidas). Se cair em `/auth`, parar e avisar o usuário.

### Se o warning ainda aparecer

- Identificar qual subcomponente Recharts (provavelmente `Legend` ou `Tooltip`) está disparando, adicionar wrapper em `recharts-fixes.tsx` e atualizar imports nos charts. Abrir plano dedicado nesse caso.

### Sem alterações de código nesta etapa

Apenas verificação. Resultado será reportado com a contagem de warnings por rota.

