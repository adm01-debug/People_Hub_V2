

## QA manual — fluxo Agendar 1:1

Abrir o preview, agendar uma 1:1 e validar três pontos:

### Roteiro

1. `navigate_to_sandbox` em `/oneonone`.
2. Clicar **"Agendar 1:1"** (header).
3. No diálogo:
   - Selecionar primeiro liderado disponível no `NativeSelect`.
   - Abrir `DatePicker` de **Data** → confirmar que o calendário renderiza e é interativo dentro do diálogo.
   - Escolher dia **22** do mês corrente (ou próximo mês se 22 já passou e for inválido).
   - Manter hora `14:00` e duração `30 min`.
   - Submeter **Agendar**.
4. Confirmar diálogo fecha e card aparece na aba **Próximas**.
5. `screenshot` da aba Próximas mostrando o card.
6. Validar via banco que `scheduled_at` está no dia **22** local (não 21):
   ```sql
   select id, scheduled_at, scheduled_at at time zone 'America/Sao_Paulo' as local_ts
   from one_on_ones
   order by created_at desc limit 1;
   ```
   Componente local de `local_ts` deve ser `22`.

### Critérios de sucesso

- Calendário abre e responde a clique (regressão `pointer-events-auto`).
- Card visível em "Próximas" com data formatada como dia 22.
- `scheduled_at at time zone 'America/Sao_Paulo'` retorna dia 22 — sem shift.

### Plano B (se preview exigir login)

Parar e pedir ao usuário que faça login no preview, depois retomar o roteiro.

### Não escopo

- Não testar edição/conclusão da 1:1.
- Não criar liderado se a conta não tiver — nesse caso reporto bloqueio.
- Não rodar suíte de testes automatizados (esse fluxo é manual no preview, conforme pedido).

### Limpeza

Após validar, deletar a 1:1 de teste pelo próprio card (botão excluir do `OneOnOneCard`) para não poluir o ambiente.

