
QA Clima continuação — 3 ações específicas pós smoke test.

## Plano

### 1. Confirmar badge "Encerrada" na pesquisa E2E
- `navigate_to_sandbox /clima` como admin
- Tab Pesquisas → filtro "Encerradas" → confirmar card "E2E Admin Test" com badge cinza "Encerrada"
- Screenshot de evidência

### 2. Auditar Network — anonimato das respostas
- Abrir popover de resposta da pesquisa (ou usar respostas já submetidas no smoke anterior)
- `list_network_requests` filtrando por `survey_responses` POST
- `get_network_request_details` no INSERT → confirmar payload com `user_id: null` (pesquisa criada com `is_anonymous=true`)
- Cross-check via `supabase--read_query`:
  ```sql
  SELECT user_id, numeric_value, text_value 
  FROM survey_responses 
  WHERE survey_id = (SELECT id FROM climate_surveys WHERE name = 'E2E Admin Test')
  ```
  Esperado: todas as linhas com `user_id IS NULL`

### 3. Cleanup — apagar pesquisa de teste preservando role admin
Migration SQL com CASCADE manual (não há FK declarada, mas há dependências lógicas):
```sql
DELETE FROM survey_responses WHERE survey_id IN (SELECT id FROM climate_surveys WHERE name = 'E2E Admin Test');
DELETE FROM survey_questions WHERE survey_id IN (SELECT id FROM climate_surveys WHERE name = 'E2E Admin Test');
DELETE FROM climate_surveys WHERE name = 'E2E Admin Test';
```
**NÃO TOCAR** em `user_roles` — role admin do usuário logado preservada.

### 4. Validação final
- Reload /clima → pesquisa some da lista
- `read_query` confirmando `SELECT role FROM user_roles WHERE user_id = auth.uid()` ainda retorna `admin`

## Critérios
- Badge "Encerrada" visível ✓
- Payload INSERT com `user_id: null` confirmado ✓
- DB sem linhas órfãs da pesquisa E2E ✓
- Role admin intacto ✓

## Modo
Default mode (browser + 1 read_query de auditoria + 1 migration de cleanup).
