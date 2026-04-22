

## Filtros server-side na aba Auditoria já estão implementados — falta apenas confirmar e (opcional) adicionar feedback visual

### Diagnóstico

Auditei `useSecurityAuditLog.ts`, `AuditLogTab.tsx` e a RPC `get_security_audit_log`. **Os filtros server-side já existem e funcionam em todo o histórico**:

- A RPC aceita `_action`, `_actor_search`, `_target_table`, `_target_id_search`, `_target_user_search`, `_date_from`, `_date_to` e aplica `WHERE` + `COUNT(*) OVER()` antes do `LIMIT/OFFSET`. Ou seja, a busca varre **toda a tabela**, não só a página atual.
- O hook passa todos esses parâmetros e dispara reload via `useEffect([load, page])` quando qualquer filtro muda.
- A UI em `AuditLogTab.tsx` tem inputs para: ação (select), ator (texto), tabela (select), target ID (texto), usuário-alvo (texto), data inicial e data final.
- Ao mudar qualquer filtro, o hook reseta para página 1 (`isFirstRun` ref) e a paginação reflete o `total_count` filtrado, não o total bruto.

**Conclusão:** o pedido já está atendido pela arquitetura atual. Buscar "maria" no campo Ator com 50k logs vai retornar todos os matches com paginação correta, sem precisar carregar tudo no cliente.

### O que falta — pequenas melhorias de UX (opt-in)

Como a infraestrutura está completa, esta iteração adiciona apenas **polimento visual** que torna óbvio para o admin que a busca é global:

**`src/components/audit/AuditLogTab.tsx`**

1. **Debounce de 300ms nos inputs de texto** (ator, target ID, usuário-alvo). Hoje cada tecla dispara uma RPC; com debounce, só dispara após o usuário parar de digitar. Implementado com `useEffect` + `setTimeout` em estado intermediário (`actorSearchInput` → `actorSearch` após 300ms).

2. **Indicador "filtros ativos"** logo acima da tabela: badge com contagem (ex.: "3 filtros ativos") + botão "Limpar todos" que reseta os 7 campos de uma vez. Hoje só dá pra limpar um a um.

3. **Texto explicativo** abaixo da contagem: quando há filtros ativos, mostrar "Buscando em todo o histórico (X eventos correspondem)" em vez de só "Mostrando 1–25 de X". Reforça que a busca não é local.

4. **Estado de loading sutil nos inputs** durante a query: opacity 0.6 + cursor `wait` na tabela enquanto `loading=true` após mudança de filtro, para feedback de que algo está acontecendo.

### Critérios de sucesso

- Digitar "maria" no campo Ator com 50k logs retorna apenas os matches, paginados, com `total_count` correto refletindo o filtro.
- Combinar `action=role_granted` + `dateFrom=2026-01-01` + `targetUserSearch=joão` aplica os 3 filtros via RPC, não via filtro client-side.
- Inputs de texto não disparam RPC a cada tecla (debounce 300ms verificado por contagem de calls no devtools).
- Botão "Limpar todos" reseta os 7 campos e volta para a primeira página.
- Badge de contagem reflete o número real de filtros ativos (não conta strings vazias).

### Detalhes técnicos

- Sem mudanças em RPC, hook, schema, migração ou índices — todo o backend já está pronto.
- Mudanças concentradas em `AuditLogTab.tsx`: novo estado intermediário para debounce, função `clearAllFilters`, badge + botão acima da tabela.
- Debounce implementado inline com `useEffect` (sem biblioteca nova como `use-debounce`).
- Sem impacto em testes existentes (`AuditLogTab` não tem cobertura de snapshot).

### Fora de escopo

- Salvar filtros na URL (`?action=role_granted&actor=maria`) para compartilhar links — próxima iteração, pareada com o `auditPage` já persistido.
- Ordenação por coluna clicável.
- Export CSV dos resultados filtrados.
- Filtro multi-seleção em "Ação" (atual: single-select).

