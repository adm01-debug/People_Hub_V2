

## Persistir página e tamanho de página na URL do Rate Limit Hits

Sincronizar `page` e `pageSize` da aba Rate Limit Hits com a query string, para que recarregar ou compartilhar o link reproduza exatamente a mesma visualização.

### Como funciona

A URL passa a aceitar dois parâmetros novos:

- `page=N` — página atual (inteiro ≥ 1)
- `pageSize=25|50|100` — itens por página (whitelist)

Ao abrir o link, o estado é hidratado a partir da URL. Ao trocar de página ou tamanho, a URL é atualizada via `setSearchParams(..., { replace: true })` (sem poluir o histórico do browser). Quando filtros mudam e a página é resetada para 1, `page` é removido da URL para manter o link limpo.

### Mudanças

**1. `src/components/audit/RateLimitHitsTab.tsx`**

- Ler `page` e `pageSize` iniciais de `searchParams` na primeira renderização (validação: `page` ≥ 1; `pageSize` ∈ `{25, 50, 100}`, fallback `25`).
- Estado novo: `pageSize` (controlado, antes era constante `25`). Adicionar `NativeSelect` "Itens por página" no rodapé da paginação (à esquerda do contador de range), com 3 opções.
- Passar `pageSize` para `useRateLimitHits` (já aceita via options).
- `useEffect` que sincroniza URL quando `page` ou `pageSize` mudam:
  - Se `page === 1`, remove `page` da URL (default implícito).
  - Se `pageSize === 25`, remove `pageSize` da URL (default implícito).
  - Caso contrário, escreve o valor.
  - Usa `replace: true` para não empilhar histórico.
- Quando o usuário troca `pageSize`, resetar `page` para 1 (a página atual perde sentido no novo tamanho).
- `clearFilters` permanece sem mexer em `page`/`pageSize` (são preferências de visualização, não filtros).

**2. Sem mudanças no hook**

`useRateLimitHits` já aceita `pageSize` em `UseRateLimitHitsOptions`. Apenas a tab passa a controlá-lo.

### Critérios de sucesso

- Abrir `/configuracoes?tab=audit&view=rate-limit-hits&page=3&pageSize=50` mostra a página 3 com 50 itens carregados.
- Mudar de página atualiza a URL sem recarregar; voltar/avançar no browser não cria entradas extras.
- Trocar `pageSize` reseta para página 1 e atualiza a URL.
- Defaults (`page=1`, `pageSize=25`) ficam implícitos: URL fica limpa quando estão nos valores padrão.
- Compartilhar o link reproduz a visualização exata, incluindo filtros já persistidos (`period`, `since`) combinados com `page` e `pageSize`.
- Valores inválidos na URL caem para os defaults sem erro.

### Detalhes técnicos

- Whitelist de `pageSize`: `[25, 50, 100]` — evita valores absurdos via URL.
- Sincronização unidirecional após mount: estado é a fonte de verdade; URL é espelho. Hidratação só na inicialização (não re-lê a URL a cada render para evitar loops).
- `setSearchParams` preserva os outros params (`tab`, `view`, `period`, `since`) usando `URLSearchParams` baseado no atual.
- Sem novos índices, RPC ou migrações.

### Fora de escopo

- Persistir `search`, `period`, `type`, `sort` na URL (search é digitação; outros podem virar próxima iteração).
- Atalho de teclado para navegar páginas.
- Botão "copiar link desta visualização".

