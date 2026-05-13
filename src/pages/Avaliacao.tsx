import { useEffect, useMemo, useState } from "react";
import {
  ClipboardCheck,
  Calendar,
  ChevronRight,
  BarChart3,
  Clock,
  CheckCircle2,
  AlertCircle,
  Play,
  Eye,
  PieChart,
  Inbox,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
// import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { AppLayout } from "@/components/layout";
import { EvaluationForm, CycleForm, GenerateEvaluationsDialog } from "@/components/evaluation";
import { useEvaluationsList, fetchEvaluationRatings } from "@/hooks/useEvaluationsList";
import { useEvaluationMutations } from "@/hooks/useEvaluationMutations";
import { useAuth } from "@/hooks/useAuth";
import { formatLocalDateBR, parseLocalDate } from "@/lib/dates";
import { EmptyState } from "@/components/ui/empty-state";
import {
  ResponsiveContainer,
  RadarChart,
  Radar,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PolarAngleAxis,
  PolarRadiusAxis,
} from "recharts";
import { CartesianGrid, PolarGrid } from "@/components/charts/recharts-fixes";

const statusBadge = (status: string) => {
  switch (status) {
    case "active":
      return <Badge className="bg-success text-success-foreground">Em andamento</Badge>;
    case "closed":
      return <Badge variant="secondary">Concluído</Badge>;
    case "draft":
      return <Badge variant="outline">Rascunho</Badge>;
    case "pending":
      return <Badge variant="outline" className="border-warning text-warning">Pendente</Badge>;
    case "in_progress":
      return <Badge className="bg-info text-info-foreground">Em andamento</Badge>;
    case "submitted":
      return <Badge className="bg-success text-success-foreground">Enviada</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
};

const daysUntil = (dateStr: string) => {
  const date = parseLocalDate(dateStr);
  if (!date) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.ceil((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return diff;
};

export default function Avaliacao() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const { cycles, competencies, evaluations, loading } = useEvaluationsList();
  const { upsertCycle, deleteCycle, bulkCreateEvaluations } = useEvaluationMutations();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingCycleId, setEditingCycleId] = useState<string | null>(null);
  const [generateCycleId, setGenerateCycleId] = useState<string | null>(null);
  const [createCycleOpen, setCreateCycleOpen] = useState(false);

  const activeCycle = cycles.find((c) => c.status === "active");

  const myToDo = useMemo(
    () => evaluations.filter((e) => e.evaluator_id === user?.id && e.status !== "submitted"),
    [evaluations, user]
  );
  const myReceived = useMemo(
    () => evaluations.filter((e) => e.evaluee_id === user?.id && e.status === "submitted"),
    [evaluations, user]
  );
  const mySubmitted = useMemo(
    () => evaluations.filter((e) => e.evaluator_id === user?.id && e.status === "submitted"),
    [evaluations, user]
  );

  const stats = {
    pending: myToDo.length,
    completed: mySubmitted.length,
    avgReceived:
      myReceived.length > 0
        ? (myReceived.reduce((s, e) => s + (e.overall_score || 0), 0) / myReceived.length).toFixed(1)
        : "—",
    overdue: activeCycle ? myToDo.filter(() => daysUntil(activeCycle.end_date) < 0).length : 0,
  };

  // Radar data: average rating per competency from received evaluations
  const [radarData, setRadarData] = useState<{ subject: string; score: number }[]>([]);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!myReceived.length || !competencies.length) {
        if (!cancelled) setRadarData([]);
        return;
      }
      const all: Record<string, number[]> = {};
      for (const ev of myReceived) {
        const ratings = await fetchEvaluationRatings(ev.id);
        ratings.forEach((r) => {
          all[r.competency_id] ??= [];
          all[r.competency_id].push(r.rating);
        });
      }
      const data = competencies
        .filter((c) => all[c.id])
        .map((c) => ({
          subject: c.name,
          score: all[c.id].reduce((a, b) => a + b, 0) / all[c.id].length,
        }));
      if (!cancelled) setRadarData(data);
    })();
    return () => {
      cancelled = true;
    };
  }, [myReceived, competencies]);

  const distribution = useMemo(() => {
    const buckets = [1, 2, 3, 4, 5].map((v) => ({ rating: `${v}`, count: 0 }));
    myReceived.forEach((e) => {
      if (e.overall_score) {
        const rounded = Math.round(e.overall_score) - 1;
        if (buckets[rounded]) buckets[rounded].count++;
      }
    });
    return buckets;
  }, [myReceived]);

  if (selectedId) {
    return (
      <AppLayout>
        <EvaluationForm evaluationId={selectedId} onClose={() => setSelectedId(null)} />
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Avaliação de Desempenho</h1>
            <p className="text-muted-foreground">
              Gerencie ciclos de avaliação e acompanhe o desempenho da equipe
            </p>
          </div>
          {isAdmin && (
            <CycleForm
              open={createCycleOpen}
              onOpenChange={setCreateCycleOpen}
              onSave={upsertCycle}
            />
          )}
        </div>

        {/* Active cycle banner */}
        {activeCycle && (
          <Card className="shadow-card border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
            <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-primary/10">
                  <Play className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Ciclo ativo</p>
                  <h3 className="font-semibold text-lg">{activeCycle.name}</h3>
                  <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                    <Calendar className="h-3 w-3" />
                    {formatLocalDateBR(activeCycle.start_date)} —{" "}
                    {formatLocalDateBR(activeCycle.end_date)}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-primary">{Math.max(0, daysUntil(activeCycle.end_date))}</p>
                <p className="text-xs text-muted-foreground">dias restantes</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={Clock} label="Pendentes" value={stats.pending} tone="warning" />
          <StatCard icon={CheckCircle2} label="Concluídas" value={stats.completed} tone="success" />
          <StatCard icon={BarChart3} label="Score médio recebido" value={stats.avgReceived} tone="primary" />
          <StatCard icon={AlertCircle} label="Atrasadas" value={stats.overdue} tone="destructive" />
        </div>

        <Tabs defaultValue="todo" className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="todo">Para avaliar ({myToDo.length})</TabsTrigger>
            <TabsTrigger value="received">Recebidas ({myReceived.length})</TabsTrigger>
            <TabsTrigger value="cycles">Ciclos</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="todo" className="space-y-3">
            {loading ? (
              <Skeleton className="h-32 w-full" />
            ) : myToDo.length === 0 ? (
              <EmptyState icon={Inbox} title="Nenhuma avaliação pendente" description="Você está em dia! Aguarde novas avaliações deste ciclo." />
            ) : (
              myToDo.map((ev) => (
                <Card key={ev.id} className="shadow-card hover:shadow-lg transition-all hover:-translate-y-0.5 border-l-4 border-l-transparent hover:border-l-primary group">
                  <CardContent className="p-4 flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-3">
                      <Avatar><AvatarFallback className="bg-primary-light text-primary text-xs">
                        {ev.evaluee?.full_name?.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                      </AvatarFallback></Avatar>
                      <div>
                        <p className="font-medium">{ev.evaluee?.full_name}</p>
                        <p className="text-sm text-muted-foreground capitalize">
                          Avaliação {ev.type} • {ev.cycle?.name}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {statusBadge(ev.status)}
                      <Button size="sm" onClick={() => setSelectedId(ev.id)}>
                        Avaliar <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="received" className="space-y-3">
            {loading ? (
              <Skeleton className="h-32 w-full" />
            ) : myReceived.length === 0 ? (
              <EmptyState icon={Inbox} title="Nenhuma avaliação recebida" description="Quando suas avaliações forem enviadas, aparecerão aqui." />
            ) : (
              myReceived.map((ev) => (
                <Card key={ev.id} className="shadow-card hover:shadow-lg transition-all hover:-translate-y-0.5 border-l-4 border-l-transparent hover:border-l-success">
                  <CardContent className="p-4 flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-3">
                      <Avatar><AvatarFallback className="bg-success-light text-success text-xs">
                        {ev.evaluator?.full_name?.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                      </AvatarFallback></Avatar>
                      <div>
                        <p className="font-medium">De: {ev.evaluator?.full_name}</p>
                        <p className="text-sm text-muted-foreground capitalize">
                          {ev.type} • {ev.cycle?.name}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-2xl font-bold text-primary">{ev.overall_score?.toFixed(1) || "—"}</p>
                        <p className="text-xs text-muted-foreground">Score</p>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => setSelectedId(ev.id)}>
                        <Eye className="h-4 w-4 mr-1" /> Ver
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="cycles" className="space-y-3">
            {loading ? (
              <Skeleton className="h-32 w-full" />
            ) : cycles.length === 0 ? (
              <EmptyState icon={ClipboardCheck} title="Nenhum ciclo cadastrado" description="Os ciclos de avaliação aparecerão aqui." />
            ) : (
              cycles.map((c) => (
                <Card key={c.id} className="shadow-card hover:shadow-md transition-all hover:bg-muted/5">
                  <CardContent className="p-4 flex items-center justify-between gap-4 flex-wrap">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold">{c.name}</h3>
                        {statusBadge(c.status)}
                      </div>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatLocalDateBR(c.start_date)} — {formatLocalDateBR(c.end_date)}
                      </p>
                    </div>
                    {isAdmin && (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setGenerateCycleId(c.id)}
                          className="h-8 gap-1.5 shadow-sm hover:bg-primary hover:text-primary-foreground transition-all"
                        >
                          <Plus className="h-3.5 w-3.5" /> Gerar avaliações
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setEditingCycleId(c.id)}
                          aria-label="Editar ciclo"
                          className="h-8 w-8"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            if (confirm(`Excluir o ciclo "${c.name}"?`)) deleteCycle(c.id);
                          }}
                          className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          aria-label="Excluir ciclo"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        {editingCycleId === c.id && (
                          <CycleForm
                            cycle={c}
                            open={true}
                            onOpenChange={(o) => !o && setEditingCycleId(null)}
                            onSave={upsertCycle}
                          />
                        )}
                        {generateCycleId === c.id && (
                          <GenerateEvaluationsDialog
                            cycleId={c.id}
                            cycleName={c.name}
                            open={true}
                            onOpenChange={(o) => !o && setGenerateCycleId(null)}
                            onGenerate={bulkCreateEvaluations}
                          />
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PieChart className="h-5 w-5 text-primary" />
                    Suas competências (média recebida)
                  </CardTitle>
                  <CardDescription>Baseado nas avaliações recebidas</CardDescription>
                </CardHeader>
                <CardContent>
                  {radarData.length === 0 ? (
                    <EmptyState icon={BarChart3} title="Sem dados ainda" description="Receba avaliações para visualizar seu radar." />
                  ) : (
                    <ResponsiveContainer width="100%" height={300}>
                      <RadarChart data={radarData}>
                        <PolarGrid stroke="hsl(var(--border))" />
                        <PolarAngleAxis dataKey="subject" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                        <PolarRadiusAxis domain={[0, 5]} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                        <Radar name="Score" dataKey="score" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.3} />
                        <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                      </RadarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-primary" />
                    Distribuição de notas
                  </CardTitle>
                  <CardDescription>Como você foi avaliado por nota</CardDescription>
                </CardHeader>
                <CardContent>
                  {myReceived.length === 0 ? (
                    <EmptyState icon={BarChart3} title="Sem dados ainda" description="Receba avaliações para ver a distribuição." />
                  ) : (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={distribution}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="rating" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                        <YAxis tick={{ fill: "hsl(var(--muted-foreground))" }} />
                        <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                        <Bar dataKey="count" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
                      </BarChart>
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

function StatCard({ icon: Icon, label, value, tone }: { icon: any; label: string; value: number | string; tone: string }) {
  const toneMap: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
    destructive: "bg-destructive/10 text-destructive",
  };
  return (
    <Card className="shadow-card hover:shadow-md transition-shadow">
      <CardContent className="p-4 flex items-center gap-4">
        <div className={`p-3 rounded-xl ${toneMap[tone] || "bg-muted text-muted-foreground"}`}>
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <p className="text-2xl font-bold tracking-tight">{value}</p>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

