import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CalendarClock,
  GraduationCap,
  Users,
  Bell,
  ArrowLeft,
  Play,
  CheckCircle2,
  TrendingDown,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { AppLayout } from "@/components/layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTrainingsList } from "@/hooks/useTrainings";
import { useAuth } from "@/hooks/useAuth";
import { parseLocalDate, formatLocalDateBR } from "@/lib/dates";
import type { LucideIcon } from "lucide-react";

type AlertBucket = "overdue" | "today" | "soon"; // soon = próx 7 dias

function classifyDue(dueIso: string | null | undefined): AlertBucket | null {
  const dd = parseLocalDate(dueIso ?? null);
  if (!dd) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffMs = dd.getTime() - today.getTime();
  const diffDays = Math.round(diffMs / 86_400_000);
  if (diffDays < 0) return "overdue";
  if (diffDays === 0) return "today";
  if (diffDays <= 7) return "soon";
  return null;
}

const bucketMeta: Record<AlertBucket, { label: string; variant: "destructive" | "default" | "outline"; tone: string }> = {
  overdue: { label: "Vencido", variant: "destructive", tone: "text-destructive" },
  today: { label: "Vence hoje", variant: "destructive", tone: "text-destructive" },
  soon: { label: "Próximos 7 dias", variant: "outline", tone: "text-warning" },
};

