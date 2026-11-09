import { Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useHeadcountPorDepartamento } from "@/hooks/useHeadcount";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { CartesianGrid } from "@/components/charts/recharts-fixes";

/**
 * Widget de headcount por departamento — consome a view agregada
 * `v_headcount_por_departamento` (RLS via security_invoker).
 */
export function HeadcountWidget() {
  const { data, isLoading, error } = useHeadcountPorDepartamento();

  const total = (data ?? []).reduce((acc, r) => acc + Number(r.total_colaboradores || 0), 0);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Users className="h-4 w-4 text-primary" />
          Headcount por Departamento
          {total > 0 && (
            <span className="ml-auto text-xs font-normal text-muted-foreground">
              Total: {total}
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-[220px] w-full" />
        ) : error ? (
          <p className="text-sm text-destructive">Erro ao carregar headcount.</p>
        ) : !data || data.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            Nenhum colaborador cadastrado com departamento.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="departamento"
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                labelStyle={{ color: "hsl(var(--foreground))" }}
              />
              <Bar
                dataKey="total_colaboradores"
                fill="hsl(var(--primary))"
                radius={[6, 6, 0, 0]}
                name="Colaboradores"
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
