import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart as PieIcon } from "lucide-react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";

const COLORS: Record<string, string> = {
  completed: "hsl(142 70% 45%)",
  pending: "hsl(210 90% 55%)",
  overdue: "hsl(var(--destructive))",
  noDue: "hsl(var(--muted-foreground))",
};

interface Props {
  data: { name: string; value: number; key: string }[];
}

export function PdiActionStatusPieChart({ data }: Props) {
  const total = data.reduce((a, d) => a + d.value, 0);
  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PieIcon className="h-5 w-5 text-primary" />
          Status das ações PDI
        </CardTitle>
        <CardDescription>Distribuição global das ações no escopo filtrado</CardDescription>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <div className="h-[280px] flex items-center justify-center text-sm text-muted-foreground">
            Sem ações PDI no escopo.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <PieChart role="img" aria-label="Gráfico de pizza com status das ações PDI">
              <Pie data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={2}>
                {data.map((entry) => (
                  <Cell key={entry.key} fill={COLORS[entry.key]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                }}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        )}
        <table className="sr-only">
          <caption>Status das ações PDI</caption>
          <thead><tr><th>Status</th><th>Quantidade</th></tr></thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.key}><td>{d.name}</td><td>{d.value}</td></tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
