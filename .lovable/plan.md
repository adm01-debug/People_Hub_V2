

## Validar sincronização de pinned items entre abas via storage event

Smoke test manual com `browser--navigate_to_sandbox` para verificar que `usePinnedSearches` propaga mudanças entre abas via `localStorage` + evento `storage` (mesmo padrão de `useRecentSearches`).

### Limitação técnica

A ferramenta de browser automation opera **uma única aba por sessão** — não consigo abrir duas janelas reais simultaneamente. Para simular sincronização cross-tab vou:

1. Abrir o preview, autenticar (se necessário) e abrir Cmd+K.
2. Fixar um item (ex.: um perfil ou objetivo) — confirmar ícone vira `PinOff` e item aparece na seção "Fixados".
3. Inspecionar `localStorage.getItem('hr:pinned-searches:v1')` (ou chave equivalente) via `browser--observe`/console para confirmar persistência.
4. Disparar manualmente um `StorageEvent` no console simulando outra aba: `window.dispatchEvent(new StorageEvent('storage', { key: 'hr:pinned-searches:v1', newValue: '[]' }))` e confirmar que a UI esvazia "Fixados" sem reload.
5. Recarregar a página (equivalente a "reabrir Cmd+K em outra aba") e confirmar que o estado persiste corretamente.

### Passos detalhados

1. `navigate_to_sandbox` → `/dashboard`.
2. Abrir Cmd+K (`act`: pressionar Ctrl+K ou clicar no trigger de busca no header).
3. Digitar uma query simples (ex.: "ana") para popular resultados.
4. Clicar no ícone de pin de um resultado → confirmar ícone vira `PinOff` e item migra para "Fixados".
5. Fechar Cmd+K, reabrir → confirmar que "Fixados" persiste no topo.
6. Via console (`browser--read_console_logs` após injetar via `act`), inspecionar `localStorage` para confirmar chave/valor.
7. Simular evento storage de "outra aba" desfixando o item; confirmar reflexo imediato sem F5.
8. Recarregar página; confirmar estado final consistente.

### Critérios de aceite

| Cenário | Esperado |
|---|---|
| Fixar item | Ícone muda; item aparece em "Fixados"; `localStorage` atualizado |
| Storage event externo (desfixar) | "Fixados" atualiza sem reload |
| Reload da página | Estado persiste exatamente como deixado |
| Reordenação via drag (se houver tempo) | Nova ordem persiste após reload |

### Falhas possíveis e diagnóstico

- **Não persiste**: `usePinnedSearches` pode não escrever em `localStorage` — inspecionar hook.
- **Não escuta `storage`**: hook pode faltar `addEventListener('storage', ...)` — mesmo bug que já foi resolvido em `useRecentSearches`.
- **Cmd+K não abre**: atalho pode estar capturado por extensão; usar trigger visual no header.

### Não escopo

- Sem testar realmente duas abas físicas (limitação do browser tool); a simulação via `dispatchEvent('storage')` é equivalente funcional.
- Sem alterar código — apenas validação. Se faltar listener de `storage`, abrir nova iteração para corrigir.
- Sem testar reorder via DnD entre abas (escopo de teste futuro se relevante).

