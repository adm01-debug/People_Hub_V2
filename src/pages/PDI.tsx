import { forwardRef, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { TrendingUp, CheckCircle2, Clock, Award, Inbox, BarChart3, type LucideIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { AppLayout } from "@/components/layout";
import { PDIPlanForm, PDIPlanCard } from "@/components/pdi";
import { usePDIList } from "@/hooks/usePDIList";
import { useAuth } from "@/hooks/useAuth";
import { EmptyState } from "@/components/ui/empty-state";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart as RPieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { CartesianGrid } from "@/components/charts/recharts-fixes";

const PIE_COLORS = ["hsl(var(--primary))", "hsl(var(--info))", "hsl(var(--success))", "hsl(var(--warning))", "hsl(var(--destructive))"];

export default function PDI() {
  const { user } = useAuth();
  const { plans, loading } = usePDIList();
  const [createOpen, setCreateOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (searchParams.get("action") === "new") {
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("action");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const myPlans = useMemo(() => plans.filter((p) => p.employee_id === user?.id), [plans, user]);
  const teamPlans = useMemo(() => plans.filter((p) => p.employee_id !== user?.id), [plans, user]);

  const stats = useMemo(() => {
    const all = plans;
    const totalActions = all.reduce((s, p) => s + (p.actions?.length || 0), 0);
    const doneActions = all.reduce((s, p) => s + (p.actions?.filter((a) => a.completed).length || 0), 0);
    const pendingActions = totalActions - doneActions;
    return {
      activePlans: all.filter((p) => p.status === "active").length,
      doneActions,
      pendingActions,
      completionRate: totalActions === 0 ? 0 : Math.round((doneActions / totalActions) * 100),
    };
  }, [plans]);

  const progressByPlan = useMemo(
    () =>
      plans
        .filter((p) => p.status !== "cancelled")
        .slice(0, 8)
        .map((p) => ({
          name: p.title.length > 22 ? p.title.slice(0, 22) + "…" : p.title,
          progresso: Math.round(Number(p.progress)),
        })),
    [plans]
  );

  const focusDistribution = useMemo(() => {
    const map: Record<string, number> = {};
    plans.forEach((p) => {
      const key = p.focus_area || "Sem foco";
      map[key] = (map[key] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [plans]);

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">PDI</h1>
            <p className="text-muted-foreground">
              Plano de Desenvolvimento Individual — defina ações e acompanhe seu crescimento
            </p>
          </div>
          <PDIPlanForm open={createOpen} onOpenChange={setCreateOpen} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={TrendingUp} label="PDIs Ativos" value={stats.activePlans} tone="primary" />
          <StatCard icon={CheckCircle2} label="Ações Concluídas" value={stats.doneActions} tone="success" />
          <StatCard icon={Clock} label="Ações Pendentes" value={stats.pendingActions} tone="warning" />
          <StatCard icon={Award} label="Taxa de Conclusão" value={`${stats.completionRate}%`} tone="info" />
        </div>

        <Tabs defaultValue="mine" className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="mine">Meus planos ({myPlans.length})</TabsTrigger>
            <TabsTrigger value="team">Liderados ({teamPlans.length})</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="mine" className="space-y-4">
            {loading ? (
              <Skeleton className="h-48 w-full" />
            ) : myPlans.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="Você ainda não tem um PDI"
                description="Crie seu primeiro plano de desenvolvimento para começar."
              />
            ) : (
              myPlans.map((p) => <PDIPlanCard key={p.id} plan={p} />)
            )}
          </TabsContent>

          <TabsContent value="team" className="space-y-4">
            {loading ? (
              <Skeleton className="h-48 w-full" />
            ) : teamPlans.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="Nenhum PDI da equipe"
                description="Quando você for gestor de pessoas com PDI, eles aparecerão aqui."
              />
            ) : (
              teamPlans.map((p) => <PDIPlanCard key={p.id} plan={p} />)
            )}
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-primary" />
                    Progresso por plano
                  </CardTitle>
                  <CardDescription>Top planos ativos</CardDescription>
                </CardHeader>
                <CardContent>
                  {progressByPlan.length === 0 ? (
                    <EmptyState icon={BarChart3} title="Sem dados" description="Crie planos para visualizar." />
                  ) : (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={progressByPlan} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis type="number" domain={[0, 100]} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                        <YAxis type="category" dataKey="name" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} width={140} />
                        <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                        <Bar dataKey="progresso" fill="hsl(var(--primary))" radius={[0, 8, 8, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-primary" />
                    Distribuição por foco
                  </CardTitle>
                  <CardDescription>Áreas de desenvolvimento mais comuns</CardDescription>
                </CardHeader>
                <CardContent>
                  {focusDistribution.length === 0 ? (
                    <EmptyState icon={Award} title="Sem dados" description="Crie planos com áreas de foco." />
                  ) : (
                    <ResponsiveContainer width="100%" height={300}>
                      <RPieChart>
                        <Pie data={focusDistribution} dataKey="value" nameKey="name" outerRadius={100} label>
                          {focusDistribution.map((_, i) => (
                            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                        <Legend />
                      </RPieChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: number | string;
  tone: string;
}

const StatCard = forwardRef<HTMLDivElement, StatCardProps>(({ icon: Icon, label, value, tone }, ref) => {
  const toneMap: Record<string, string> = {
    primary: "bg-primary-light text-primary",
    success: "bg-success-light text-success",
    warning: "bg-warning-light text-warning",
    info: "bg-info-light text-info",
  };
  return (
    <Card
      ref={ref}
      role="article"
      aria-label={`${label}: ${value}`}
      className="shadow-card hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
    >
      <CardContent className="p-4 flex items-center gap-4">
        <div className={`p-2 rounded-lg ${toneMap[tone]}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-sm text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
});
StatCard.displayName = "StatCard";

