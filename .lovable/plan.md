
Read-only mode — não posso executar browser tools. Vou apresentar o plano de teste E2E que executarei após aprovação.

## Plano de teste

### Desktop (1280x720)
1. `navigate_to_sandbox` → `/dashboard` (login se necessário; parar e avisar se cair em /auth).
2. `read_console_logs` baseline.
3. `act` press `Meta+k` (e fallback `Control+k`) → screenshot para confirmar que o `CommandDialog` abriu.
4. `act` type "ana" (ou primeiro nome conhecido — se index vazio, tentar "a" só pra acionar resultados).
5. `observe` para listar items renderizados no grupo "Colaboradores".
6. `act` press `ArrowDown` 1–2x → screenshot (confirmar item selecionado via `data-selected=true`).
7. `act` press `Enter`.
8. `get_url` → confirmar redirecionou para `/feedback?to=<uuid>`.
9. `read_console_logs` (procurar erros do índice / supabase).

### Mobile (390x844)
1. `set_viewport_size` 390x844.
2. `navigate_to_sandbox` `/dashboard`.
3. Screenshot do header — confirmar que botão de busca aparece como ícone (label "Buscar..." escondido em <sm).
4. `act` click no botão de busca (aria-label "Abrir busca global").
5. `act` type parte do nome → `observe` resultados.
6. `act` tap no primeiro resultado (em mobile não testar setas — não é fluxo real de toque).
7. `get_url` → confirmar navegação.
8. Screenshot final.

### Critérios de sucesso
- Atalho abre o dialog em desktop.
- Resultados de "Colaboradores" aparecem ao digitar.
- ArrowDown muda seleção; Enter navega para `/feedback?to=<id>`.
- Em mobile: botão-ícone abre dialog, tap em item navega.
- Sem erros no console relacionados a `useGlobalSearchIndex` ou supabase.

### Fallbacks
- Se `Meta+k` não disparar (focus issues), clicar no botão da `GlobalSearch` como alternativa e reportar.
- Se não houver perfis no índice, reportar que o teste de seleção ficou vazio (ainda valida abertura/atalho/UX).
- Se cair em /auth, parar e pedir login ao usuário.

### Reporte final
- Resumo do que foi testado, screenshots-chave, URLs visitadas, qualquer bug encontrado (com fix se trivial e read-only permitir apenas reportar).
