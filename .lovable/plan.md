

## QA manual — fluxo de Ações em 1:1 (prazo via calendário)

Validar que `due_date` de uma action item é gravado e exibido no mesmo dia escolhido (sem shift de fuso).

### Roteiro

1. `navigate_to_sandbox` em `/oneonone`.
2. Aba **Próximas** → expandir uma 1:1 agendada (chevron ↓). Se vazia, abrir uma do **Histórico**.
3. Na seção **Action items**:
   - Preencher título: "Validar prazo do calendário".
   - Abrir o `DatePicker` "Prazo" → escolher um dia específico bem visível (ex.: dia **22** do mês atual).
   - Clicar **+** (Adicionar).
4. Verificar imediatamente na lista renderizada:
   - O ícone de calendário ao lado da ação mostra **"22/MM/AAAA"** (mesmo dia escolhido).
5. Recarregar a página (`navigate_to_sandbox` mesma rota) e expandir a 1:1 novamente → confirmar que o dia persistiu como **22** após round-trip ao backend.

### Critérios de sucesso

- Dia exibido = dia clicado no calendário (validação direta do `toLocalDateString` no submit + `formatLocalDateBR` na exibição).
- Persistência mantém o dia após reload (sem shift UTC).
- Sem erros no console.

### Plano B

- Se nenhuma 1:1 existir, criar uma rápida via "Agendar 1:1" antes de iniciar.
- Se preview exigir login, parar e pedir credenciais.
- Se o `DatePicker` não abrir dentro do `Collapsible`, screenshot + reportar regressão de `pointer-events-auto`.

### Limpeza

Remover a ação criada pelo botão lixeira (hover na linha) ao final.

### Não escopo

- Não testar toggle de "concluída".
- Não validar notificações.
- Não rodar suíte automatizada.

