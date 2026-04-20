

## Validar fluxo de Nova Pesquisa de Clima com DatePicker

Tarefa de verificação no preview (browser automation), sem mudanças de código.

### Passos
1. `navigate_to_sandbox` em `/clima`.
2. Clicar em **Nova Pesquisa** (visível apenas para admin).
3. Abrir o popover do campo **Início**, navegar e selecionar uma data.
4. Abrir o popover do campo **Término**, selecionar uma data posterior (validar que datas anteriores ao início ficam desabilitadas).
5. Preencher **Nome** ("Pesquisa Teste Calendário") e manter "Respostas anônimas" ligado.
6. Submeter **Criar rascunho** e confirmar:
   - Toast/criação bem-sucedida.
   - Dialog fecha.
   - Card aparece na aba **Pesquisas** como rascunho com as datas escolhidas.
7. Screenshot final da listagem.

### Pré-requisitos
- Usuário logado no preview com papel admin (botão "Nova Pesquisa" depende disso). Se não houver sessão admin ativa, parar e avisar.

### Critérios de sucesso
- Popovers do shadcn `DatePicker` abrem dentro do `Dialog`.
- Seleção de data funciona (calendar `pointer-events-auto`).
- Restrição `disabledDates` no campo Término respeita a data de início.
- Pesquisa persistida com `start_date`/`end_date` corretos (sem shift de fuso visível no card).

### Sem alterações de código
Nenhum arquivo será modificado nesta etapa. Caso o teste revele bug (ex.: shift de fuso ao serializar `format(date, "yyyy-MM-dd")` no `SurveyForm`), abro plano dedicado em seguida.

