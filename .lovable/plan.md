

## QA manual: criar pesquisa de Clima com `end_date` amanhã e validar exibição sem shift de fuso

Validar fim-a-fim que o pipeline `toLocalDateString` (no `SurveyForm`) → coluna `date` no Postgres → `formatLocalDateBR` (no `SurveyCard`) preserva a data informada pelo usuário, sem o shift clássico de UTC-3 (America/Sao_Paulo).

### Passos de execução

1. `browser--navigate_to_sandbox` → `/clima`.
2. `browser--screenshot` para confirmar que a página carregou autenticada (se cair em `/auth`, parar e pedir login ao usuário — não preencher credenciais).
3. Clicar em **"Nova Pesquisa"** (visível só para admin; se não aparecer, reportar e parar).
4. Preencher:
   - **Nome**: `QA fuso amanhã <timestamp curto>` (sufixo único para facilitar identificação e cleanup).
   - **Início**: manter o default (hoje).
   - **Término**: abrir o DatePicker e selecionar **amanhã**.
5. Submeter ("Criar rascunho").
6. Localizar o card recém-criado na aba **Pesquisas** e capturar `browser--screenshot`.
7. Validar visualmente o texto **"Encerra em DD/MM/AAAA"** no `SurveyCard` — deve bater exatamente com a data de amanhã no fuso local (não o dia de hoje).
8. Confirmação cruzada via `supabase--read_query`:
   ```sql
   select id, name, start_date, end_date, created_at
   from public.climate_surveys
   where name ilike 'QA fuso amanhã%'
   order by created_at desc
   limit 1;
   ```
   - `end_date` deve ser exatamente `YYYY-MM-DD` de amanhã (string pura, sem `T`/timezone).

### Critério de sucesso

- Card exibe `Encerra em <amanhã DD/MM/AAAA>` (não hoje, não depois de amanhã).
- `end_date` no banco = `current_date + 1` (formato `YYYY-MM-DD`).
- Nenhum erro no console relacionado a parsing de data.

### Caso falhe

- **Card mostra "hoje"**: regressão em `toLocalDateString` (`SurveyForm.tsx:43`) ou `formatLocalDateBR` interpretando como UTC. Inspecionar `src/lib/dates.ts`.
- **Card mostra "depois de amanhã"**: improvável; indicaria duplo shift. Inspecionar `parseLocalDate` (`src/lib/dates.ts:33`).
- **`end_date` no banco difere de amanhã**: serialização errada no submit — inspecionar `SurveyForm.tsx:46`.

### Cleanup

- Pedir ao usuário para encerrar/excluir a pesquisa de teste pela própria UI (não há tool de delete em modo padrão de RLS, e a pesquisa fica em estado `draft`, sem impacto em métricas).

