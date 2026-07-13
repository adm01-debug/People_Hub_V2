/**
 * Agregadores puros do Dashboard. Extraídos de `useDashboard` para permitir
 * testes unitários sem mockar Supabase e para reduzir o hook a orquestração.
 *
 * Todas as funções são determinísticas: recebem dados crus tipados e devolvem
 * as estruturas consumidas pela UI (KPIs, séries, atividades, próximos).
 */

export const MONTH_LABELS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
] as const;

export const BAR_COLORS = [
  "hsl(270 60% 55%)",
  "hsl(142 70% 45%)",
  "hsl(38 92% 50%)",
  "hsl(210 90% 55%)",
  "hsl(280 70% 60%)",
  "hsl(0 84% 60%)",
] as const;

export type FeedbackTrendKey = "praise" | "constructive" | "suggestion" | "request";

export interface FeedbackTrendPoint {
  month: string;
  praise: number;
  constructive: number;
  suggestion: number;
  request: number;
}

export interface OneOnOneFreqPoint {
  week: string;
  count: number;
}

export interface ObjectiveProgressBar {
  name: string;
  progress: number;
  color: string;
}

export interface CompetencyAvg {
  subject: string;
  score: number;
  fullMark: number;
}

export interface RawObjective {
  id: string;
  title: string;
  progress: number | null;
}

export interface RawFeedbackTrendRow {
  type: string;
  created_at: string;
}

export interface RawOneOnOne {
  id: string;
  scheduled_at: string;
  status: string;
  manager_id: string;
  report_id: string;
  manager?: { full_name: string } | { full_name: string }[] | null;
  report?: { full_name: string } | { full_name: string }[] | null;
}

export interface RawRatingRow {
  rating: number | string;
  competency: { name: string } | { name: string }[] | null;
}

const isTrendKey = (k: string): k is FeedbackTrendKey =>
  k === "praise" || k === "constructive" || k === "suggestion" || k === "request";

/** Barras horizontais de progresso dos objetivos (top 6, título truncado). */
export function buildObjectiveBars(objectives: RawObjective[]): ObjectiveProgressBar[] {
  return objectives.slice(0, 6).map((o, i) => ({
    name: o.title.length > 24 ? `${o.title.slice(0, 22)}…` : o.title,
    progress: Math.round(Number(o.progress ?? 0)),
    color: BAR_COLORS[i % BAR_COLORS.length],
  }));
}

/** Média simples de progresso (0-100). Devolve 0 quando não há objetivos. */
export function avgObjectiveProgress(objectives: RawObjective[]): number {
  if (objectives.length === 0) return 0;
  const sum = objectives.reduce((s, o) => s + Number(o.progress ?? 0), 0);
  return sum / objectives.length;
}

/** Série de 6 meses com contagem de feedbacks por tipo. */
export function buildFeedbackTrend(
  rows: RawFeedbackTrendRow[],
  now: Date = new Date(),
): FeedbackTrendPoint[] {
  const buckets: Record<string, FeedbackTrendPoint> = {};
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    buckets[key] = {
      month: MONTH_LABELS[d.getMonth()],
      praise: 0,
      constructive: 0,
      suggestion: 0,
      request: 0,
    };
  }
  for (const f of rows) {
    const d = new Date(f.created_at);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const b = buckets[key];
    if (b && isTrendKey(f.type)) b[f.type] += 1;
  }
  return Object.values(buckets);
}

/** Frequência de 1:1 nas últimas 8 semanas (rótulos DD/MM). */
export function buildOneOnOneFreq(
  meetings: RawOneOnOne[],
  now: Date = new Date(),
): OneOnOneFreqPoint[] {
  const buckets: Record<string, OneOnOneFreqPoint> = {};
  for (let i = 7; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 7 * 24 * 3600 * 1000);
    const wk = `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1)
      .toString()
      .padStart(2, "0")}`;
    buckets[wk] = { week: wk, count: 0 };
  }
  for (const m of meetings) {
    const d = new Date(m.scheduled_at);
    const diffWeeks = Math.floor((now.getTime() - d.getTime()) / (7 * 24 * 3600 * 1000));
    if (diffWeeks >= 0 && diffWeeks <= 7) {
      const ref = new Date(now.getTime() - diffWeeks * 7 * 24 * 3600 * 1000);
      const wk = `${ref.getDate().toString().padStart(2, "0")}/${(ref.getMonth() + 1)
        .toString()
        .padStart(2, "0")}`;
      if (buckets[wk]) buckets[wk].count += 1;
    }
  }
  return Object.values(buckets);
}

function pickJoin<T>(v: T | T[] | null | undefined): T | undefined {
  if (!v) return undefined;
  return Array.isArray(v) ? (v[0] ?? undefined) : v;
}

/**
 * Radar de competências: média por competência normalizada para escala 0-100.
 * A escala original é 1-5 ⇒ multiplicamos a média por 20.
 */
export function buildCompetencyRadar(rows: RawRatingRow[]): CompetencyAvg[] {
  const map: Record<string, { sum: number; count: number }> = {};
  for (const r of rows) {
    const comp = pickJoin(r.competency);
    const name = comp?.name;
    if (!name) continue;
    if (!map[name]) map[name] = { sum: 0, count: 0 };
    map[name].sum += Number(r.rating);
    map[name].count += 1;
  }
  return Object.entries(map).map(([subject, v]) => ({
    subject,
    score: Math.round((v.sum / v.count) * 20),
    fullMark: 100,
  }));
}

/** eNPS clássico (promotores 9-10, detratores 0-6). Retorna null sem amostra. */
export function calculateEnps(values: number[]): number | null {
  const clean = values.filter((v) => v !== null && v !== undefined && !Number.isNaN(v));
  if (clean.length === 0) return null;
  const promoters = clean.filter((v) => v >= 9).length;
  const detractors = clean.filter((v) => v <= 6).length;
  return Math.round(((promoters - detractors) / clean.length) * 100);
}

export { pickJoin };
