import {
  RadarChart,
  Radar,
  ResponsiveContainer,
  Tooltip,
  PolarAngleAxis,
  PolarRadiusAxis,
} from "recharts";
import { PolarGrid } from "./recharts-fixes";

export interface CompetencyDatum {
  subject: string;
  score: number;
  fullMark: number;
}

const FALLBACK: CompetencyDatum[] = [
  { subject: "Liderança", score: 0, fullMark: 100 },
  { subject: "Comunicação", score: 0, fullMark: 100 },
  { subject: "Técnico", score: 0, fullMark: 100 },
  { subject: "Equipe", score: 0, fullMark: 100 },
  { subject: "Inovação", score: 0, fullMark: 100 },
  { subject: "Resultados", score: 0, fullMark: 100 },
];

interface Props {
  data?: CompetencyDatum[];
}

export function PerformanceRadarChart({ data }: Props = {}) {
  const chartData = data && data.length > 0 ? data : FALLBACK;
  return (
    <ResponsiveContainer width="100%" height={300}>
      <RadarChart data={chartData} cx="50%" cy="50%" outerRadius="80%">
        <PolarGrid stroke="hsl(var(--border))" />
        <PolarAngleAxis dataKey="subject" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
        <Radar
          name="Desempenho"
          dataKey="score"
          stroke="hsl(var(--primary))"
          fill="hsl(var(--primary))"
          fillOpacity={0.3}
          strokeWidth={2}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px",
          }}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}
