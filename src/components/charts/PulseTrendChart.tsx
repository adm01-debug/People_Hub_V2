import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { CartesianGrid } from "./recharts-fixes";

interface Props {
  data: { label: string; score: number | null }[];
}

/** Tendência dos pulsos — escala normalizada 1–5 (mesma de get_engagement_scores). */
export function PulseTrendChart({ data }: Props) {
  if (data.length === 0) {
    return (
      <div className="h-[300px] flex items-center justify-center text-sm text-muted-foreground">
        Nenhuma rodada de pulso com respostas ainda. A primeira série aparece aqui após a coleta.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis
          dataKey="label"
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          axisLine={{ stroke: "hsl(var(--border))" }}
        />
        <YAxis
          domain={[1, 5]}
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          axisLine={{ stroke: "hsl(var(--border))" }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px",
          }}
          formatter={(value: number) => [`${value.toFixed(2)} / 5`, "Média"]}
        />
        <ReferenceLine
          y={3.6}
          stroke="hsl(var(--success))"
          strokeDasharray="3 3"
          label={{ value: "Forte", fill: "hsl(var(--success))", fontSize: 12 }}
        />
        <Line
          type="monotone"
          dataKey="score"
          connectNulls
          stroke="hsl(var(--primary))"
          strokeWidth={3}
          dot={{ fill: "hsl(var(--primary))", strokeWidth: 2, r: 4 }}
          activeDot={{ r: 6, fill: "hsl(var(--primary))" }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
