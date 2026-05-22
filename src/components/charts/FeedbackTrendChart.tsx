import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { CartesianGrid } from "./recharts-fixes";

export interface FeedbackTrendDatum {
  month: string;
  praise: number;
  constructive: number;
  suggestion: number;
  request?: number;
}

const FALLBACK: FeedbackTrendDatum[] = [
  { month: "Jul", praise: 0, constructive: 0, suggestion: 0 },
  { month: "Ago", praise: 0, constructive: 0, suggestion: 0 },
  { month: "Set", praise: 0, constructive: 0, suggestion: 0 },
  { month: "Out", praise: 0, constructive: 0, suggestion: 0 },
  { month: "Nov", praise: 0, constructive: 0, suggestion: 0 },
  { month: "Dez", praise: 0, constructive: 0, suggestion: 0 },
];

interface Props {
  data?: FeedbackTrendDatum[];
}

export function FeedbackTrendChart({ data }: Props = {}) {
  const chartData = data && data.length > 0 ? data : FALLBACK;
  return (
    <ResponsiveContainer width="100%" height={300} debounce={100}>
      <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="colorPraise" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="hsl(142 70% 45%)" stopOpacity={0.3} />
            <stop offset="95%" stopColor="hsl(142 70% 45%)" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="colorConstructive" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="hsl(38 92% 50%)" stopOpacity={0.3} />
            <stop offset="95%" stopColor="hsl(38 92% 50%)" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="colorSuggestion" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="hsl(210 90% 55%)" stopOpacity={0.3} />
            <stop offset="95%" stopColor="hsl(210 90% 55%)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
        <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} allowDecimals={false} />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px",
          }}
        />
        <Legend />
        <Area type="monotone" dataKey="praise" name="Elogios" stroke="hsl(142 70% 45%)" fill="url(#colorPraise)" strokeWidth={2} />
        <Area type="monotone" dataKey="constructive" name="Construtivos" stroke="hsl(38 92% 50%)" fill="url(#colorConstructive)" strokeWidth={2} />
        <Area type="monotone" dataKey="suggestion" name="Sugestões" stroke="hsl(210 90% 55%)" fill="url(#colorSuggestion)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
