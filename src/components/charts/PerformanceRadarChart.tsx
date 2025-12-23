import { 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar, 
  ResponsiveContainer,
  Legend,
  Tooltip
} from "recharts";

const data = [
  { subject: "Liderança", score: 85, fullMark: 100 },
  { subject: "Comunicação", score: 92, fullMark: 100 },
  { subject: "Técnico", score: 78, fullMark: 100 },
  { subject: "Trabalho em Equipe", score: 88, fullMark: 100 },
  { subject: "Inovação", score: 72, fullMark: 100 },
  { subject: "Resultados", score: 95, fullMark: 100 },
];

export function PerformanceRadarChart() {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <RadarChart data={data} cx="50%" cy="50%" outerRadius="80%">
        <PolarGrid stroke="hsl(var(--border))" />
        <PolarAngleAxis 
          dataKey="subject" 
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
        />
        <PolarRadiusAxis 
          angle={30} 
          domain={[0, 100]} 
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
        />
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
            borderRadius: "8px"
          }}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}
