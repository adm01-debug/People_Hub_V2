import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import { CartesianGrid } from "@/components/charts/recharts-fixes";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { EnrollmentSummary, TrainingWithEnrollment } from "@/hooks/useTrainings";

interface Props {
  trainings: TrainingWithEnrollment[];
  enrollments: EnrollmentSummary[];
}

const TYPE_LABEL: Record<string, string> = {
  course: "Curso",
  workshop: "Workshop",
  trail: "Trilha",
  reading: "Leitura",
};

const PIE_COLORS = ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--warning))", "hsl(var(--muted-foreground))"];

export function TrainingsAnalytics({ trainings, enrollments }: Props) {
  const topCourses = useMemo(() => {
    return [...trainings]
      .map((t) => ({ name: t.title.length > 22 ? t.title.slice(0, 22) + "…" : t.title, matriculas: t.enrolled_count ?? 0 }))
      .sort((a, b) => b.matriculas - a.matriculas)
      .slice(0, 5);
  }, [trainings]);

  const byType = useMemo(() => {
    const map = new Map<string, number>();
    trainings.forEach((t) => map.set(t.type, (map.get(t.type) ?? 0) + 1));
    return Array.from(map.entries()).map(([k, v]) => ({ name: TYPE_LABEL[k] ?? k, value: v }));
  }, [trainings]);

  const completionsByMonth = useMemo(() => {
    const months: { key: string; label: string; concluidos: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("pt-BR", { month: "short" });
      months.push({ key, label, concluidos: 0 });
    }
    enrollments
      .filter((e) => e.completed_at)
      .forEach((e) => {
        const d = new Date(e.completed_at!);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        const m = months.find((x) => x.key === key);
        if (m) m.concluidos += 1;
      });
    return months;
  }, [enrollments]);

  const empty = trainings.length === 0;

  if (empty) {
    return (
      <p className="text-sm text-muted-foreground text-center py-8">
        Sem dados ainda — crie cursos e matricule colaboradores para ver as métricas.
      </p>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Cursos mais populares</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topCourses} layout="vertical" margin={{ left: 10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <YAxis dataKey="name" type="category" stroke="hsl(var(--muted-foreground))" fontSize={11} width={120} />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                }}
              />
              <Bar dataKey="matriculas" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Distribuição por tipo</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={byType} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                {byType.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Legend />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Conclusões nos últimos 6 meses</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={completionsByMonth}>
              <defs>
                <linearGradient id="completionsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="label" stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                }}
              />
              <Area
                type="monotone"
                dataKey="concluidos"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                fill="url(#completionsGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
