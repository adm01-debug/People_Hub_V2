

## Atalho adicional para fixar/desafixar (alt+P)

Cmd+D já existe e funciona. Você pediu uma alternativa — vou adicionar **Alt+P** (Option+P no Mac) como atalho complementar, mantendo Cmd+D.

### Por que Alt+P (e não Cmd+P ou tecla `p` solta)

- **Cmd+P / Ctrl+P**: capturado pelo navegador (Imprimir) em muitos contextos — tentar `preventDefault` funciona, mas vai contra a expectativa do usuário e atrapalha quem realmente quer imprimir.
- **Tecla `p` solta**: o `CommandInput` está com foco enquanto o Cmd+K está aberto, então digitar `p` filtraria a busca em vez de fixar. Inviável.
- **Alt+P / Option+P**: livre em browsers, não conflita com digitação no input (Alt suprime a entrada de caractere), e é mnemônico (`P` de Pin).

### Mudanças

**Apenas `src/components/layout/GlobalSearch.tsx`** (orquestrador):

1. **Estender o listener existente** (linhas 132-150) para aceitar dois atalhos:
   - `(metaKey || ctrlKey) && key === "d"` → comportamento atual.
   - `altKey && key.toLowerCase() === "p"` → novo atalho.
   - Mesma lógica de lookup via `[cmdk-item][data-selected="true"]` → `data-value` → `pinnableMap`.

2. **Helper `getShortcutPLabel()`** retornando `⌥P` no Mac e `Alt P` no resto — mesmo padrão dos outros helpers de label.

3. **Atualizar dica do rodapé**: 
   - Antes: `... · ${shortcutD} fixar`
   - Depois: `... · ${shortcutD}/${shortcutP} fixar`

### O que NÃO muda

- `usePinnedSearches`, `pinnableMap`, subcomponentes de `global-search/` — nada toca.
- Cmd+D continua funcionando idêntico.
- Testes existentes (`GlobalSearch.test.tsx`) seguem passando — não testam atalhos de teclado especificamente.

### Validação

1. Abrir Cmd+K, digitar nome de colaborador, navegar com ↓ até o resultado.
2. **Alt+P** → ícone vira PinOff, item aparece em Fixados.
3. **Alt+P** novamente no mesmo item → desafixa.
4. Cmd+D continua funcionando como antes.
5. Em modo `>` ou sem item selecionado → no-op silencioso (igual ao Cmd+D hoje).

