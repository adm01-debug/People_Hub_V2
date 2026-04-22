

## Botão "Recarregar" + auto-reset de página ao mudar filtros na Auditoria

### Diagnóstico

`useSecurityAuditLog` já reseta para a página 1 quando filtros mudam (efeito com `isFirstRun.current` que pula a primeira execução e depois faz `setPage(1)` em qualquer mudança de filtro). Também já expõe `reload()` que recarrega a página atual.

Faltam duas coisas em `AuditLogTab.tsx`:

1. **Botão "Recarregar"** visível ao lado dos filtros, que chama `reload()` e dá feedback (spinner enquanto `loading=true` + announce de acessibilidade).
2. **Garantia de auto-reset**: o reset já funciona via hook, mas hoje o `initialPage` vem da URL (`?auditPage=N`) e na primeira mudança de filtro o reset funciona. Vou adicionar um teste de regressão simples para travar esse comportamento.

### Mudanças

**`src/components/audit/AuditLogTab.tsx`**:
- Importar ícone `RefreshCw` (já está importado).
- Desestruturar `reload` do hook `useSecurityAuditLog` (já é retornado, só precisa expor).
- Adicionar `<Button variant="outline" size="sm">` ao lado do botão "Limpar filtros" (ou abaixo do bloco de filtros, alinhado à direita) com:
  - Ícone `RefreshCw` com `animate-spin` quando `loading=true`.
  - `onClick` chama `reload()` + `announce("Auditoria recarregada")` via `useAnnounce`.
  - `aria-label="Recarregar auditoria"`.
  - `disabled={loading}`.

**`src/test/regressions/audit-log-reload-and-reset.test.tsx`** (novo):
- Renderiza `AuditLogTab` com mock de `supabase.rpc`.
- Cenário 1: navega para página 3 → muda `actionFilter` → assert que próxima chamada de `get_security_audit_log` usa `_offset: 0`.
- Cenário 2: clica no botão "Recarregar" → assert que `supabase.rpc` é chamado novamente com os mesmos params.

### Mudanças de arquivos

**Modificados:**
- `src/components/audit/AuditLogTab.tsx` — botão "Recarregar" + announce.

**Novos:**
- `src/test/regressions/audit-log-reload-and-reset.test.tsx` — regressão.

**Sem mudanças em:** hook `useSecurityAuditLog` (já tem `reload` e auto-reset), RPC, edge function, migrações.

### Critérios de sucesso

- Aba Auditoria mostra botão "Recarregar" com ícone girando enquanto carrega.
- Clicar no botão refaz a query e anuncia "Auditoria recarregada" via live region.
- Mudar qualquer filtro (ação, ator, target, período, tabela) volta para página 1 automaticamente, mesmo estando em página 5.
- Botão fica desabilitado enquanto `loading=true` para evitar duplo clique.
- Teste de regressão garante reset + reload.

### Detalhes técnicos

- Reuso do `useAnnounce` para acessibilidade — segue padrão de outras mutações.
- O reset para página 1 já existe em `useSecurityAuditLog.ts` (linhas 60-67) — não precisa tocar; só validar com teste.
- Botão posicionado logo após "Limpar filtros" na barra de ações dos filtros.

### Fora de escopo

- Auto-refresh periódico (polling).
- Realtime via Supabase channel para `security_audit_log` (volume alto, custo desnecessário).
- Atalho de teclado para recarregar.

