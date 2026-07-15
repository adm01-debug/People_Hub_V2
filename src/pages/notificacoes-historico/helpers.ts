const TRAINING_ID_RE = /[?&]id=([0-9a-f-]{36})/i;

export function extractTrainingId(link: string | null): string | null {
  if (!link) return null;
  const m = link.match(TRAINING_ID_RE);
  return m?.[1] ?? null;
}

export function csvEscape(value: string): string {
  if (/[",\n;]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}
