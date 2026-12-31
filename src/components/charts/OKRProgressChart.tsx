import { ComposedChart, Bar, Line, XAxis, YAxis, ResponsiveContainer } from "recharts";
import { CartesianGrid } from "./recharts-fixes";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";

export interface OKRBucket {
  /** Rótulo do período (ex.: "2026-Q1", "2026-T1", "Q1"). */
  quarter: string;
  concluidos: number;
  emAndamento: number;
  atrasados: number;
}

interface OKRProgressChartProps {
  data: OKRBucket[];
  /** Linha horizontal de meta de conclusão (em unidades, mesma escala das barras). */
  meta?: number;
}

/** Série → rótulo e cor do tema (`--chart-*` em `src/index.css`). */
const chartConfig = {
  concluidos: { label: "Concluídos", color: "hsl(var(--chart-3))" },
  emAndamento: { label: "Em Andamento", color: "hsl(var(--chart-1))" },
  atrasados: { label: "Atrasados", color: "hsl(var(--destructive))" },
  meta: { label: "Meta", color: "hsl(var(--chart-2))" },
} satisfies ChartConfig;

export function OKRProgressChart({ data, meta }: OKRProgressChartProps) {
  const series = meta !== undefined ? data.map((d) => ({ ...d, meta })) : data;

  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={series} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis
            dataKey="quarter"
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
            axisLine={{ stroke: "hsl(var(--border))" }}
          />
          <YAxis
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
            axisLine={{ stroke: "hsl(var(--border))" }}
          />
          <ChartTooltip content={<ChartTooltipContent />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Bar dataKey="concluidos" name="Concluídos" stackId="a" fill="var(--color-concluidos)" radius={[0, 0, 0, 0]} />
          <Bar dataKey="emAndamento" name="Em Andamento" stackId="a" fill="var(--color-emAndamento)" radius={[0, 0, 0, 0]} />
          <Bar dataKey="atrasados" name="Atrasados" stackId="a" fill="var(--color-atrasados)" radius={[4, 4, 0, 0]} />
          {meta !== undefined && (
            <Line
              type="monotone"
              dataKey="meta"
              name="Meta"
              stroke="var(--color-meta)"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}
