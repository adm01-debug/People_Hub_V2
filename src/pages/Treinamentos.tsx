import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Award, Route, TrendingUp, Trophy } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppLayout } from "@/components/layout";
import {
  useTrainingMutations,
  useTrainingsList,
  type Training,
  type TrainingWithEnrollment,
} from "@/hooks/useTrainings";
import { useAuth } from "@/hooks/useAuth";
import { useHighlightFromQuery } from "@/hooks/useHighlightFromQuery";
import { TreinamentosHeader } from "./treinamentos/TreinamentosHeader";
import { TreinamentosKpis } from "./treinamentos/TreinamentosKpis";
import { CatalogTab } from "./treinamentos/CatalogTab";
import { MyCoursesTab } from "./treinamentos/MyCoursesTab";
import { TrainingsList } from "./treinamentos/TrainingsList";
import { TreinamentosAnalyticsTab } from "./treinamentos/TreinamentosAnalyticsTab";
import { TreinamentosDialogs } from "./treinamentos/TreinamentosDialogs";
import { TrilhasTab } from "./treinamentos/TrilhasTab";
import { RankingAprendizagemTab } from "./treinamentos/RankingAprendizagemTab";
import type { CatalogFilter } from "./treinamentos/types";

export function Treinamentos() {
  const { profile } = useAuth();
  const { trainings, allEnrollments, loading, stats, isAdmin } = useTrainingsList();
  useHighlightFromQuery(["id", "highlight"]);
  const {
    enroll,
    bulkEnroll,
    updateProgress,
    unenroll,
    upsertTraining,
    deleteTraining,
    submitReview,
  } = useTrainingMutations();

  const [progressTraining, setProgressTraining] = useState<TrainingWithEnrollment | null>(null);
  const [bulkEnrollTraining, setBulkEnrollTraining] = useState<TrainingWithEnrollment | null>(null);
  const [certTraining, setCertTraining] = useState<TrainingWithEnrollment | null>(null);
  const [editTraining, setEditTraining] = useState<Training | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>("all");

  useEffect(() => {
    if (isAdmin && searchParams.get("action") === "new") {
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("action");
      setSearchParams(next, { replace: true });
    }
  }, [isAdmin, searchParams, setSearchParams]);

  const enrolled = useMemo(() => trainings.filter((t) => t.enrollment), [trainings]);
  const inProgress = useMemo(
    () => enrolled.filter((t) => t.enrollment!.status !== "completed"),
    [enrolled],
  );
  const completed = useMemo(
    () => enrolled.filter((t) => t.enrollment!.status === "completed"),
    [enrolled],
  );

  const listActions = {
    isAdmin,
    onEnroll: (id: string) => enroll(id),
    onBulkEnroll: setBulkEnrollTraining,
    onContinue: setProgressTraining,
    onCertificate: setCertTraining,
    onEdit: (t: Training) => setEditTraining(t),
    onDelete: (t: Training) => {
      if (confirm(`Excluir o curso "${t.title}"?`)) deleteTraining(t.id);
    },
  };

  return (
    <AppLayout>
      <Suspense fallback={<div className="p-8"><Skeleton className="h-96 w-full" /></div>}>
        <div className="space-y-6 animate-fade-in">
          <TreinamentosHeader
            isAdmin={isAdmin}
            createOpen={createOpen}
            setCreateOpen={setCreateOpen}
            upsertTraining={upsertTraining}
          />

          <TreinamentosKpis loading={loading} stats={stats} />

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
                  <TabsTrigger value="trilhas" className="gap-1">
                    <Route className="h-3.5 w-3.5" /> Trilhas
                  </TabsTrigger>
                  <TabsTrigger value="ranking" className="gap-1">
                    <Trophy className="h-3.5 w-3.5" /> Ranking
                  </TabsTrigger>
                  <TabsTrigger value="analytics" className="gap-1">
                    <TrendingUp className="h-3.5 w-3.5" /> Analytics
                  </TabsTrigger>
                </TabsList>


                <TabsContent value="catalog" className="mt-4">
                  <CatalogTab
                    loading={loading}
                    trainings={trainings}
                    filter={catalogFilter}
                    setFilter={setCatalogFilter}
                    {...listActions}
                  />
                </TabsContent>

                <TabsContent value="my" className="mt-4">
                  <MyCoursesTab inProgress={inProgress} completed={completed} {...listActions} />
                </TabsContent>

                <TabsContent value="certs" className="mt-4">
                  <TrainingsList
                    list={completed}
                    emptyMsg="Conclua um curso para receber seu primeiro certificado!"
                    emptyIcon={Award}
                    {...listActions}
                  />
                </TabsContent>

                <TabsContent value="trilhas" className="mt-4">
                  <TrilhasTab trainings={trainings} />
                </TabsContent>

                <TabsContent value="ranking" className="mt-4">
                  <RankingAprendizagemTab />
                </TabsContent>


                <TabsContent value="analytics" className="mt-4">
                  <TreinamentosAnalyticsTab
                    loading={loading}
                    stats={stats}
                    trainings={trainings}
                    allEnrollments={allEnrollments}
                  />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        <TreinamentosDialogs
          progressTraining={progressTraining}
          setProgressTraining={setProgressTraining}
          bulkEnrollTraining={bulkEnrollTraining}
          setBulkEnrollTraining={setBulkEnrollTraining}
          certTraining={certTraining}
          setCertTraining={setCertTraining}
          editTraining={editTraining}
          setEditTraining={setEditTraining}
          learnerName={profile?.full_name ?? "Colaborador"}
          updateProgress={updateProgress}
          unenroll={unenroll}
          submitReview={submitReview}
          bulkEnroll={bulkEnroll}
          upsertTraining={upsertTraining}
        />
      </Suspense>
    </AppLayout>
  );
}
