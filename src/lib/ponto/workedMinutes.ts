/**
 * Cálculo de minutos trabalhados no dia atual a partir das marcações de ponto.
 *
 * Regras:
 * - Pareia eventos em ordem cronológica: `check_in`/`break_end` abrem intervalo,
 *   `break_start`/`check_out` fecham intervalo.
 * - Se um intervalo ficou aberto (ex.: usuário está trabalhando agora), soma
 *   até `now`.
 * - Considera apenas eventos cujo `entry_at` cai no MESMO dia local de `now`.
 * - Ignora eventos duplicados/redundantes (ex.: dois `check_in` seguidos
 *   contam apenas o primeiro par).
 */
export interface WorkedMinutesEntry {
  type: string;
  entry_at: string;
}

export function todaysWorkedMinutes(entries: WorkedMinutesEntry[], now: Date): number {
  const dayKey = now.toDateString();
  const today = entries
    .filter((e) => new Date(e.entry_at).toDateString() === dayKey)
    .sort((a, b) => new Date(a.entry_at).getTime() - new Date(b.entry_at).getTime());
  let worked = 0;
  let workingSince: number | null = null;
  for (const e of today) {
    const t = new Date(e.entry_at).getTime();
    if ((e.type === "check_in" || e.type === "break_end") && workingSince === null) {
      workingSince = t;
    } else if ((e.type === "break_start" || e.type === "check_out") && workingSince !== null) {
      worked += Math.max(0, t - workingSince);
      workingSince = null;
    }
  }
  if (workingSince !== null) worked += Math.max(0, now.getTime() - workingSince);
  return Math.floor(worked / 60000);
}
