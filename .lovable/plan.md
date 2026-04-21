

## Teste manual do fluxo de validação de datas no formulário Novo PDI

Verificar via browser tools que o formulário `PDIPlanForm` reage corretamente quando o usuário inverte a ordem de início/fim, exibindo a mensagem de erro e desabilitando o botão "Criar PDI".

### Passos

1. `browser--navigate_to_sandbox` → `/pdi`.
2. `browser--act` → clicar em **Novo PDI** para abrir o dialog.
3. `browser--act` → abrir o DatePicker de **Início**, selecionar **22/04** (mês corrente).
4. `browser--act` → abrir o DatePicker de **Fim**, selecionar **25/04**.
5. `browser--screenshot` → snapshot do estado válido (sem mensagem de erro, botão habilitado se `title` preenchido).
6. Preencher **Título** com `QA datas` (`browser--act` fill) para isolar a validação de data como única causa de bloqueio do botão.
7. `browser--act` → reabrir o DatePicker de **Início** e mudar para **26/04** (depois do fim).
8. `browser--screenshot` → snapshot do estado inválido.
9. `browser--observe` no dialog para confirmar:
   - Mensagem `"A data de fim deve ser igual ou posterior ao início."` visível com `role="alert"` e `id="pdi-end-error"`.
   - `aria-invalid="true"` no trigger do DatePicker de fim.
   - Botão **Criar PDI** com atributo `disabled`.

### Pontos de atenção

- O `DatePicker` de fim tem `disabledDates={start ? (date) => date < start : undefined}`. Quando o usuário muda o início para depois do fim já selecionado, o estado `end` não é limpo — a validação derivada `dateRangeInvalid = !!(start && end && end < start)` é o que dispara a mensagem. Esse é exatamente o cenário a validar.
- O calendário usa `pointer-events-auto`, então `browser--act` em modo `natural_language` ("clique no dia 25") deve funcionar; se falhar, fallback para `observe()` + clique estruturado por `backendNodeId` na célula da data.
- Se o mês corrente não for abril, ajustar a navegação do calendário (cliques nas setas de mês) antes de selecionar 22/25/26. Plano usa "abril" pois o usuário pediu 22/04, 25/04, 26/04 explicitamente — assumir ano corrente.
- Pré-requisito de auth: `/pdi` está sob `ProtectedRoute`. Se a sessão do preview não estiver autenticada, primeiro navegar para `/auth` e logar antes do passo 1. Validar com `browser--get_url` após o navigate inicial — se redirecionar para `/auth`, executar login antes de prosseguir.

### Critério de sucesso

- Screenshot 1 (estado válido): sem texto de erro, botão habilitado.
- Screenshot 2 (estado inválido): mensagem visível em vermelho (`text-destructive`), botão "Criar PDI" desabilitado.
- `observe()` confirma os três sinais de a11y (`role="alert"`, `aria-invalid="true"`, `disabled`).

### Caso falhe

- Se a mensagem não aparecer ao mudar o início para 26/04, investigar `PDIPlanForm.tsx` linha 30: a condição `end < start` pode estar sendo afetada por horários (Date com hora 00:00 vs hora atual). Verificar se `setStart` está zerando o tempo.
- Se o botão não desabilitar, conferir o `disabled` da linha 95: `disabled={saving || !title || !start || !end || dateRangeInvalid}`.

