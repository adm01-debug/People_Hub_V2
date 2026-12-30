import { 
  ComposedChart, 
  Bar, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from "recharts";
import { CartesianGrid } from "./recharts-fixes";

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

export function OKRProgressChart({ data, meta }: OKRProgressChartProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <ComposedChart
        data={meta !== undefined ? data.map((d) => ({ ...d, meta })) : data}
        margin={{ top: 20, right: 30, left: 0, bottom: 0 }}
      >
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
        <Tooltip 
          contentStyle={{ 
            backgroundColor: "hsl(var(--card))", 
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px"
          }}
        />
        <Legend />
        <Bar 
          dataKey="concluidos" 
          name="Concluídos" 
          stackId="a" 
          fill="hsl(142 70% 45%)" 
          radius={[0, 0, 0, 0]}
        />
        <Bar 
          dataKey="emAndamento" 
          name="Em Andamento" 
          stackId="a" 
          fill="hsl(210 90% 55%)" 
          radius={[0, 0, 0, 0]}
        />
        <Bar 
          dataKey="atrasados" 
          name="Atrasados" 
          stackId="a" 
          fill="hsl(0 84% 60%)" 
          radius={[4, 4, 0, 0]}
        />
        {meta !== undefined && (
          <Line
            type="monotone"
            dataKey="meta"
            name="Meta"
            stroke="hsl(270 60% 55%)"
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={false}
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}
