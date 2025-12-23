import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from "recharts";

const data = [
  { name: "Vendas", progress: 68, color: "hsl(270 60% 55%)" },
  { name: "Tecnologia", progress: 82, color: "hsl(142 70% 45%)" },
  { name: "Produto", progress: 55, color: "hsl(38 92% 50%)" },
  { name: "Operações", progress: 42, color: "hsl(0 84% 60%)" },
  { name: "Marketing", progress: 71, color: "hsl(210 90% 55%)" },
  { name: "RH", progress: 89, color: "hsl(280 70% 60%)" },
];

export function TeamProgressChart() {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 60, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={true} vertical={false} />
        <XAxis 
          type="number" 
          domain={[0, 100]}
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          axisLine={{ stroke: "hsl(var(--border))" }}
        />
        <YAxis 
          type="category" 
          dataKey="name" 
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          axisLine={{ stroke: "hsl(var(--border))" }}
          width={80}
        />
        <Tooltip 
          contentStyle={{ 
            backgroundColor: "hsl(var(--card))", 
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px"
          }}
          formatter={(value: number) => [`${value}%`, "Progresso"]}
        />
        <Bar dataKey="progress" radius={[0, 4, 4, 0]} barSize={24}>
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
