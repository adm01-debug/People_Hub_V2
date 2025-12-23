import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from "recharts";

const data = [
  { month: "Jul", elogios: 45, construtivos: 12, sugestoes: 8 },
  { month: "Ago", elogios: 52, construtivos: 18, sugestoes: 15 },
  { month: "Set", elogios: 48, construtivos: 22, sugestoes: 10 },
  { month: "Out", elogios: 61, construtivos: 15, sugestoes: 18 },
  { month: "Nov", elogios: 58, construtivos: 20, sugestoes: 14 },
  { month: "Dez", elogios: 72, construtivos: 28, sugestoes: 22 },
];

export function FeedbackTrendChart() {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="colorElogios" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="hsl(142 70% 45%)" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="hsl(142 70% 45%)" stopOpacity={0}/>
          </linearGradient>
          <linearGradient id="colorConstrutivos" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="hsl(38 92% 50%)" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="hsl(38 92% 50%)" stopOpacity={0}/>
          </linearGradient>
          <linearGradient id="colorSugestoes" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="hsl(210 90% 55%)" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="hsl(210 90% 55%)" stopOpacity={0}/>
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis 
          dataKey="month" 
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
        <Area 
          type="monotone" 
          dataKey="elogios" 
          name="Elogios"
          stroke="hsl(142 70% 45%)" 
          fillOpacity={1} 
          fill="url(#colorElogios)" 
          strokeWidth={2}
        />
        <Area 
          type="monotone" 
          dataKey="construtivos" 
          name="Construtivos"
          stroke="hsl(38 92% 50%)" 
          fillOpacity={1} 
          fill="url(#colorConstrutivos)" 
          strokeWidth={2}
        />
        <Area 
          type="monotone" 
          dataKey="sugestoes" 
          name="Sugestões"
          stroke="hsl(210 90% 55%)" 
          fillOpacity={1} 
          fill="url(#colorSugestoes)" 
          strokeWidth={2}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
