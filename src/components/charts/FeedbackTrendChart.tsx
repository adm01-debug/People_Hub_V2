import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer } from "recharts";
import { CartesianGrid } from "./recharts-fixes";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";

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

/** Série → rótulo e cor do tema (`--chart-*` em `src/index.css`). */
const chartConfig = {
  praise: { label: "Elogios", color: "hsl(var(--chart-3))" },
  constructive: { label: "Construtivos", color: "hsl(var(--chart-4))" },
  suggestion: { label: "Sugestões", color: "hsl(var(--chart-5))" },
} satisfies ChartConfig;

export function FeedbackTrendChart({ data }: Props = {}) {
  const chartData = data && data.length > 0 ? data : FALLBACK;
  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%" debounce={100}>
        <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="colorPraise" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-praise)" stopOpacity={0.3} />
              <stop offset="95%" stopColor="var(--color-praise)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorConstructive" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-constructive)" stopOpacity={0.3} />
              <stop offset="95%" stopColor="var(--color-constructive)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorSuggestion" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-suggestion)" stopOpacity={0.3} />
              <stop offset="95%" stopColor="var(--color-suggestion)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
          <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} allowDecimals={false} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Area type="monotone" dataKey="praise" name="Elogios" stroke="var(--color-praise)" fill="url(#colorPraise)" strokeWidth={2} />
          <Area type="monotone" dataKey="constructive" name="Construtivos" stroke="var(--color-constructive)" fill="url(#colorConstructive)" strokeWidth={2} />
          <Area type="monotone" dataKey="suggestion" name="Sugestões" stroke="var(--color-suggestion)" fill="url(#colorSuggestion)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}
