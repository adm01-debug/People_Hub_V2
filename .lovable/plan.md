
User wants: (1) promote them to admin, (2) E2E test admin Clima flow.

Step 1 needs: their user_id. Can query profiles. They're logged in. Need to insert into user_roles.
Step 2 needs: browser automation to create survey, add questions, activate, observe realtime.

Both require default mode (DB write + browser). Plan only.

Channel name `climate-rt-${userId}` was confirmed compliant earlier. Realtime on climate_surveys/survey_questions/survey_responses must be in supabase_realtime publication — need to verify. Let me note as a check.

# Plano — Promoção a admin + E2E Clima

## 1. Identificar usuário logado
Consultar `profiles` para pegar o `id` do usuário ativo (via sessão atual no preview). Se houver mais de um candidato, perguntar antes de promover.

## 2. Promoção a admin (migração)
```sql
INSERT INTO public.user_roles (user_id, role)
VALUES ('<uid>', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;
```
Rollback fácil: `DELETE FROM user_roles WHERE user_id='<uid>' AND role='admin'` ao final, se você quiser voltar ao papel anterior.

## 3. Verificar realtime publication
Confirmar que `climate_surveys`, `survey_questions` e `survey_responses` estão em `supabase_realtime`. Se faltar, incluir no migration:
```sql
ALTER PUBLICATION supabase_realtime ADD TABLE public.climate_surveys, public.survey_questions, public.survey_responses;
```

## 4. E2E no browser (após `refreshProfile` / reload)
Sequência em `/clima`:
1. Reload → confirmar botão "Nova Pesquisa" visível (gate `isAdmin`).
2. Criar pesquisa "E2E Test Clima" (anônima, datas default).
3. **Validar realtime #1**: card aparece na lista sem reload.
4. Abrir editor de perguntas → adicionar 3 perguntas (1 eNPS, 1 escala, 1 texto).
5. **Validar realtime #2**: contagem/edição reflete imediatamente.
6. Ativar pesquisa (status → active).
7. **Validar realtime #3**: badge muda de "Rascunho" para "Ativa" sem reload.
8. Responder a própria pesquisa (anônima).
9. **Validar realtime #4**: KPIs (eNPS, Satisfação, Respondentes) atualizam no topo.
10. Encerrar pesquisa → confirmar transição para "Encerrada".

Capturar console do preview para garantir 0 warnings novos e 0 erros 401/403.

## 5. Cleanup (opcional, ao final)
Pergunto se você quer:
- manter o role admin (recomendado para continuar testes), ou
- remover o admin e apagar a pesquisa de teste.

## Entregáveis
- Migração com `INSERT user_roles` + (se necessário) `ALTER PUBLICATION`.
- Relatório E2E passo a passo com confirmação de cada validação realtime.
- Lista de qualquer warning/erro novo capturado.
