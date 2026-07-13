import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Target, Plus, TrendingUp, AlertTriangle, CheckCircle2, Calendar, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NativeSelect } from "@/components/ui/native-select";
import { ListSkeleton } from "@/components/ui/skeletons";
import { AppLayout } from "@/components/layout";
import { ObjectiveCard, ObjectiveForm } from "@/components/objectives";
import { EmptyState } from "@/components/ui/empty-state";
import { useObjectivesList } from "@/hooks/useObjectivesList";
import { useHighlightFromQuery } from "@/hooks/useHighlightFromQuery";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { CartesianGrid } from "@/components/charts/recharts-fixes";
import { cn } from "@/lib/utils";

const STATUS_COLORS: Record<string, string> = {
  not_started: "hsl(var(--muted-foreground))",
  in_progress: "hsl(var(--primary))",
  at_risk: "hsl(var(--destructive))",
  completed: "hsl(142 70% 45%)",
  cancelled: "hsl(var(--muted))",
};

const STATUS_LABEL: Record<string, string> = {
  not_started: "Não iniciado",
  in_progress: "Em andamento",
  at_risk: "Em risco",
  completed: "Concluído",
  cancelled: "Cancelado",
};

import { KpiCard } from "@/components/dashboard/KpiCard";

export function Metas() {
  const [scope, setScope] = useState<"mine" | "team" | "company" | "all">("all");
  const [period, setPeriod] = useState<string>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  const handleExportCSV = () => {
    if (objectives.length === 0) return;
    setExporting(true);
    try {
      const headers = ["Título", "Responsável", "Período", "Progresso (%)", "Status"];
      const csvContent = [
        headers.join(","),
        ...objectives.map((o) => {
          const title = o.title.replace(/"/g, '""');
          const owner = (o.owner?.full_name || "Sem responsável").replace(/"/g, '""');
          const p = o.period || "Sem período";
          const progress = o.progress;
          const status = STATUS_LABEL[o.status] || o.status;
          return `"${title}","${owner}","${p}",${progress},"${status}"`;
        }),
      ].join("\n");

      const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `objetivos_okrs_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Exportação concluída!");
    } catch (e: any) {
      toast.error("Erro ao exportar: " + e.message);
    } finally {
      setExporting(false);
    }
  };
  useHighlightFromQuery(["highlight", "id"]);

  useEffect(() => {
    if (searchParams.get("action") === "new") {
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("action");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const { objectives, periods, loading } = useObjectivesList({
    scope,
    period: period === "all" ? undefined : period,
  });

  const stats = useMemo(() => {
    const total = objectives.length;
    const avg = total ? objectives.reduce((s, o) => s + Number(o.progress), 0) / total : 0;
    const completed = objectives.filter((o) => o.status === "completed").length;
    const atRisk = objectives.filter((o) => o.status === "at_risk").length;
    return { total, avg: Math.round(avg), completed, atRisk };
  }, [objectives]);

  const groupedByStatus = useMemo(() => {
    const groups: Record<string, typeof objectives> = {
      in_progress: [], at_risk: [], not_started: [], completed: [], cancelled: [],
    };
    objectives.forEach((o) => groups[o.status]?.push(o));
    return groups;
  }, [objectives]);

  const progressChartData = useMemo(
    () =>
      objectives.slice(0, 8).map((o) => ({
        name: o.title.length > 25 ? o.title.slice(0, 23) + "…" : o.title,
        progresso: Math.round(Number(o.progress)),
      })),
    [objectives]
  );

  const statusDistData = useMemo(() => {
    return Object.entries(groupedByStatus)
      .filter(([, list]) => list.length > 0)
      .map(([status, list]) => ({
        name: STATUS_LABEL[status],
        value: list.length,
        color: STATUS_COLORS[status],
      }));
  }, [groupedByStatus]);

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              Metas e OKRs
            </h1>
            <p className="text-muted-foreground">Defina e gerencie seus objetivos estratégicos</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <NativeSelect
              aria-label="Filtrar por período"
              className="w-full sm:w-[180px]"
              value={period}
              onValueChange={setPeriod}
              leadingIcon={<Calendar className="h-4 w-4" />}
              options={[
                { value: "all", label: "Todos períodos" },
                ...periods.map((p) => ({ value: p, label: p })),
              ]}
            />
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {objectives.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCSV}
                  disabled={exporting}
                  className="flex-1 sm:flex-none h-9 gap-2"
                >
                  {exporting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  Exportar
                </Button>
              )}
              <ObjectiveForm
                open={createOpen}
                onOpenChange={setCreateOpen}
                trigger={
                  <Button className="flex-1 sm:flex-none gradient-primary shadow-glow group">
                    <Plus className="h-4 w-4 mr-2 group-hover:rotate-90 transition-transform" />Novo Objetivo
                  </Button>
                }
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <KpiCard loading={loading} icon={Target} label="Objetivos" value={stats.total.toString()} sub="Total cadastrados" tone="primary" />
          <KpiCard loading={loading} icon={TrendingUp} label="Progresso" value={`${stats.avg}%`} sub="Média geral" tone="success" />
          <KpiCard loading={loading} icon={CheckCircle2} label="Concluídos" value={stats.completed.toString()} sub="Metas atingidas" tone="info" />
          <KpiCard loading={loading} icon={AlertTriangle} label="Em risco" value={stats.atRisk.toString()} sub="Requer atenção" tone="warning" />
        </div>

        <Tabs value={scope} onValueChange={(v) => setScope(v as "mine" | "team" | "company" | "all")} className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="all">Todos</TabsTrigger>
            <TabsTrigger value="mine">Meus</TabsTrigger>
            <TabsTrigger value="team">Equipe</TabsTrigger>
            <TabsTrigger value="company">Empresa</TabsTrigger>
          </TabsList>

          <TabsContent value={scope} className="space-y-6">
            {loading ? (
              <ListSkeleton count={3} columns={1} className="gap-4" />
            ) : objectives.length === 0 ? (
              <EmptyState
                icon={Target}
                title="Nenhum objetivo encontrado"
                description="Crie seu primeiro objetivo para começar a acompanhar seus resultados-chave."
                illustration="target"
                cta="Novo Objetivo"
                onAction={() => setCreateOpen(true)}
                className="py-20"
              />
            ) : (
              <>
                {(["in_progress", "at_risk", "not_started", "completed"] as const).map((s) =>
                  groupedByStatus[s].length > 0 ? (
                    <div key={s} className="space-y-3">
                      <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                        {STATUS_LABEL[s]} · {groupedByStatus[s].length}
                      </h2>
                      <div className="grid gap-4">
                        {groupedByStatus[s].map((o, idx) => (
                          <div 
                            key={o.id} 
                            id={`hl-${o.id}`}
                            className={cn(idx < 5 && `stagger-item stagger-${idx + 1}`)}
                          >
                            <ObjectiveCard objective={o} />
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null
                )}

                {objectives.length > 0 && (
                  <div className="grid gap-6 lg:grid-cols-2 pt-4">
                    <Card className="shadow-card">
                      <CardHeader>
                        <CardTitle>Progresso por objetivo</CardTitle>
                        <CardDescription>Top objetivos do filtro atual</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                          <BarChart data={progressChartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis type="number" domain={[0, 100]} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                            <YAxis type="category" dataKey="name" width={140} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                            <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                            <Bar dataKey="progresso" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>

                    <Card className="shadow-card">
                      <CardHeader>
                        <CardTitle>Distribuição por status</CardTitle>
                        <CardDescription>Visão geral do portfólio de OKRs</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                          <PieChart>
                            <Pie data={statusDistData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={2}>
                              {statusDistData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                            </Pie>
                            <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                            <Legend />
                          </PieChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}

// StatCard was replaced by KpiCard for better consistency and animations.
