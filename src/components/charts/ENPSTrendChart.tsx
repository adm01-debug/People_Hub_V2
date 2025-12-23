import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  ReferenceLine
} from "recharts";

const data = [
  { month: "Jan", enps: 45 },
  { month: "Fev", enps: 48 },
  { month: "Mar", enps: 52 },
  { month: "Abr", enps: 55 },
  { month: "Mai", enps: 58 },
  { month: "Jun", enps: 54 },
  { month: "Jul", enps: 60 },
  { month: "Ago", enps: 65 },
  { month: "Set", enps: 68 },
  { month: "Out", enps: 70 },
  { month: "Nov", enps: 72 },
  { month: "Dez", enps: 75 },
];

export function ENPSTrendChart() {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="enpsGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="hsl(270 60% 55%)" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="hsl(270 60% 55%)" stopOpacity={0}/>
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis 
          dataKey="month" 
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          axisLine={{ stroke: "hsl(var(--border))" }}
        />
        <YAxis 
          domain={[0, 100]}
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          axisLine={{ stroke: "hsl(var(--border))" }}
        />
        <Tooltip 
          contentStyle={{ 
            backgroundColor: "hsl(var(--card))", 
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px"
          }}
          formatter={(value: number) => [`${value}`, "eNPS"]}
        />
        <ReferenceLine y={70} stroke="hsl(142 70% 45%)" strokeDasharray="3 3" label={{ value: "Meta", fill: "hsl(142 70% 45%)", fontSize: 12 }} />
        <Line 
          type="monotone" 
          dataKey="enps" 
          stroke="hsl(270 60% 55%)" 
          strokeWidth={3}
          dot={{ fill: "hsl(270 60% 55%)", strokeWidth: 2, r: 4 }}
          activeDot={{ r: 6, fill: "hsl(270 60% 55%)" }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
