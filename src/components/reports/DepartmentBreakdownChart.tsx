import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3 } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from "recharts";
import { CartesianGrid } from "@/components/charts/recharts-fixes";

interface Props {
  data: { department: string; concluido: number; pendente: number }[];
}

export function DepartmentBreakdownChart({ data }: Props) {
  const total = data.reduce((a, d) => a + d.concluido + d.pendente, 0);
  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-primary" />
          Distribuição por departamento
        </CardTitle>
        <CardDescription>Concluído vs pendente — treinamentos e PDI somados</CardDescription>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <div className="h-[280px] flex items-center justify-center text-sm text-muted-foreground">
            Sem dados de departamento.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart
              data={data}
              role="img"
              aria-label="Gráfico de barras empilhadas mostrando concluído vs pendente por departamento"
            >
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="department" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
              <Tooltip
                cursor={{ fill: "hsl(var(--muted) / 0.3)" }}
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                }}
              />
              <Legend />
              <Bar dataKey="concluido" name="Concluído" stackId="a" fill="hsl(142 70% 45%)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="pendente" name="Pendente" stackId="a" fill="hsl(38 92% 50%)" radius={[0, 0, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
        <table className="sr-only">
          <caption>Distribuição por departamento</caption>
          <thead><tr><th>Departamento</th><th>Concluído</th><th>Pendente</th></tr></thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.department}><td>{d.department}</td><td>{d.concluido}</td><td>{d.pendente}</td></tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
