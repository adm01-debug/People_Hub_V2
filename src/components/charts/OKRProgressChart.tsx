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

const data = [
  { quarter: "Q1", concluidos: 8, emAndamento: 12, atrasados: 2, meta: 85 },
  { quarter: "Q2", concluidos: 15, emAndamento: 8, atrasados: 3, meta: 85 },
  { quarter: "Q3", concluidos: 12, emAndamento: 10, atrasados: 4, meta: 85 },
  { quarter: "Q4", concluidos: 8, emAndamento: 14, atrasados: 4, meta: 85 },
];

export function OKRProgressChart() {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <ComposedChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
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
        <Line 
          type="monotone" 
          dataKey="meta" 
          name="Meta (%)" 
          stroke="hsl(270 60% 55%)" 
          strokeWidth={2}
          strokeDasharray="5 5"
          dot={false}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
