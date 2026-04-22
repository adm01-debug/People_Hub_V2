

## Garantir reflexo imediato dos fixados entre abas via `storage` event

### Diagnóstico

`src/hooks/usePinnedSearches.ts` já tem um listener de `storage` event, mas há **três bugs sutis** que impedem o sync imediato em alguns cenários:

1. **Listener anexado dentro de `subscribe`, mas só uma vez** (`storageListenerAttached` flag): se **todos** os componentes desmontarem (ex.: fechar Cmd+K + sair de `/buscas-fixadas`), o conjunto `subscribers` fica vazio. O listener de `storage` ainda existe e atualiza `pinnedState`, mas quando um novo componente monta e chama `getSnapshot`, ele recebe o estado correto — OK. Porém o listener nunca é removido (vazamento leve) e, mais grave: se a aba B nunca montou nenhum componente que use o hook, o listener nunca foi anexado, então ela perde eventos até o primeiro mount. Como o mount lê via `readStorage()`, isso ainda funciona — mas se a aba B já tem o Cmd+K **aberto** e a aba A escreve depois, e o listener de B só foi anexado **depois** do open do Cmd+K (foi), tudo bem.

   **Cenário real que falha:** se o Cmd+K em B foi aberto **antes** de qualquer pin existir, `subscribe` foi chamado e o listener anexado — OK. Mas se a aba B está em uma rota sem GlobalSearch e sem PinnedSearches (improvável já que GlobalSearch está no header global), nenhum subscribe acontece. **Não é um bug real no app atual** porque `GlobalSearch` está no header global.

2. **Bug real — listener com `addEventListener` sem `removeEventListener`**: o listener de `storage` é anexado uma vez e nunca removido. Tecnicamente um vazamento, mas não quebra funcionalidade.

3. **Bug real — `storage` event não dispara na própria aba que escreveu**. Isso é especificação do browser, não bug. **Já tratamos** via `notify()` direto após `writeStorage`. ✅

4. **Bug real e crítico — `setPinnedState` faz `writeStorage` sempre, inclusive quando o update veio do `storage` event**: quando aba B recebe `storage` event e atualiza `pinnedState = readStorage()` + `notify()`, isso é OK. Mas se algum componente em B reagir e chamar `pin()`/`unpin()`, vai escrever de volta no storage e disparar o evento na aba A — loop potencial. Hoje não há reação automática, só ação do usuário, então não dispara loop. ✅

5. **Bug REAL que afeta o comportamento percebido**: o handler de `storage` não checa `e.newValue`. Se outra aba **limpou** o storage (`removeItem`), `e.newValue === null` e `readStorage()` retorna `[]` — OK. Mas o handler também não verifica `e.storageArea === window.localStorage` (defensivo contra `sessionStorage` events com mesmo key, raro). 

6. **Bug REAL #6 (o que causa "não reflete imediatamente"):** o listener é registrado **dentro de `subscribe`**, ou seja, **só após o primeiro `useSyncExternalStore` montar**. Se a aba B carrega o app mas nenhum componente que usa o hook está montado naquele momento (ex.: usuário em `/configuracoes` com Cmd+K fechado), o listener **não está ativo**. Quando a aba A escreve, B perde o evento. Quando o usuário em B abre o Cmd+K depois, o `useSyncExternalStore` chama `getSnapshot()` que retorna o `pinnedState` em memória **desatualizado** (porque `readStorage()` só foi chamado no module-init, antes da escrita de A).

   **Esse é o bug a corrigir.**

### Correção

**`src/hooks/usePinnedSearches.ts`**:

1. **Anexar o listener de `storage` no escopo do módulo**, não dentro de `subscribe`. Assim ele está sempre ativo desde o load do módulo, independente de componentes montados.

2. **Remover o flag `storageListenerAttached`** (não mais necessário) e a lógica condicional dentro de `subscribe`.

3. **Endurecer o handler**:
   - Checar `e.storageArea === window.localStorage` (defensivo).
   - Checar `e.key === STORAGE_KEY` (já feito).
   - Re-ler com `readStorage()` em vez de `JSON.parse(e.newValue)` — garante validação consistente e trata `e.newValue === null` (clear) corretamente.
   - Comparar antes de `notify()`: se o novo array é igual ao atual (mesmo length + mesmos `id+kind+ts`), pular `notify` para evitar re-render desnecessário.

4. **Subscribe limpo**: só adiciona/remove do `subscribers` set.

5. **Garantia adicional — refresh defensivo no mount**: ao montar, chamar uma vez `pinnedState = readStorage()` + `notify()` se diferente. Cobre o caso edge de aba B ter o módulo carregado **antes** de A escrever, mas o listener de storage ter falhado por algum motivo (extensão de browser, etc.). Implementar dentro de `subscribe`: na primeira inscrição (quando `subscribers.size` vai de 0 para 1), re-ler do storage e notificar se mudou.

### Critérios de sucesso

- Aba A fixa item → aba B (com Cmd+K **fechado**) abre Cmd+K depois → item aparece imediatamente.
- Aba A fixa item → aba B (com Cmd+K **aberto** ou em `/buscas-fixadas`) reflete sem reload (já funcionava, manter).
- Aba A faz "Limpar tudo" → aba B reflete remoção sem reload.
- Aba A reordena → aba B reflete nova ordem.
- Sem loops: escrever em A não causa A reagir ao próprio evento (browser não dispara local; mantemos `notify()` direto).
- Sem re-renders desnecessários quando o conteúdo é idêntico.
- Testes existentes (`useNotifications.*`, `GlobalSearch.test`, `buildPinnableMap.test`) continuam passando — hook não muda contrato público.

### Detalhes técnicos

- O listener no escopo do módulo só é registrado uma vez (módulo é singleton ESM). `if (typeof window !== "undefined")` guarda contra SSR.
- Comparação de igualdade rasa: mesmo length + mesma sequência de `${kind}:${id}:${ts}`. Suficiente porque ts muda quando reordenamos? Não — reorder não muda ts. Então comparar por `${kind}:${id}` na mesma ordem. Se ordem mudou, não são iguais → notifica. ✅
- Não muda API pública do hook (`pin`, `unpin`, `isPinned`, `reorder`, `clear`, `items`).

### Mudanças de arquivos

**Modificados:**
- `src/hooks/usePinnedSearches.ts` — listener de `storage` movido para escopo do módulo, hardening do handler, refresh defensivo no primeiro subscribe.

**Sem mudanças em:** `GlobalSearch.tsx`, `PinnedSearches.tsx`, testes, tipos, RPC, migrações.

### Fora de escopo

- `BroadcastChannel` API (overkill para um único `localStorage` key; `storage` event basta).
- Sync entre browsers diferentes ou dispositivos (exigiria backend).
- Animação de "novo item chegou" no Cmd+K da aba B.
- Toast notificando "fixados sincronizados" (ruidoso).

