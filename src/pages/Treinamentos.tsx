import { useEffect, useMemo, useState, Suspense } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Clock, Award, BookOpen, Users, GraduationCap, TrendingUp, Play, Plus, LayoutDashboard } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { AppLayout } from "@/components/layout";
import { parseLocalDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

type CatalogFilter = "all" | "overdue" | "soon" | "no_due";

function filterByDue(list: import("@/hooks/useTrainings").TrainingWithEnrollment[], filter: CatalogFilter) {
  if (filter === "all") return list;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const in7 = new Date(today);
  in7.setDate(in7.getDate() + 7);
  return list.filter((t) => {
    const isCompleted = t.enrollment?.status === "completed";
    const dd = parseLocalDate(t.due_date);
    if (filter === "no_due") return !dd;
    if (!dd || isCompleted) return false;
    if (filter === "overdue") return dd.getTime() < today.getTime();
    if (filter === "soon") return dd.getTime() >= today.getTime() && dd.getTime() <= in7.getTime();
    return true;
  });
}
import {
  useTrainingsList,
  useTrainingMutations,
  type Training,
  type TrainingWithEnrollment,
} from "@/hooks/useTrainings";
import { useAuth } from "@/hooks/useAuth";
import { useHighlightFromQuery } from "@/hooks/useHighlightFromQuery";
import {
  TrainingForm,
  TrainingCard,
  EnrollmentProgressDialog,
  CertificateDialog,
  TrainingsAnalytics,
  BulkEnrollDialog,
} from "@/components/trainings";

export default function Treinamentos() {
  const { profile } = useAuth();
  const { trainings, allEnrollments, loading, stats, isAdmin } = useTrainingsList();
  useHighlightFromQuery(["id", "highlight"]);
  const { enroll, bulkEnroll, updateProgress, unenroll, upsertTraining, deleteTraining, submitReview } =
    useTrainingMutations();

  const [progressTraining, setProgressTraining] = useState<TrainingWithEnrollment | null>(null);
  const [bulkEnrollTraining, setBulkEnrollTraining] = useState<TrainingWithEnrollment | null>(null);
  const [certTraining, setCertTraining] = useState<TrainingWithEnrollment | null>(null);
  const [editTraining, setEditTraining] = useState<Training | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>("all");

  const catalogCounts = useMemo(
    () => ({
      all: trainings.length,
      overdue: filterByDue(trainings, "overdue").length,
      soon: filterByDue(trainings, "soon").length,
      no_due: filterByDue(trainings, "no_due").length,
    }),
    [trainings],
  );
  const filteredCatalog = useMemo(() => {
    const list = filterByDue(trainings, catalogFilter);
    if (catalogFilter === "all" || catalogFilter === "no_due") return list;
    // Ordena por due_date ascendente: vencidos mais antigos primeiro quando
    // filtro="overdue"; prazos mais próximos primeiro quando filtro="soon".
    // Cursos sem due_date vão para o final (não devem aparecer nesses filtros,
    // mas o fallback mantém a UI estável caso o filtro mude).
    return [...list].sort((a, b) => {
      const da = parseLocalDate(a.due_date)?.getTime() ?? Number.POSITIVE_INFINITY;
      const db = parseLocalDate(b.due_date)?.getTime() ?? Number.POSITIVE_INFINITY;
      return da - db;
    });
  }, [trainings, catalogFilter]);
  const catalogEmptyMsg: Record<CatalogFilter, string> = {
    all: "Nenhum curso disponível ainda.",
    overdue: "Nenhum curso vencido. 🎉",
    soon: "Nenhum curso com prazo nos próximos 7 dias.",
    no_due: "Todos os cursos têm prazo definido.",
  };


  useEffect(() => {
    if (isAdmin && searchParams.get("action") === "new") {
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("action");
      setSearchParams(next, { replace: true });
    }
  }, [isAdmin, searchParams, setSearchParams]);

  const enrolled = trainings.filter((t) => t.enrollment);
  const inProgress = enrolled.filter((t) => t.enrollment!.status !== "completed");
  const completed = enrolled.filter((t) => t.enrollment!.status === "completed");

  const statsCards = [
    { label: "Cursos Disponíveis", value: stats.totalCourses, icon: BookOpen },
    { label: "Horas de Conteúdo", value: stats.totalHours, icon: Clock },
    { label: "Colaboradores Ativos", value: stats.uniqueLearners, icon: Users },
    { label: "Certificados Emitidos", value: stats.certificates, icon: Award },
  ];

  const renderList = (list: TrainingWithEnrollment[], emptyMsg: string, emptyIcon = GraduationCap) => {
    if (list.length === 0) {
      return (
        <Card className="border-dashed shadow-none bg-muted/20">
          <CardContent className="py-10">
            <EmptyState icon={emptyIcon} title="Nada por aqui" description={emptyMsg} />
          </CardContent>
        </Card>
      );
    }
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {list.map((t) => (
          <div key={t.id} id={`hl-${t.id}`} className="flex">
            <TrainingCard
              training={t}
              isAdmin={isAdmin}
              onEnroll={() => enroll(t.id)}
              onBulkEnroll={() => setBulkEnrollTraining(t)}
              onContinue={() => setProgressTraining(t)}
              onCertificate={() => setCertTraining(t)}
              onEdit={() => setEditTraining(t)}
              onDelete={() => {
                if (confirm(`Excluir o curso "${t.title}"?`)) deleteTraining(t.id);
              }}
              className="w-full flex flex-col"
            />
          </div>
        ))}
      </div>
    );
  };

  return (
    <AppLayout>
      <Suspense fallback={<div className="p-8"><Skeleton className="h-96 w-full" /></div>}>

      <Suspense fallback={<div className="p-8"><Skeleton className="h-96 w-full" /></div>}>

      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Treinamentos</h1>
            <p className="text-muted-foreground">
              Cursos e trilhas de aprendizado para desenvolvimento
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/treinamentos/visao-geral">
                <LayoutDashboard className="h-4 w-4 mr-2" />
                Visão Geral
              </Link>
            </Button>
            {isAdmin && (
              <>
                <Button
                  className="gradient-primary shadow-glow"
                  onClick={() => setCreateOpen(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Curso
                </Button>
                <TrainingForm
                  open={createOpen}
                  onOpenChange={setCreateOpen}
                  onSave={upsertTraining}
                />
              </>
            )}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          {statsCards.map((stat) => (
            <Card
              key={stat.label}
              role="article"
              aria-label={`${stat.label}: ${stat.value}`}
              className="shadow-card hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
            >
              <CardContent className="p-4 flex items-center gap-4">
                <div className="p-2 rounded-lg bg-primary-light">
                  <stat.icon className="h-5 w-5 text-primary" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Aprendizagem</CardTitle>
            <CardDescription>Catálogo, seus cursos, certificados e analytics</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="catalog">
              <TabsList>
                <TabsTrigger value="catalog">Catálogo ({trainings.length})</TabsTrigger>
                <TabsTrigger value="my">Meus Cursos ({enrolled.length})</TabsTrigger>
                <TabsTrigger value="certs">Certificados ({completed.length})</TabsTrigger>
                <TabsTrigger value="analytics" className="gap-1">
                  <TrendingUp className="h-3.5 w-3.5" /> Analytics
                </TabsTrigger>
              </TabsList>

              <TabsContent value="catalog" className="mt-4 space-y-4">
                <div
                  role="group"
                  aria-label="Filtrar catálogo por prazo"
                  className="flex flex-wrap gap-2"
                >
                  {([
                    { key: "all", label: "Todos" },
                    { key: "overdue", label: "Vencidos" },
                    { key: "soon", label: "Próximos do prazo" },
                    { key: "no_due", label: "Sem prazo" },
                  ] as { key: CatalogFilter; label: string }[]).map((f) => {
                    const isActive = catalogFilter === f.key;
                    return (
                      <Button
                        key={f.key}
                        type="button"
                        variant={isActive ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCatalogFilter(f.key)}
                        className={cn("h-8 gap-1.5", isActive && "shadow-glow")}
                        aria-pressed={isActive}
                      >
                        {f.label}
                        <Badge
                          variant="secondary"
                          className={cn(
                            "h-5 px-1.5 text-[10px]",
                            isActive && "bg-primary-foreground/20 text-primary-foreground",
                          )}
                        >
                          {catalogCounts[f.key]}
                        </Badge>
                      </Button>
                    );
                  })}
                </div>
                {loading ? (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <Skeleton key={i} className="h-32 w-full rounded-lg" />
                    ))}
                  </div>
                ) : (
                  renderList(filteredCatalog, catalogEmptyMsg[catalogFilter], BookOpen)
                )}
              </TabsContent>

              <TabsContent value="my" className="mt-4 space-y-6">
                {inProgress.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                      <Play className="h-4 w-4" /> Em andamento
                    </h3>
                    {renderList(
                      inProgress,
                      "Você não tem cursos em andamento. Matricule-se no catálogo!",
                      Play
                    )}
                  </div>
                )}
                {completed.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                      <Award className="h-4 w-4" /> Concluídos
                    </h3>
                    {renderList(completed, "")}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="certs" className="mt-4">
                {renderList(
                  completed,
                  "Conclua um curso para receber seu primeiro certificado!",
                  Award
                )}
              </TabsContent>

              <TabsContent value="analytics" className="mt-4 space-y-4">
                <div className="grid gap-4 md:grid-cols-2 mb-2">
                  <Card>
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="p-2 rounded-lg bg-success/10">
                        <TrendingUp className="h-5 w-5 text-success" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold">{stats.completionRate.toFixed(0)}%</p>
                        <p className="text-sm text-muted-foreground">Taxa média de conclusão</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="p-2 rounded-lg bg-primary/10">
                        <BookOpen className="h-5 w-5 text-primary" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold">{allEnrollments.length}</p>
                        <p className="text-sm text-muted-foreground">Matrículas totais</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
                {loading ? (
                  <Skeleton className="h-64 w-full" />
                ) : (
                  <TrainingsAnalytics trainings={trainings} enrollments={allEnrollments} />
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      <EnrollmentProgressDialog
        training={progressTraining}
        open={!!progressTraining}
        onOpenChange={(o) => !o && setProgressTraining(null)}
        onSave={updateProgress}
        onUnenroll={unenroll}
        onReview={submitReview}
      />
      <CertificateDialog
        training={certTraining}
        learnerName={profile?.full_name ?? "Colaborador"}
        open={!!certTraining}
        onOpenChange={(o) => !o && setCertTraining(null)}
      />
      {editTraining && (
        <TrainingForm
          training={editTraining}
          open={!!editTraining}
          onOpenChange={(o) => !o && setEditTraining(null)}
          onSave={upsertTraining}
        />
      )}
      <BulkEnrollDialog
        open={!!bulkEnrollTraining}
        onOpenChange={(o) => !o && setBulkEnrollTraining(null)}
        trainingId={bulkEnrollTraining?.id ?? ""}
        trainingTitle={bulkEnrollTraining?.title ?? ""}
        onEnroll={(userIds) => bulkEnroll(bulkEnrollTraining!.id, userIds)}
      />
      </Suspense>
    </AppLayout>
  );
}

