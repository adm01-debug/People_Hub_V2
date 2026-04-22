

## Tornar a linha inteira do Audit Log clicável para abrir o modal de detalhes

### Diagnóstico

O modal de detalhes do evento já existe em `AuditLogTab.tsx` (linhas 668-726) com payloads "Antes/Depois", resumo de mudanças e dados do ator/alvo. Hoje só abre via botão `<Eye />` na última coluna — o usuário precisa mirar num alvo de 32px à direita.

A melhoria pedida é tornar **qualquer parte da linha** o gatilho, mantendo acessibilidade (teclado, screen reader) e sem regressão (highlight de burst, paginação, tooltips do `PersonCell`).

### Mudanças

**`src/components/audit/AuditLogTab.tsx`**:

1. **`<TableRow>` clicável** (linha 562):
   - `role="button"`, `tabIndex={0}`, `aria-label="Ver detalhes do evento de {action} em {data}"`.
   - `onClick={() => setSelected(e)}`.
   - `onKeyDown` — Enter ou Space abrem o modal (`preventDefault` no Space para não rolar).
   - Classes adicionais: `cursor-pointer hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset`.
   - Mantém `bg-warning/10 border-l-warning` quando highlighted (via `cn()` para combinar).

2. **Botão `<Eye />` na última coluna**: mantido como **affordance visual** ("clique para detalhes") mas com `tabIndex={-1}` (já é alcançável pelo row) e `onClick` com `e.stopPropagation()` redundante (mesmo handler).
   - Alternativa: trocar o botão por um ícone decorativo (`<Eye className="text-muted-foreground" aria-hidden />`) — mais limpo. Vou por essa: remove duplicidade no tab order.

3. **Tooltips do `PersonCell`**: o `TooltipTrigger` usa `<span>` que não conflita com o click do row. Verificar que o hover do tooltip não dispara o modal (não dispara — só click). OK sem mudança.

4. **Cursor wait quando `loading`**: a `<div>` wrapper já tem `cursor-wait`. Adicionar `pointer-events-none` na div também garante que cliques não disparem durante reload.

### Critérios de sucesso

- Clicar em qualquer célula da linha abre o modal com os detalhes daquele evento.
- Tab navega de linha em linha; Enter/Space abre o modal da linha focada.
- `aria-label` descritivo é lido por leitores de tela.
- Estado de hover visível (background sutil) indica que a linha é clicável.
- Highlight de burst (`bg-warning/10`) continua funcionando junto com o hover.
- Tooltips de `PersonCell` (UUIDs completos) continuam funcionando ao passar o mouse sem disparar o modal.
- Durante `loading`, cliques são bloqueados.
- Nenhuma quebra nos testes existentes (`audit-log-reload-and-reset.test.tsx` não toca em rows, só filtros e botão Recarregar).

### Detalhes técnicos

- Usar `cn()` de `@/lib/utils` para compor classes (highlight + hover + focus).
- `role="button"` em `<tr>` é aceito pelo ARIA — semanticamente o row vira um botão composto.
- Ícone `<Eye />` permanece visível como dica de "abre modal", mas vira decorativo (`aria-hidden`).
- Não muda o hook `useSecurityAuditLog`, RPC, migração nem tipos.

### Fora de escopo

- Atalho de teclado para abrir o último evento.
- Navegação prev/next entre eventos dentro do modal.
- Compartilhar link direto para um evento específico (`?audit=<id>`).
- Tornar o modal um drawer no mobile.

