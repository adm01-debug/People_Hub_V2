import { useState } from "react";
import { Clock, Award, BookOpen, Users, GraduationCap } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { AppLayout } from "@/components/layout";
import { useTrainings, type TrainingWithEnrollment } from "@/hooks/useTrainings";
import { useAuth } from "@/hooks/useAuth";
import {
  TrainingForm,
  TrainingCard,
  EnrollmentProgressDialog,
  CertificateDialog,
} from "@/components/trainings";

export default function Treinamentos() {
  const { profile } = useAuth();
  const {
    trainings,
    loading,
    stats,
    isAdmin,
    enroll,
    updateProgress,
    unenroll,
    createTraining,
    deleteTraining,
  } = useTrainings();

  const [progressTraining, setProgressTraining] = useState<TrainingWithEnrollment | null>(null);
  const [certTraining, setCertTraining] = useState<TrainingWithEnrollment | null>(null);

  const enrolled = trainings.filter((t) => t.enrollment);
  const inProgress = enrolled.filter((t) => t.enrollment!.status !== "completed");
  const completed = enrolled.filter((t) => t.enrollment!.status === "completed");

  const statsCards = [
    { label: "Cursos Disponíveis", value: stats.totalCourses, icon: BookOpen },
    { label: "Horas de Conteúdo", value: stats.totalHours, icon: Clock },
    { label: "Colaboradores Ativos", value: stats.uniqueLearners, icon: Users },
    { label: "Certificados Emitidos", value: stats.certificates, icon: Award },
  ];

  const renderList = (list: TrainingWithEnrollment[], emptyMsg: string) => {
    if (list.length === 0) {
      return <EmptyState icon={GraduationCap} title="Nada por aqui" description={emptyMsg} />;
    }
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((t) => (
          <TrainingCard
            key={t.id}
            training={t}
            isAdmin={isAdmin}
            onEnroll={() => enroll(t.id)}
            onContinue={() => setProgressTraining(t)}
            onCertificate={() => setCertTraining(t)}
            onDelete={() => {
              if (confirm(`Excluir o curso "${t.title}"?`)) deleteTraining(t.id);
            }}
          />
        ))}
      </div>
    );
  };

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Treinamentos</h1>
            <p className="text-muted-foreground">Cursos e trilhas de aprendizado para desenvolvimento</p>
          </div>
          {isAdmin && <TrainingForm onCreate={createTraining} />}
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
            <CardDescription>Catálogo, seus cursos e certificados</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="catalog">
              <TabsList>
                <TabsTrigger value="catalog">Catálogo ({trainings.length})</TabsTrigger>
                <TabsTrigger value="my">Meus Cursos ({enrolled.length})</TabsTrigger>
                <TabsTrigger value="certs">Certificados ({completed.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="catalog" className="mt-4">
                {loading ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-48 w-full" />)}
                  </div>
                ) : (
                  renderList(trainings, "Nenhum curso disponível ainda.")
                )}
              </TabsContent>

              <TabsContent value="my" className="mt-4 space-y-6">
                <div>
                  <h3 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide">
                    Em andamento
                  </h3>
                  {renderList(inProgress, "Você não tem cursos em andamento. Matricule-se no catálogo!")}
                </div>
                {completed.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide">
                      Concluídos
                    </h3>
                    {renderList(completed, "")}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="certs" className="mt-4">
                {renderList(completed, "Conclua um curso para receber seu primeiro certificado!")}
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
      />
      <CertificateDialog
        training={certTraining}
        learnerName={profile?.full_name ?? "Colaborador"}
        open={!!certTraining}
        onOpenChange={(o) => !o && setCertTraining(null)}
      />
    </AppLayout>
  );
}
