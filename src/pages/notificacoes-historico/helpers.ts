const TRAINING_ID_RE = /[?&]id=([0-9a-f-]{36})/i;

export function extractTrainingId(link: string | null): string | null {
  if (!link) return null;
  const m = link.match(TRAINING_ID_RE);
  return m?.[1] ?? null;
}
