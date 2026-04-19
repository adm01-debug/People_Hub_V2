
User wants browser E2E testing of Clima module from two perspectives. This is a testing task — needs default mode (browser tools).

Plan needs to cover:
1. Colaborador flow (logout admin first? or use second account)
2. Admin flow
3. Network inspection for privacy leaks

Current logged-in user is admin (adm01). Demo accounts (ana.demo, carlos.demo) have unusable passwords (created via seed with empty `encrypted_password`), so I can't log in as them via UI. Options:
- (a) Temporarily remove admin role from adm01 → test as colaborador → restore
- (b) Reset/set password for a demo account → log in
- (c) Just test admin flow + verify colaborador-side via code review + network inspection

Best path: option (a) — toggle admin role on/off on the same account. Cleanest, no auth changes needed.

# Plano — E2E Clima (colaborador + admin) com auditoria de Network

## Estratégia de identidade
A conta `adm01@promobrindes.com.br` já está autenticada no preview e é admin. Demo users foram seedados sem senha utilizável, então não dá pra logar como eles via UI.

**Solução:** alternar o role da própria conta:
1. `DELETE` admin → reload → testar como colaborador
2. `INSERT` admin de volta → reload → testar como admin
3. (opcional) cleanup final do role conforme sua escolha

## Roteiro de teste

### Fase 1 — Colaborador
1. Migration: remover role admin de adm01.
2. `navigate_to_sandbox /clima` + reload.
3. **Validar**: botão "Nova Pesquisa" **NÃO** aparece (gate `isAdmin`).
4. **Validar**: pesquisas `draft` invisíveis; "Pulse Q1 2026" (active) e "E2E Test Clima" (active/closed) visíveis.
5. **Validar KPIs**: eNPS, Satisfação, Taxa de Resposta, Respondentes preenchidos a partir de `get_climate_metrics`.
6. Abrir "Pulse Q1 2026" → responder (eNPS + 3 escalas + texto opcional em branco para validar fix).
7. **Validar**: toast de sucesso, KPIs atualizam via realtime, botão muda para "Respondida".
8. **🔍 Auditoria de Network (ponto crítico)**:
   - Listar requests `xhr/fetch` durante a sessão.
   - Confirmar que **nenhuma** chamada retorna a coluna `user_id` ≠ null para `survey_responses` de pesquisa anônima.
   - Confirmar que `get_climate_metrics` devolve só agregados (sem `text_value`/`numeric_value` individuais).
   - Confirmar que `survey_responses` não é consultado diretamente pelo cliente como colaborador (RLS bloqueia, mas validar via response).

### Fase 2 — Admin
1. Migration: re-adicionar role admin.
2. Reload `/clima`.
3. **Validar**: "Nova Pesquisa" aparece; rascunhos visíveis na aba Pesquisas.
4. Criar pesquisa "E2E Admin Test" (anônima) → realtime card aparece.
5. Adicionar 1 pergunta eNPS via QuestionEditor → realtime conta atualiza.
6. Ativar pesquisa → badge muda para "Ativa" sem reload.
7. Encerrar pesquisa → badge "Encerrada" + abre acesso a métricas finais.
8. Conferir métricas no card e no gráfico de Dimensões.
9. **🔍 Auditoria Network (admin)**:
   - Admin **pode** ver `survey_responses` (RLS permite). Confirmar que ainda assim, em pesquisa anônima, `user_id` vem `null` em todas as linhas.
   - Confirmar que nenhuma rota expõe `text_value` cruzado com identidade.

### Fase 3 — Console
- Capturar `read_console_logs` do browser tool — zero erros 401/403 inesperados, zero warnings novos.

## Cleanup
Ao final pergunto: manter admin (recomendado) ou limpar a pesquisa "E2E Admin Test"?

## Entregáveis
- Relatório passo a passo com 🟢/🔴 por validação.
- Tabela de network requests com confirmação de **zero vazamento de identidade** em respostas anônimas.
- Screenshots-chave (lista colaborador, dialog de resposta, lista admin pós-criação).
- Lista de qualquer warning/erro novo.

## Modo necessário
Default mode (2 migrations curtas de role + browser automation).
