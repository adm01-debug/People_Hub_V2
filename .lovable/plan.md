
Três fixes de hardening sequenciais, com `security--run_security_scan` entre cada um para validar.

## Fix 1 — Apertar `is_profile_related` (remover exposição cruzada por feedback público)

**Problema**: a função SECURITY DEFINER atual considera "relacionado" qualquer par com feedback, 1:1, avaliação ou KR update. Isso expande a SELECT de `profiles` para colegas que só interagiram via feedback público — cruzando com a coluna `email`, expõe e-mails além do necessário.

**Migration**:
```sql
CREATE OR REPLACE FUNCTION public.is_profile_related(_target uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    _target = auth.uid()
    OR _target = (SELECT manager_id FROM public.profiles WHERE id = auth.uid())
    OR public.is_manager_of(auth.uid(), _target)
    OR EXISTS (
      SELECT 1 FROM public.one_on_ones m
      WHERE (m.manager_id = auth.uid() AND m.report_id = _target)
         OR (m.report_id  = auth.uid() AND m.manager_id = _target)
    )
    OR EXISTS (
      SELECT 1 FROM public.evaluations e
      WHERE (e.evaluator_id = auth.uid() AND e.evaluee_id   = _target)
         OR (e.evaluee_id   = auth.uid() AND e.evaluator_id = _target)
    )
$$;
```
Removidos: ramos de `feedbacks` e `key_result_updates`. Mantidos: self, manager direto, 1:1 e avaliação (vínculos formais).

→ `security--run_security_scan` para confirmar reclassificação do finding de email.

## Fix 2 — Bloquear INSERT direto em `notifications`

**Problema**: a tabela tem RLS para SELECT/UPDATE mas **nenhuma policy de INSERT**. Como RLS é deny-by-default, INSERT direto via PostgREST já é bloqueado para usuários autenticados — mas falta a policy explícita que documente "use `notify_user` RPC". O scanner pode estar sinalizando a ausência.

**Migration** (policy explícita negando INSERT direto, forçando uso da RPC SECURITY DEFINER):
```sql
-- Documenta intent: nenhuma INSERT direta permitida (RPC notify_user é o único caminho)
CREATE POLICY "No direct insert; use notify_user RPC"
ON public.notifications FOR INSERT TO authenticated
WITH CHECK (false);
```
A função `notify_user` é SECURITY DEFINER e bypassa RLS — continua funcionando normalmente. Edge functions com service_role também bypassam.

→ `security--run_security_scan`.

## Fix 3 — Tabela `survey_participants` (audiência real para taxa de resposta)

**Problema atual**: `get_climate_metrics` calcula `response_rate` dividindo respondentes pelo total de `profiles` — toda a empresa. Isso vaza headcount via métrica pública e infla denominador. Solução: tabela explícita de público-alvo por pesquisa.

**Migration**:
```sql
CREATE TABLE public.survey_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id uuid NOT NULL REFERENCES public.climate_surveys(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (survey_id, user_id)
);
CREATE INDEX idx_survey_participants_survey ON public.survey_participants(survey_id);

ALTER TABLE public.survey_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage participants"
  ON public.survey_participants FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "User sees own participation"
  ON public.survey_participants FOR SELECT TO authenticated
  USING (user_id = auth.uid());
```

Atualizar `get_climate_metrics`: trocar `SELECT COUNT(*) FROM profiles` por:
```sql
SELECT COUNT(*) INTO _audience FROM public.survey_participants WHERE survey_id = _survey_id;
-- fallback p/ pesquisas legadas sem participantes definidos:
IF _audience = 0 THEN
  SELECT COUNT(*) INTO _audience FROM public.profiles;
END IF;
```
Fallback preserva pesquisas existentes funcionando até admin definir audiência.

→ `security--run_security_scan` final.

## Critérios
- Após Fix 1: finding de email reclassificado/reduzido
- Após Fix 2: notifications sem novos findings de INSERT
- Após Fix 3: schema com tabela isolada, função usa fallback, sem novos findings

## Modo
Default mode (3 migrations + 3 scans).