export default function TreinamentosVisaoGeral() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const isManager = hasRole("gestor");
  const { trainings, allEnrollments, loading, stats } = useTrainingsList();
  const [firingAlerts, setFiringAlerts] = useState(false);

  // ===== Painel pessoal =====
  const myItems = useMemo(() => {
    return trainings
      .filter((t) => t.enrollment && t.enrollment.status !== "completed")
      .map((t) => ({ training: t, bucket: classifyDue(t.due_date) }));
  }, [trainings]);

  const myInProgress = myItems.length;
  const myAlerts = myItems.filter((i) => i.bucket !== null);

  // ===== Painel de gestão =====
  // Matrículas ativas (não concluídas) por curso
  const activeEnrollmentsByCourse = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of allEnrollments) {
      if (e.status === "completed") continue;
      map.set(e.training_id, (map.get(e.training_id) ?? 0) + 1);
    }
    return trainings
      .map((t) => ({ training: t, active: map.get(t.id) ?? 0 }))
      .filter((x) => x.active > 0)
      .sort((a, b) => b.active - a.active);
  }, [allEnrollments, trainings]);

  const totalActiveEnrollments = useMemo(
    () => allEnrollments.filter((e) => e.status !== "completed").length,
    [allEnrollments],
  );

  // Cursos com prazo vencendo (organizacional)
  const orgAlerts = useMemo(() => {
    const buckets: Record<AlertBucket, typeof trainings> = { overdue: [], today: [], soon: [] };
    for (const t of trainings) {
      const b = classifyDue(t.due_date);
      if (b) buckets[b].push(t);
    }
    // Cursos vencidos primeiro (mais antigos no topo); demais por proximidade
    const byDateAsc = (a: typeof trainings[number], b: typeof trainings[number]) =>
      (parseLocalDate(a.due_date)?.getTime() ?? 0) - (parseLocalDate(b.due_date)?.getTime() ?? 0);
    buckets.overdue.sort(byDateAsc);
    buckets.today.sort(byDateAsc);
    buckets.soon.sort(byDateAsc);
    return buckets;
  }, [trainings]);

  const totalOrgAlerts = orgAlerts.overdue.length + orgAlerts.today.length + orgAlerts.soon.length;

  // Cursos com baixo engajamento (sem matrículas)
  const lowEngagement = useMemo(() => {
    return trainings
      .filter((t) => (t.enrolled_count ?? 0) === 0)
      .slice(0, 5);
  }, [trainings]);

  async function handleFireAlerts() {
    if (!isAdmin) return;
    setFiringAlerts(true);
    try {
      const { data, error } = await supabase.functions.invoke<{
        processed?: number;
        notified?: number;
        skipped_duplicates?: number;
        errors?: number;
        target_dates?: string[];
      }>("notify-training-deadlines", { body: {} });
      if (error) throw error;
      const processed = data?.processed ?? 0;
      const notified = data?.notified ?? 0;
      const skipped = data?.skipped_duplicates ?? 0;
      const errs = data?.errors ?? 0;
      toast.success("Reprocessamento concluído", {
        description:
          `Matrículas avaliadas: ${processed} · ` +
          `Notificações enviadas: ${notified} · ` +
          `Duplicadas ignoradas: ${skipped}` +
          (errs > 0 ? ` · Erros: ${errs}` : ""),
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erro desconhecido";
      toast.error("Não foi possível reprocessar as notificações", { description: msg });
    } finally {
      setFiringAlerts(false);
    }
  }

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <Button asChild variant="ghost" size="sm" className="-ml-2 h-7 px-2 text-muted-foreground">
              <Link to="/treinamentos">
                <ArrowLeft className="mr-1 h-3.5 w-3.5" />
                Voltar para Treinamentos
              </Link>
            </Button>
            <h1 className="text-3xl font-bold tracking-tight">Visão Geral</h1>
            <p className="text-muted-foreground">
              Cursos, matrículas ativas e alertas de prazo em um só lugar.
            </p>
          </div>
          {isAdmin && (
            <Button
              variant="outline"
              onClick={handleFireAlerts}
              disabled={firingAlerts}
              aria-busy={firingAlerts}
              title="Reprocessa todos os marcadores (D-7, D-3, D-1, D+0, D+7) — útil para testes"
            >
              <Bell className="mr-2 h-4 w-4" />
              {firingAlerts ? "Reprocessando..." : "Reprocessar notificações de prazo"}
            </Button>
          )}
        </div>

        {/* Cards resumo */}
        <div className="grid gap-4 md:grid-cols-4">
          <SummaryCard
            label="Cursos disponíveis"
            value={stats.totalCourses}
            icon={GraduationCap}
            tone="primary"
          />
          <SummaryCard
            label="Minhas matrículas ativas"
            value={myInProgress}
            icon={Play}
            tone="primary"
          />
          <SummaryCard
            label="Meus alertas de prazo"
            value={myAlerts.length}
            icon={AlertTriangle}
            tone={myAlerts.length > 0 ? "destructive" : "muted"}
          />
          <SummaryCard
            label="Alertas na organização"
            value={totalOrgAlerts}
            icon={CalendarClock}
            tone={totalOrgAlerts > 0 ? "warning" : "muted"}
          />
        </div>

        <Tabs defaultValue="personal">
          <TabsList>
            <TabsTrigger value="personal">Meu Aprendizado</TabsTrigger>
            {(isAdmin || isManager) && (
              <TabsTrigger value="org">Visão de Gestão</TabsTrigger>
            )}
          </TabsList>

          {/* ===== Painel pessoal ===== */}
          <TabsContent value="personal" className="mt-4 space-y-4">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <AlertTriangle className="h-4 w-4 text-destructive" />
                  Meus alertas de prazo
                </CardTitle>
                <CardDescription>
                  Cursos em andamento com prazo vencido, vencendo hoje ou nos próximos 7 dias.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-24 w-full" />
                ) : myAlerts.length === 0 ? (
                  <EmptyState
                    icon={CheckCircle2}
                    title="Tudo em dia"
                    description="Você não tem cursos com prazo crítico. 🎉"
                  />
                ) : (
                  <ul className="divide-y">
                    {myAlerts.map(({ training: t, bucket }) => (
                      <li key={t.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <Link
                            to={`/treinamentos?id=${t.id}`}
                            className="font-medium hover:underline"
                          >
                            {t.title}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            Prazo: {formatLocalDateBR(t.due_date)} · Progresso: {t.enrollment?.progress ?? 0}%
                          </p>
                          <Progress value={t.enrollment?.progress ?? 0} className="mt-1.5 h-1" />
                        </div>
                        {bucket && (
                          <Badge variant={bucketMeta[bucket].variant}>
                            {bucketMeta[bucket].label}
                          </Badge>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Play className="h-4 w-4 text-primary" />
                  Cursos em andamento
                </CardTitle>
                <CardDescription>Continue de onde parou.</CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-24 w-full" />
                ) : myItems.length === 0 ? (
                  <EmptyState
                    icon={GraduationCap}
                    title="Nenhum curso em andamento"
                    description="Acesse o catálogo para se matricular em um curso."
                  />
                ) : (
                  <ul className="divide-y">
                    {myItems.map(({ training: t }) => (
                      <li key={t.id} className="flex items-center justify-between gap-4 py-3">
                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/treinamentos?id=${t.id}`}
                            className="font-medium hover:underline"
                          >
                            {t.title}
                          </Link>
                          <Progress value={t.enrollment?.progress ?? 0} className="mt-1.5 h-1" />
                        </div>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {t.enrollment?.progress ?? 0}%
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ===== Painel de gestão ===== */}
          {(isAdmin || isManager) && (
            <TabsContent value="org" className="mt-4 space-y-4">
              {/* Alertas organizacionais por bucket */}
              <div className="grid gap-4 md:grid-cols-3">
                <BucketCard
                  bucket="overdue"
                  list={orgAlerts.overdue}
                  loading={loading}
                />
                <BucketCard
                  bucket="today"
                  list={orgAlerts.today}
                  loading={loading}
                />
                <BucketCard
                  bucket="soon"
                  list={orgAlerts.soon}
                  loading={loading}
                />
              </div>

              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Users className="h-4 w-4 text-primary" />
                    Matrículas ativas por curso ({totalActiveEnrollments})
                  </CardTitle>
                  <CardDescription>
                    Cursos com pessoas atualmente cursando (status diferente de Concluído).
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <Skeleton className="h-32 w-full" />
                  ) : activeEnrollmentsByCourse.length === 0 ? (
                    <EmptyState
                      icon={Users}
                      title="Sem matrículas ativas"
                      description="Nenhum curso possui matrículas em andamento."
                    />
                  ) : (
                    <ul className="divide-y">
                      {activeEnrollmentsByCourse.slice(0, 8).map(({ training: t, active }) => (
                        <li key={t.id} className="flex items-center justify-between gap-4 py-2.5">
                          <Link
                            to={`/treinamentos?id=${t.id}`}
                            className="truncate font-medium hover:underline"
                          >
                            {t.title}
                          </Link>
                          <Badge variant="secondary">{active} aluno{active > 1 ? "s" : ""}</Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>

              {lowEngagement.length > 0 && (
                <Card className="shadow-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <TrendingDown className="h-4 w-4 text-muted-foreground" />
                      Cursos sem matrículas
                    </CardTitle>
                    <CardDescription>
                      Considere divulgar ou revisar estes cursos.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="divide-y">
                      {lowEngagement.map((t) => (
                        <li key={t.id} className="py-2.5">
                          <Link
                            to={`/treinamentos?id=${t.id}`}
                            className="font-medium hover:underline"
                          >
                            {t.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          )}
        </Tabs>
      </div>
    </AppLayout>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone: "primary" | "destructive" | "warning" | "muted";
}) {
  const toneClasses: Record<typeof tone, string> = {
    primary: "bg-primary/10 text-primary",
    destructive: "bg-destructive/10 text-destructive",
    warning: "bg-warning/10 text-warning",
    muted: "bg-muted text-muted-foreground",
  };
  return (
    <Card
      role="article"
      aria-label={`${label}: ${value}`}
      className="shadow-card hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
    >
      <CardContent className="p-4 flex items-center gap-4">
        <div className={`p-2 rounded-lg ${toneClasses[tone]}`}>
          <Icon className="h-5 w-5" aria-hidden />
        </div>
        <div>
          <p className="text-2xl font-bold tabular-nums">{value}</p>
          <p className="text-sm text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function BucketCard({
  bucket,
  list,
  loading,
}: {
  bucket: AlertBucket;
  list: ReturnType<typeof useTrainingsList>["trainings"];
  loading: boolean;
}) {
  const meta = bucketMeta[bucket];
  return (
    <Card className="shadow-card">
      <CardHeader className="pb-3">
        <CardTitle className={`flex items-center justify-between text-base ${meta.tone}`}>
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            {meta.label}
          </span>
          <Badge variant={meta.variant}>{list.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-16 w-full" />
        ) : list.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum curso nesta categoria.</p>
        ) : (
          <ul className="space-y-2">
            {list.slice(0, 5).map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 text-sm">
                <Link
                  to={`/treinamentos?id=${t.id}`}
                  className="truncate hover:underline"
                >
                  {t.title}
                </Link>
                <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                  {formatLocalDateBR(t.due_date)}
                </span>
              </li>
            ))}
            {list.length > 5 && (
              <li className="pt-1 text-xs text-muted-foreground">
                + {list.length - 5} outro{list.length - 5 > 1 ? "s" : ""}
              </li>
            )}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
