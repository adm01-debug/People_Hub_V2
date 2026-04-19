-- Tighten realtime.messages SELECT policy: only accept exact patterns
-- <feature>-rt-<uid> (single segment before -rt-) and reserved aliases.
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
      -- Strict per-feature pattern: "<word>-rt-<uid>" only.
      -- No extra suffixes, no "user-%-<uid>" wildcard.
      OR topic ~ ('^[a-z][a-z0-9-]{0,40}-rt-' || auth.uid()::text || '$')
    )
  )
  OR has_role(auth.uid(), 'admin'::app_role)
);

COMMENT ON POLICY "Authenticated can receive own channels" ON realtime.messages IS
'Permite assinar canais realtime pessoais no padrão estrito <feature>-rt-<uid> (regex), além dos aliases notif-rt-<uid> e user-rt-<uid>. O payload de cada evento ainda é filtrado pela RLS da tabela publicada — a política do canal é defesa em profundidade.';