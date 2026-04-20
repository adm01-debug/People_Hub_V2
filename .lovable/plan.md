

## Teste end-to-end: Modo de alto contraste (AAA)

Validar ativação, propagação visual e persistência do toggle de alto contraste em `/configuracoes` → aba "Acessibilidade".

### Passos

1. **Abrir preview** em `/configuracoes` via `navigate_to_sandbox`. Se houver tela de login, parar e pedir login manual ao usuário (sem preencher credenciais).
2. **Selecionar aba "Acessibilidade"** com `act` (clique no `TabsTrigger value="accessibility"`).
3. **Snapshot inicial**: `screenshot` do card "Modo de alto contraste" mostrando estado "Desativado".
4. **Ativar toggle**: `act` clicar no `Switch` com `aria-label="Alternar modo de alto contraste"`.
5. **Validar ativação**:
   - `extract` para confirmar que o texto mudou para "Ativado".
   - `extract` em `<html>` para confirmar presença da classe `hc` no `documentElement` (espelha `useTheme` → `root.classList.toggle("hc", highContrast)`).
   - `extract` em `localStorage.getItem("rh360-high-contrast")` → deve ser `"true"` (via `extract` com schema custom ou avaliação visual).
6. **Navegar pelas páginas-alvo** com `navigate_to_sandbox`:
   - `/` (Dashboard) → `screenshot` para inspeção visual de contraste em cards, KPIs, gráficos.
   - `/metas` → `screenshot` (cards de objetivos, KRs, progress bars).
   - `/clima` → `screenshot` (métricas, gráficos, tabs).
7. **Validação visual de contraste AAA** em cada screenshot:
   - Texto principal sobre fundos: comparar visualmente nitidez.
   - Confirmar que badges, links e estados ativos permanecem distinguíveis.
   - Como `axe`/`color-contrast` está desabilitado nos testes (jsdom não computa cores), a verificação aqui é **inspeção visual + presença da classe `hc`** que aplica os tokens AAA via `src/index.css`.
8. **Persistência**:
   - Recarregar página atual via `navigate_to_sandbox` para a mesma rota (força reload completo).
   - `extract` em `<html>` → classe `hc` deve continuar presente após reload.
   - `extract` no card de Acessibilidade após voltar a `/configuracoes` → estado "Ativado" preservado.
9. **Cleanup opcional**: desativar o toggle no final para não deixar o preview em estado modificado (perguntar antes se o usuário prefere manter ativado).

### Critérios de sucesso

- Toggle reflete estado "Ativado" e `<html>` ganha classe `hc` imediatamente.
- `localStorage["rh360-high-contrast"] === "true"`.
- Screenshots de Dashboard/Metas/Clima mostram contraste visualmente reforçado (texto mais nítido, bordas mais marcadas).
- Após reload, classe `hc` permanece e UI continua em alto contraste.
- Sem erros no console relacionados a `useTheme` ou `localStorage`.

### Limitações conhecidas

- Inspeção de contraste **AAA real (7:1)** não é mensurável via screenshot — a validação automatizada confirma propagação da classe `hc` e persistência, e a verificação 7:1 dos tokens já foi auditada manualmente conforme nota em `src/test/a11y/pages.test.tsx`.
- Se a sessão não estiver autenticada, o teste para no passo 1 com instrução clara ao usuário.

### Sem mudanças de código

Plano exclusivamente de validação. Nenhum arquivo será editado.

