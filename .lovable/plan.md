

## Validar persistência e sincronização de buscas fixadas (Cmd+K)

Verificação no preview, sem mudanças de código. Exercita o hook `usePinnedSearches` (storage local + sincronização entre abas via `storage` event ou Supabase Realtime, conforme implementado).

### Pré-requisitos

- Logado no preview.
- Existir pelo menos 1 colaborador (perfil) e 1 objetivo indexados na busca global.

### Passos

1. **Abrir Cmd+K** na aba A do preview.
2. **Fixar um colaborador**: digitar nome, localizar resultado, acionar ação "Fixar" (ícone pin).
3. **Fixar um objetivo**: limpar busca, digitar título do objetivo, fixar.
4. **Confirmar visualmente** que ambos aparecem na seção "Fixados" no topo do Cmd+K.
5. **Recarregar a página** (F5). Reabrir Cmd+K → confirmar que os 2 fixados persistem.
6. **Abrir o preview em uma segunda aba** (aba B). Abrir Cmd+K → confirmar que os mesmos 2 fixados aparecem.
7. **Desfixar o objetivo na aba B**.
8. **Voltar à aba A**, reabrir Cmd+K → confirmar que o objetivo sumiu (sincronização cross-tab).

### Critérios de sucesso

- Após reload: 2 itens fixados continuam visíveis.
- Em nova aba: mesmos 2 itens aparecem sem precisar refixar.
- Desfixar em uma aba reflete na outra (após reabrir Cmd+K, no mínimo).

### Sem alterações de código

Apenas verificação manual. Se algum passo falhar, abro plano dedicado para investigar `usePinnedSearches` (storage key, sync mechanism, race conditions).

### Observação

Vou usar o browser para automatizar os passos 1–6. O passo 7–8 (segunda aba real) o navegador headless não suporta nativamente — vou simular abrindo o preview duas vezes em sessões separadas, ou pedir confirmação manual ao final.

