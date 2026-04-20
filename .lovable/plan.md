

## Respeitar `prefers-contrast: more` do sistema

Detectar a media query `prefers-contrast: more` e ativar alto contraste automaticamente **apenas** quando o usuário ainda não fez uma escolha manual, preservando override explícito.

### Mudança em `src/hooks/useTheme.tsx`

1. **Separar "escolha do usuário" de "estado efetivo"**:
   - Renomear conceitualmente o storage key `rh360-high-contrast` para armazenar `"true" | "false" | null`. `null` = não definido (segue sistema).
   - Novo estado interno `highContrastPreference: boolean | null` (substitui o boolean atual).
   - Novo estado `systemHighContrast: boolean` (espelha `matchMedia("(prefers-contrast: more)")`).
   - `highContrast` exposto = `preference ?? systemHighContrast`.

2. **Inicialização**:
   - `getInitialHighContrastPreference()`: lê localStorage; retorna `true` se `"true"`, `false` se `"false"`, `null` caso contrário (inclusive valores legados ausentes).
   - `getInitialSystemHighContrast()`: `window.matchMedia("(prefers-contrast: more)").matches`.

3. **Listener de sistema** (espelha o padrão já usado para `prefers-color-scheme`):
   ```ts
   useEffect(() => {
     const mq = window.matchMedia("(prefers-contrast: more)");
     const handler = (e: MediaQueryListEvent) => setSystemHighContrast(e.matches);
     mq.addEventListener("change", handler);
     return () => mq.removeEventListener("change", handler);
   }, []);
   ```

4. **Persistência ajustada**:
   - `useEffect` que grava no localStorage só persiste quando `preference !== null`.
   - Se `preference === null`, faz `removeItem(HC_STORAGE_KEY)` para manter coerência (evita lixo de sessões anteriores).

5. **API pública preservada + extensão mínima**:
   - `highContrast: boolean` — continua sendo o valor efetivo (override OU sistema). Nenhum consumidor (`AppHeader`, `Configuracoes`) precisa mudar.
   - `setHighContrast(b: boolean)` — define preferência manual (override).
   - `toggleHighContrast()` — alterna baseado no estado efetivo atual e grava como preferência manual.
   - **Nova função opcional** `resetHighContrastToSystem()`: define `preference = null`, voltando a seguir o sistema. Não é consumida agora; fica disponível para um futuro botão "Usar configuração do sistema" em `/configuracoes`.

6. **Aplicação da classe `hc`**: `useEffect` continua igual, usando o valor efetivo `highContrast`.

### Sem mudanças

- `AppHeader.tsx` — continua chamando `toggleHighContrast()`; ao alternar, vira override manual (comportamento esperado: clique do usuário ganha precedência).
- `Configuracoes.tsx` — `Switch` continua funcionando; `checked={highContrast}` reflete valor efetivo, `onCheckedChange={toggleHighContrast}` cria override.
- `index.css`, tokens AAA, testes existentes.
- Sem nova dependência, sem migração, sem schema.

### Compatibilidade com valores legados

- Usuários que já têm `"true"` ou `"false"` em localStorage mantêm sua escolha manual (parsing explícito).
- Apenas storage **ausente** (`null`) passa a seguir o sistema.

### Validação manual

1. Sem nada em localStorage + SO com alto contraste ligado → app inicia com classe `hc`.
2. Sem nada em localStorage + SO normal → app inicia sem `hc`.
3. Mudar `prefers-contrast` no SO durante a sessão (DevTools → Rendering → Emulate CSS media feature `prefers-contrast: more`) → classe `hc` aparece/desaparece em tempo real.
4. Clicar no botão do header → grava override; mudanças subsequentes do SO são ignoradas.
5. Reload preserva override.

### Notas técnicas

- `prefers-contrast` é suportado em Chromium 96+, Firefox 101+, Safari 18+. Em browsers sem suporte, `matchMedia(...).matches` retorna `false` silenciosamente — comportamento idêntico ao atual (sem regressão).
- Sem `flash of wrong contrast` no SSR pois o app é client-side; primeiro paint já tem o estado correto.

