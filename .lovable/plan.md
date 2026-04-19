
User wants browser E2E test of theme toggle. Need default mode for browser tools.

Plan: simple test sequence, no code changes expected unless bugs found.

# Plano — E2E Toggle de Tema

## Roteiro

### Fase 1 — Desktop (1366x768)
1. `navigate_to_sandbox /` (sessão admin já ativa, tema atual = light por padrão).
2. Screenshot inicial (light).
3. Clicar no botão sol/lua no header → screenshot dark.
4. Validar visualmente: sidebar, cards de KPI, gráficos (Recharts usa `hsl(var(--*))` então deve seguir).
5. Navegar para `/metas` → confirmar persistência entre rotas.
6. Navegar para `/clima` → confirmar gráficos em dark.
7. Reload (`navigate_to_sandbox /` novamente) → confirmar que persiste como dark (localStorage `rh360-theme`).
8. Toggle de volta para light → screenshot.

### Fase 2 — Mobile (390x844)
1. `set_viewport_size 390x844` (preserva sessão).
2. Abrir menu mobile (hamburger) → confirmar sidebar drawer respeita tema atual.
3. Tocar no toggle de tema no header → screenshot.
4. Validar: backdrop, drawer, cards.
5. Reload → persistência ok.

### Fase 3 — Console & Network
- `read_console_logs` — sem erros relacionados a tema/localStorage.
- Sem requests de rede relacionados (tema é puro client-side).

## Entregáveis
- Matriz de validação: {desktop-light, desktop-dark, mobile-light, mobile-dark, persistência-reload, persistência-rota} × {render, sem erros}.
- Screenshots-chave (4-6 imagens).
- Lista de qualquer componente que **não** alterne corretamente (suspeitos: charts com cores hardcoded, gradientes em CSS).
- Se achar bug, paro e reporto antes de corrigir.

## Modo necessário
Default mode (browser automation, ~10-12 chamadas).
