

## QA: aba Comentários do Clima como admin — confirmar anonimato

Validar via preview + query SQL que a aba **Comentários** lista respostas de texto livre **sem expor `user_id`, nome ou email** do respondente, mesmo para pesquisas configuradas como `is_anonymous = false`.

### Passos de execução

1. `browser--navigate_to_sandbox` → `/clima`. Se cair em `/auth`, parar e pedir login admin ao usuário.
2. `browser--screenshot` para confirmar que o header mostra o botão "Nova Pesquisa" (prova de admin — só aparece via `isAdmin`).
3. Clicar na aba **Comentários** (visível só para admin no `Tabs` em `Clima.tsx`).
4. `browser--screenshot` da aba carregada com o select de pesquisa.
5. Selecionar a pesquisa mais recente que tenha respostas de texto. Se o select estiver vazio, parar e reportar "sem dados para QA".
6. `browser--screenshot` da lista de comentários renderizada.
7. `browser--extract` com schema pedindo: para cada card de comentário visível, capturar `question_text`, `comment`, `date`, e qualquer string que pareça nome/email/avatar/iniciais. Esperado: campos de identidade **vazios/ausentes**.

### Validação cruzada via SQL

Confirmar que o hook `useClimateComments` (e a query subjacente) **não retorna `user_id`** ao cliente, e que mesmo respostas com `user_id` preenchido (pesquisas não-anônimas) são exibidas sem vínculo:

```sql
-- 1) Pesquisa selecionada tem respostas de texto?
select s.id, s.name, s.is_anonymous,
       count(r.id) filter (where r.text_value is not null and length(trim(r.text_value)) > 0) as text_responses,
       count(r.id) filter (where r.user_id is not null) as identified_responses
from public.climate_surveys s
left join public.survey_responses r on r.survey_id = s.id
where s.status in ('active','closed')
group by s.id, s.name, s.is_anonymous
order by text_responses desc nulls last
limit 5;

-- 2) Amostra de respostas de texto da pesquisa-alvo (substituir <SURVEY_ID>)
select r.id, r.user_id, left(r.text_value, 60) as preview, r.created_at
from public.survey_responses r
where r.survey_id = '<SURVEY_ID>'
  and r.text_value is not null
  and length(trim(r.text_value)) > 0
order by r.created_at desc
limit 5;
```

### Critério de sucesso

- UI dos cards de comentário mostra apenas: `question_text`, `comment`, `SentimentBadge`, `created_at`. **Nenhum** nome, email, avatar ou inicial de respondente.
- `browser--extract` retorna campos de identidade ausentes/null em todos os cards.
- Mesmo quando a query SQL mostra `user_id` populado em `survey_responses` (pesquisa não-anônima), a UI continua sem exibir identidade.
- Banner "Comentários exibidos sem identificação para preservar o anonimato" presente no topo da aba (já implementado em `CommentsTab.tsx`).

### Caso falhe

- **UI mostra nome/email**: regressão em `useClimateComments` — verificar `select(...)` para garantir que não faz join com `profiles` nem expõe `user_id`. Inspecionar `src/hooks/useClimate.ts`.
- **Avatar/iniciais aparecem**: verificar render dos cards em `src/components/clima/CommentsTab.tsx` (linhas do `comments.map`).
- **Aba Comentários visível para não-admin**: regressão no gate `{isAdmin && <TabsTrigger.../>}` em `Clima.tsx`.

### Cleanup

- Nenhum (operação read-only, sem inserts).

