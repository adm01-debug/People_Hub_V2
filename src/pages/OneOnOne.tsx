import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Users, Calendar, CheckCircle2, AlertCircle, ArrowRight, CalendarDays } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { AppLayout } from "@/components/layout";
import { useAuth } from "@/hooks/useAuth";
import { useOneOnOnesList } from "@/hooks/useOneOnOnesList";
import { useOneOnOneMutations } from "@/hooks/useOneOnOneMutations";
import { cn } from "@/lib/utils";
import { OneOnOneCard, OneOnOneForm, AgendaView } from "@/components/oneonone";
import { OneOnOneFrequencyChart } from "@/components/charts";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";

function getInitials(name: string) {
  return name.split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase();
}

function relativeDays(date: Date) {
  const diff = Math.round((Date.now() - date.getTime()) / 86400000);
  if (diff <= 0) return "hoje";
  if (diff === 1) return "1 dia atrás";
  return `${diff} dias atrás`;
}

export function OneOnOne() {
  const { user } = useAuth();
  const { meetings, directReports, stats, loading } = useOneOnOnesList();
  const {
    createMeeting,
    completeMeeting,
    cancelMeeting,
    deleteMeeting,
    confirmAttendance,
    addTopic,
    toggleTopicDiscussed,
    deleteTopic,
    addAction,
    toggleActionCompleted,
    deleteAction,
    updateMeeting,
  } = useOneOnOneMutations();
  const [defaultReport, setDefaultReport] = useState<string | undefined>();
  const [createOpen, setCreateOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState("agenda");
  const [scrollTarget, setScrollTarget] = useState<string | null>(null);
  const [scrollRetry, setScrollRetry] = useState(0);

  useEffect(() => {
    if (searchParams.get("action") === "new") {
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("action");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);


  const now = Date.now();
  const upcoming = useMemo(
    () =>
      meetings
        .filter((m) => m.status === "scheduled" && new Date(m.scheduled_at).getTime() >= now)
        .sort((a, b) => +new Date(a.scheduled_at) - +new Date(b.scheduled_at)),
    [meetings, now],
  );
  const past = useMemo(
    () =>
      meetings
        .filter((m) => m.status === "completed" || new Date(m.scheduled_at).getTime() < now)
        .sort((a, b) => +new Date(b.scheduled_at) - +new Date(a.scheduled_at)),
    [meetings, now],
  );

  // Frequência (últimas 8 semanas)
  const frequencyData = useMemo(() => {
    const weeks: { week: string; start: Date; end: Date; count: number }[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 7; i >= 0; i--) {
      const end = new Date(today);
      end.setDate(today.getDate() - i * 7);
      const start = new Date(end);
      start.setDate(end.getDate() - 6);
      weeks.push({
        week: `${start.getDate()}/${start.getMonth() + 1}`,
        start,
        end: new Date(end.getTime() + 86399999),
        count: 0,
      });
    }
    meetings.forEach((m) => {
      if (m.status !== "completed") return;
      const t = new Date(m.scheduled_at).getTime();
      const w = weeks.find((wk) => t >= wk.start.getTime() && t <= wk.end.getTime());
      if (w) w.count += 1;
    });
    return weeks.map(({ week, count }) => ({ week, count }));
  }, [meetings]);

  // Distribuição por liderado (completed)
  const perReport = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    directReports.forEach((r) => map.set(r.id, { name: r.full_name, count: 0 }));
    meetings.forEach((m) => {
      if (m.status !== "completed") return;
      if (m.manager_id !== user?.id) return;
      const entry = map.get(m.report_id);
      if (entry) entry.count += 1;
      else map.set(m.report_id, { name: m.report?.full_name ?? "—", count: 1 });
    });
    return Array.from(map.values());
  }, [meetings, directReports, user]);

  const lastMeetingByReport = useMemo(() => {
    const map = new Map<string, Date>();
    meetings.forEach((m) => {
      if (m.status !== "completed") return;
      const cur = map.get(m.report_id);
      const d = new Date(m.scheduled_at);
      if (!cur || d > cur) map.set(m.report_id, d);
    });
    return map;
  }, [meetings]);

  useEffect(() => {
    if (!scrollTarget) return;
    // O painel da aba destino so monta no commit seguinte a troca; sem o card
    // no DOM, agenda nova tentativa para o proximo ciclo de render.
    const el = document.getElementById(`one-on-one-card-${scrollTarget}`);
    if (!el) {
      const retry = window.setTimeout(() => setScrollRetry((n) => n + 1), 0);
      return () => window.clearTimeout(retry);
    }
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setScrollTarget(null);
  }, [scrollTarget, activeTab, scrollRetry]);

  const handleOpenMeeting = useCallback(
    (m: typeof meetings[number]) => {
      setActiveTab(upcoming.some((u) => u.id === m.id) ? "upcoming" : "past");
      setScrollTarget(m.id);
    },
    [upcoming],
  );

  const renderCard = (m: typeof meetings[number]) => (
    <OneOnOneCard
      key={m.id}
      id={`one-on-one-card-${m.id}`}
      meeting={m}
      currentUserId={user?.id ?? ""}
      onAddTopic={(t) => addTopic(m.id, t)}
      onToggleTopic={(id, d) => toggleTopicDiscussed(id, d)}
      onDeleteTopic={(id) => deleteTopic(id)}
      onAddAction={(p) => addAction(m.id, p)}
      onToggleAction={(id, c) => toggleActionCompleted(id, c)}
      onDeleteAction={(id) => deleteAction(id)}
      onSaveNotes={(notes) => updateMeeting(m.id, { notes })}
      onComplete={() => completeMeeting(m.id)}
      onCancel={() => cancelMeeting(m.id)}
      onDelete={() => deleteMeeting(m.id)}
      className="animate-in fade-in slide-in-from-bottom-2 duration-300"
    />
  );

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">1:1</h1>
            <p className="text-muted-foreground">Reuniões individuais — fortaleça o relacionamento com sua equipe</p>
          </div>
          <OneOnOneForm
            reports={directReports}
            onSubmit={createMeeting}
            defaultReportId={defaultReport}
            open={createOpen}
            onOpenChange={setCreateOpen}
          />
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-info-light"><Calendar className="h-5 w-5 text-info" /></div>
              <div><p className="text-2xl font-bold">{stats.scheduled}</p><p className="text-sm text-muted-foreground">Agendadas</p></div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-success-light"><CheckCircle2 className="h-5 w-5 text-success" /></div>
              <div><p className="text-2xl font-bold">{stats.completedThisMonth}</p><p className="text-sm text-muted-foreground">Realizadas no mês</p></div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-primary-light"><Users className="h-5 w-5 text-primary" /></div>
              <div><p className="text-2xl font-bold">{stats.reportsCount}</p><p className="text-sm text-muted-foreground">Liderados diretos</p></div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-warning-light"><AlertCircle className="h-5 w-5 text-warning" /></div>
              <div><p className="text-2xl font-bold">{stats.overdue}</p><p className="text-sm text-muted-foreground">Atrasadas</p></div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="agenda"><CalendarDays className="h-4 w-4 mr-1.5" />Agenda</TabsTrigger>
            <TabsTrigger value="upcoming">Próximas</TabsTrigger>
            <TabsTrigger value="past">Histórico</TabsTrigger>
            <TabsTrigger value="team">Minha Equipe</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="agenda" className="space-y-4">
            <AgendaView
              meetings={meetings}
              reports={directReports}
              currentUserId={user?.id ?? ""}
              onCreate={createMeeting}
              onConfirm={(m) =>
                confirmAttendance({ id: m.id, manager_id: m.manager_id, scheduled_at: m.scheduled_at })
              }
              onComplete={(m) => completeMeeting(m.id)}
              onOpenMeeting={handleOpenMeeting}
            />
          </TabsContent>

          <TabsContent value="upcoming" className="space-y-4">
            {loading ? (
              <div className="grid gap-4">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-32 w-full" />)}
              </div>
            ) : upcoming.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="Nenhuma 1:1 agendada"
                description="Marque uma reunião com seu time para começar a fortalecer o relacionamento."
              />
            ) : (
              <div className="grid gap-4">{upcoming.map(renderCard)}</div>
            )}
          </TabsContent>

          <TabsContent value="past" className="space-y-4">
            {loading ? (
              <Skeleton className="h-32 w-full" />
            ) : past.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="Sem histórico ainda"
                description="As 1:1s realizadas aparecerão aqui."
              />
            ) : (
              <div className="grid gap-4">{past.map(renderCard)}</div>
            )}
          </TabsContent>

          <TabsContent value="team" className="space-y-4">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>Minha Equipe</CardTitle>
                <CardDescription>Liderados diretos e frequência de 1:1s</CardDescription>
              </CardHeader>
              <CardContent>
                {directReports.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Você ainda não tem liderados diretos cadastrados.</p>
                ) : (
                  <div className="space-y-3">
                    {directReports.map((p) => {
                      const last = lastMeetingByReport.get(p.id);
                      return (
                        <div key={p.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/30 transition-all hover:shadow-sm gap-4">
                          <div className="flex items-center gap-4">
                            <Avatar className="h-12 w-12 border-2 border-primary/10 shadow-sm">
                              <AvatarFallback className="bg-primary-light text-primary font-semibold">{getInitials(p.full_name)}</AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="font-semibold text-base truncate">{p.full_name}</p>
                              <p className="text-sm text-muted-foreground truncate">{p.job_title ?? "Colaborador"}</p>
                            </div>
                          </div>
                          <div className="flex items-center justify-between sm:justify-end gap-6">
                            <div className="text-left sm:text-right">
                              <p className="text-overline uppercase tracking-wider text-muted-foreground font-bold">Última 1:1</p>
                              <p className={cn(
                                "text-sm font-medium",
                                !last && "text-muted-foreground italic"
                              )}>
                                {last ? relativeDays(last) : "Nenhuma realizada"}
                              </p>
                            </div>
                            <OneOnOneForm
                              reports={directReports}
                              defaultReportId={p.id}
                              onSubmit={createMeeting}
                              trigger={
                                <Button size="sm" variant="outline" className="shadow-sm hover:bg-primary hover:text-primary-foreground transition-all shrink-0" onClick={() => setDefaultReport(p.id)}>
                                  Agendar <ArrowRight className="h-4 w-4 ml-2" />
                                </Button>
                              }
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle>Frequência (últimas 8 semanas)</CardTitle>
                  <CardDescription>Reuniões realizadas por semana</CardDescription>
                </CardHeader>
                <CardContent><OneOnOneFrequencyChart data={frequencyData} /></CardContent>
              </Card>
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle>Distribuição por liderado</CardTitle>
                  <CardDescription>Total de 1:1s realizadas</CardDescription>
                </CardHeader>
                <CardContent>
                  {perReport.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Sem dados ainda.</p>
                  ) : (
                    <div className="space-y-3">
                      {perReport.map((r) => (
                        <div key={r.name} className="flex items-center justify-between">
                          <span className="text-sm">{r.name}</span>
                          <Badge variant="outline">{r.count}</Badge>
                        </div>
                      ))}
                    </div>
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
