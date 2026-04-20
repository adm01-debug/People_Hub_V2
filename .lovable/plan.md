

## Teste end-to-end: Recentes do Cmd+K

Validar persistência da seção "Recentes" via interação real no preview.

### Passos

1. **Abrir preview** em `/` (Dashboard, autenticado).
2. **Abrir Cmd+K** clicando no botão "Abrir busca global" no header.
3. **Selecionar 3 itens distintos** (1 colaborador, 1 objetivo, 1 feedback se houver — caso contrário, 3 colaboradores ou o que estiver disponível no índice). Cada clique navega e fecha o diálogo.
4. **Reabrir Cmd+K** e capturar screenshot — verificar que a seção "Recentes" lista os 3 itens na ordem inversa de seleção (mais recente primeiro).
5. **Recarregar a página** (`navigate_to_sandbox` em `/`) e reabrir Cmd+K — confirmar que "Recentes" persiste após reload (validação do `localStorage` `hr:recent-searches:v1`).
6. **Clicar em "Limpar histórico"** dentro da seção Recentes — confirmar que a seção desaparece.
7. **Reabrir Cmd+K** uma última vez para confirmar que Recentes está vazio.

### Critérios de sucesso

- Após 3 seleções, Cmd+K mostra 3 itens em "Recentes".
- Após reload, os mesmos 3 itens continuam em "Recentes".
- Após "Limpar histórico", a seção some e não retorna.
- Sem erros no console relacionados a `localStorage` ou `cmdk`.

### Observações

- Se houver menos de 3 entidades reais no banco do usuário logado, ajustar o teste para o que estiver disponível (mínimo 1 item para validar o fluxo).
- Se a sessão não estiver autenticada no preview, parar e pedir login manual antes de prosseguir (não preencher credenciais automaticamente).
- Não interagir com itens "Fixados" neste teste — escopo aqui é exclusivamente Recentes + persistência + limpar.

