-- Drop and recreate the SELECT policy on realtime.messages to accept
-- per-feature personal channels (pattern: <feature>-rt-<uid> or user-<feature>-<uid>).
-- Row-level filtering of payloads is still enforced by each table's RLS.
DROP POLICY IF EXISTS "Authenticated can receive own channels" ON realtime.messages;

CREATE POLICY "Authenticated can receive own channels"
ON realtime.messages
FOR SELECT
TO authenticated
USING (
  (
    extension IN ('postgres_changes', 'broadcast')
    AND (
      topic = ('notif-rt-' || auth.uid()::text)
      OR topic = ('user-rt-' || auth.uid()::text)
      -- Per-feature personal channels: e.g. pdi-list-rt-<uid>, dashboard-rt-<uid>,
      -- climate-rt-<uid>, trainings-rt-<uid>, evaluations-list-rt-<uid>,
      -- oneonone-list-rt-<uid>, objectives-list-rt-<uid>-<scope>-<period>, user-feedbacks-<uid>
      OR topic LIKE ('%-rt-' || auth.uid()::text)
      OR topic LIKE ('%-rt-' || auth.uid()::text || '-%')
      OR topic LIKE ('user-%-' || auth.uid()::text)
    )
  )
  OR has_role(auth.uid(), 'admin'::app_role)
);

COMMENT ON POLICY "Authenticated can receive own channels" ON realtime.messages IS
'Permite que usuários autenticados assinem canais realtime no padrão <feature>-rt-<uid>, user-<feature>-<uid>, notif-rt-<uid> e user-rt-<uid>. O conteúdo dos eventos continua filtrado pela RLS de cada tabela do schema public.';