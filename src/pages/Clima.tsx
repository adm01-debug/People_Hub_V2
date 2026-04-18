import { useState } from "react";
import {
  BarChart3,
  Plus,
  TrendingUp,
  Users,
  ThumbsUp,
  Smile,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppLayout } from "@/components/layout";
import { ENPSTrendChart, EngagementPieChart } from "@/components/charts";
import { useClimate, type Survey, type SurveyStatus } from "@/hooks/useClimate";
import { SurveyForm, QuestionEditor, SurveyResponseDialog, SurveyCard } from "@/components/clima";

export default function Clima() {
  const {
    loading,
    isAdmin,
    surveys,
    questions,
    stats,
    enpsHistory,
    hasAnswered,
    createSurvey,
    addQuestion,
    removeQuestion,
    setSurveyStatus,
    submitResponses,
  } = useClimate();

  const [createOpen, setCreateOpen] = useState(false);
  const [editingSurvey, setEditingSurvey] = useState<Survey | null>(null);
  const [respondingSurvey, setRespondingSurvey] = useState<Survey | null>(null);
  const [statusFilter, setStatusFilter] = useState<SurveyStatus | "all">("all");

  const filteredSurveys = statusFilter === "all" ? surveys : surveys.filter((s) => s.status === statusFilter);

  const pieData = [
    { name: "Promotores (9-10)", value: stats.promoters, color: "hsl(var(--success))" },
    { name: "Neutros (7-8)", value: stats.neutrals, color: "hsl(var(--warning))" },
    { name: "Detratores (0-6)", value: stats.detractors, color: "hsl(var(--destructive))" },
  ];

  const totalProfiles = stats.activeSurvey
    ? Math.max(stats.activeSurvey.respondent_count, Math.round((stats.totalRespondents * 100) / Math.max(stats.responseRate, 1)))
    : 0;

  // Average per survey (dimension proxy: each survey scale avg)
  const dimensions = surveys
    .filter((s) => s.status !== "draft" && s.question_count > 0)
    .map((s) => {
      const sQs = questions.filter((q) => q.survey_id === s.id && q.type === "scale");
      // Compute via passing through stats — simplified: use survey.respondent_count and overall satisfaction
      return {
        name: s.name,
        score: s.respondent_count > 0 ? Math.min(100, Math.round((stats.satisfaction / 5) * 100)) : 0,
      };
    })
    .slice(0, 6);

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Pesquisa de Clima</h1>
            <p className="text-muted-foreground">Acompanhe o engajamento e satisfação da equipe</p>
          </div>
          {isAdmin && (
            <Button className="gradient-primary shadow-glow" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Nova Pesquisa
            </Button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <MetricCard label="eNPS" value={stats.enps} icon={ThumbsUp} suffix="" />
          <MetricCard label="Satisfação Geral" value={stats.satisfaction} icon={Smile} suffix="/5" />
          <MetricCard label="Taxa de Resposta" value={stats.responseRate} icon={TrendingUp} suffix="%" />
          <MetricCard label="Respondentes" value={stats.totalRespondents} icon={Users} suffix="" />
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="surveys">Pesquisas</TabsTrigger>
            <TabsTrigger value="dimensions">Dimensões</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-primary" />
                    Evolução do eNPS
                  </CardTitle>
                  <CardDescription>Histórico real das pesquisas realizadas</CardDescription>
                </CardHeader>
                <CardContent>
                  <ENPSTrendChart data={enpsHistory} />
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-primary" />
                    Distribuição eNPS (pesquisa ativa)
                  </CardTitle>
                  <CardDescription>Promotores, neutros e detratores</CardDescription>
                </CardHeader>
                <CardContent>
                  <EngagementPieChart data={pieData} />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="surveys" className="space-y-4">
            <div className="flex gap-2 flex-wrap">
              {(["all", "draft", "active", "closed"] as const).map((s) => (
                <Button
                  key={s}
                  variant={statusFilter === s ? "default" : "outline"}
                  size="sm"
                  onClick={() => setStatusFilter(s)}
                >
                  {s === "all" ? "Todas" : s === "draft" ? "Rascunhos" : s === "active" ? "Ativas" : "Encerradas"}
                </Button>
              ))}
            </div>

            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : filteredSurveys.length === 0 ? (
              <Card className="shadow-card">
                <CardContent className="py-12 text-center text-muted-foreground">
                  <BarChart3 className="h-10 w-10 mx-auto mb-3 opacity-50" />
                  <p className="font-medium">Nenhuma pesquisa encontrada</p>
                  <p className="text-sm mt-1">
                    {isAdmin ? "Crie a primeira pesquisa de clima." : "Aguarde o RH lançar a próxima pesquisa."}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {filteredSurveys.map((s) => (
                  <SurveyCard
                    key={s.id}
                    survey={s}
                    isAdmin={isAdmin}
                    totalProfiles={totalProfiles || s.respondent_count}
                    alreadyAnswered={hasAnswered(s.id)}
                    onRespond={() => setRespondingSurvey(s)}
                    onEditQuestions={() => setEditingSurvey(s)}
                    onActivate={() => setSurveyStatus(s.id, "active")}
                    onClose={() => setSurveyStatus(s.id, "closed")}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="dimensions" className="space-y-4">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>Pontuação por pesquisa</CardTitle>
                <CardDescription>Satisfação média (escala 1-5 normalizada para 0-100)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {dimensions.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">
                    Nenhuma pesquisa com perguntas de escala respondida.
                  </p>
                ) : (
                  dimensions.map((dim) => (
                    <div key={dim.name} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{dim.name}</span>
                        <span className="text-sm font-semibold text-primary">{dim.score}</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                        <div className="h-full bg-primary" style={{ width: `${dim.score}%` }} />
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <SurveyForm open={createOpen} onOpenChange={setCreateOpen} onSubmit={createSurvey} />

      {editingSurvey && (
        <QuestionEditor
          open={!!editingSurvey}
          onOpenChange={(o) => !o && setEditingSurvey(null)}
          surveyId={editingSurvey.id}
          surveyName={editingSurvey.name}
          questions={questions}
          onAdd={addQuestion}
          onRemove={removeQuestion}
        />
      )}

      <SurveyResponseDialog
        open={!!respondingSurvey}
        onOpenChange={(o) => !o && setRespondingSurvey(null)}
        survey={respondingSurvey}
        questions={questions}
        onSubmit={submitResponses}
      />
    </AppLayout>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
  suffix,
}: {
  label: string;
  value: number;
  icon: any;
  suffix: string;
}) {
  return (
    <Card className="shadow-card">
      <CardContent className="p-4 flex items-center gap-4">
        <div className="p-2 rounded-lg bg-primary-light">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div>
          <p className="text-2xl font-bold">
            {value}
            <span className="text-sm font-normal text-muted-foreground">{suffix}</span>
          </p>
          <p className="text-sm text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
