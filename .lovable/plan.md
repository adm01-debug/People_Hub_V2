

## Teste end-to-end: radar no Dashboard + botão de alto contraste no header

Validar via browser automation o fluxo completo do botão de alto contraste no `AppHeader` (não o atalho de teclado, já coberto), em conjunto com a renderização do radar de competências no Dashboard.

### Cenário

1. **Navegar** para `/dashboard` (sandbox).
   - Se cair em `/auth`, parar e pedir login (sem preencher credenciais).
2. **Radar renderiza**:
   - `observe` por elemento SVG do `PerformanceRadarChart` (procurar container Recharts ou subject "Liderança"/"Comunicação").
   - Screenshot para confirmar visualmente (sem erros de invariant no console).
   - `read_console_logs` filtrando por `angleAxisId|radiusAxisId|Invariant` — esperado vazio.
3. **Estado inicial do botão de alto contraste**:
   - `observe` o botão por `aria-label` contendo "Alto contraste".
   - `extract` `aria-pressed` (esperado `"false"`) e classe `hc` no `<html>` (esperado ausente).
4. **Ativar via clique**:
   - `act` clicar no botão.
   - `extract` novamente: `aria-pressed="true"`, `<html>` contém `hc`, `localStorage["rh360-high-contrast"] === "true"`.
   - Verificar região aria-live (polite ou assertive) contém "Alto contraste ativado" (extract do texto dentro de `[aria-live]`).
   - Screenshot pós-ativação.
5. **Desativar**:
   - `act` clicar de novo.
   - `extract`: `aria-pressed="false"`, classe `hc` removida, anúncio "Alto contraste desativado".
6. **Console limpo**: `read_console_logs` sem novos errors críticos durante o fluxo.

### Critérios de sucesso

- Radar SVG presente no DOM, sem warnings de invariant Recharts.
- 2 toggles consecutivos com `aria-pressed` + classe `hc` + `localStorage` + anúncio aria-live coerentes.
- Sem erros novos no console.

### Pré-requisitos / parada

- Sessão autenticada na preview. Se `/auth` aparecer, parar e avisar.
- Browser indisponível: reportar e parar (sem retry).

### Fora de escopo

- Sem testar o atalho `Alt+Shift+H` (já coberto em testes unitários).
- Sem alterar código.
- Sem testar outras páginas (Clima, PDI) — foco no Dashboard + header.
- Sem validação visual detalhada do estilo `hc`, só presença da classe e atributos ARIA.

