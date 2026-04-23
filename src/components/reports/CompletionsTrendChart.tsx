import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, Legend } from "recharts";
import { CartesianGrid } from "@/components/charts/recharts-fixes";

interface Props {
  data: { month: string; treino: number; pdi: number }[];
}

export function CompletionsTrendChart({ data }: Props) {
  const total = data.reduce((acc, d) => acc + d.treino + d.pdi, 0);
  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          Conclusões por mês
        </CardTitle>
        <CardDescription>Treinamentos vs ações PDI nos últimos 6 meses</CardDescription>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <div className="h-[280px] flex items-center justify-center text-sm text-muted-foreground">
            Sem conclusões no período.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart
              data={data}
              role="img"
              aria-label="Gráfico de área comparando conclusões de treinamento e PDI por mês"
            >
              <defs>
                <linearGradient id="grad-treino" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.6} />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="grad-pdi" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(142 70% 45%)" stopOpacity={0.6} />
                  <stop offset="100%" stopColor="hsl(142 70% 45%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                }}
              />
              <Legend />
              <Area type="monotone" dataKey="treino" name="Treinamentos" stroke="hsl(var(--primary))" fill="url(#grad-treino)" strokeWidth={2} />
              <Area type="monotone" dataKey="pdi" name="Ações PDI" stroke="hsl(142 70% 45%)" fill="url(#grad-pdi)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        )}
        <table className="sr-only">
          <caption>Conclusões por mês: treinamentos e ações PDI</caption>
          <thead>
            <tr><th>Mês</th><th>Treinamentos</th><th>Ações PDI</th></tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.month}><td>{d.month}</td><td>{d.treino}</td><td>{d.pdi}</td></tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
