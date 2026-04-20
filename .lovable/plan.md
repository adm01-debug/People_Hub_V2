

## Já corrigido — nada a fazer

O shift de fuso nos cards de pesquisa de clima **já foi corrigido em iteração anterior** desta mesma conversa.

### O que foi feito

- `src/lib/dates.ts`: helpers `parseLocalDate` e `formatLocalDateBR` ancoram strings `YYYY-MM-DD` em meia-noite local (`T00:00:00`), evitando parsing UTC.
- `src/components/clima/SurveyCard.tsx` (linha 58): `survey.end_date` agora renderiza via `formatLocalDateBR`.

### Validação já realizada no preview

- Pesquisa "Pesquisa Teste Calendário" com `end_date = 2026-05-25` exibiu **25/05/2026** (sem voltar para 24).
- QA cruzado em ações 1:1: dia **22** escolhido no calendário gravou e exibiu **22/04/2026** após reload.

### Se o problema reapareceu

Preciso de mais contexto antes de mexer em código:

1. Em qual card específico a data está errada? (screenshot do preview ajuda)
2. Qual é o `end_date` no banco vs. o exibido na tela?
3. Qual fuso do navegador? (`Intl.DateTimeFormat().resolvedOptions().timeZone` no console)

Sem essas respostas, abrir nova correção é especulativo — o caminho do código (`SurveyCard` → `formatLocalDateBR` → `parseLocalDate`) está correto e testado.

### Próximo passo recomendado

Responda com a evidência acima, ou aprove um dos itens já sugeridos:

- Testes unitários de `src/lib/dates.ts` (cobre date-only, timestamptz, null, inválido).
- Lint guard contra `new Date(x.start_date|end_date|due_date)` fora do helper.

