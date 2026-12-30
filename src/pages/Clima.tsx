import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BarChart3, Plus, TrendingUp, Users, ThumbsUp, Smile } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppLayout } from "@/components/layout";
import { ENPSTrendChart, EngagementPieChart } from "@/components/charts";
import { ChartsMountIndicator } from "@/components/charts/ChartsMountIndicator";
import { useClimateList, useClimateMutations, type Survey } from "@/hooks/useClimate";
import {
  SurveyForm,
  QuestionEditor,
  PillarsTab,
  SurveyResponseDialog,
  CommentsTab,
  ClimaMetricCard,
  SurveysTab,
  DimensionsTab,
  HeatmapTab,
  EngagementRiskTab,
  LeadershipScoreTab,
  OpinionChannelTab,
  ActionPlansTab,
  GroupComparisonTab,
  PulseSurveysTab,
} from "@/components/clima";

/**
 * Marca a montagem de um chart no contador do indicador. Renderiza apenas
 * `children` — o efeito roda uma única vez por instância.
 */
function ChartMountReporter({
  onMount,
  children,
}: {
  onMount: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    onMount();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <>{children}</>;
}

export function Clima() {
  const {
    loading,
    isAdmin,
    surveys,
    questions,
    metricsBySurvey,
    stats,
    enpsHistory,
    hasAnswered,
  } = useClimateList();
  const {
    createSurvey,
    updateSurvey,
    addQuestion,
    removeQuestion,
    setSurveyStatus,
    submitResponses,
    generatePulseOccurrence,
  } = useClimateMutations();

  const [createOpen, setCreateOpen] = useState(false);
  const [editingSurvey, setEditingSurvey] = useState<Survey | null>(null);
  const [editingSurveyMeta, setEditingSurveyMeta] = useState<Survey | null>(null);
  const [respondingSurvey, setRespondingSurvey] = useState<Survey | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (isAdmin && searchParams.get("action") === "new") {
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("action");
      setSearchParams(next, { replace: true });
    }
  }, [isAdmin, searchParams, setSearchParams]);

  const pieData = [
    { name: "Promotores (9-10)", value: stats.promoters, color: "hsl(var(--success))" },
    { name: "Neutros (7-8)", value: stats.neutrals, color: "hsl(var(--warning))" },
    { name: "Detratores (0-6)", value: stats.detractors, color: "hsl(var(--destructive))" },
  ];

  const totalProfiles = stats.totalAudience || 0;
  const previousLabel = stats.previousSurvey ? `"${stats.previousSurvey.name}"` : undefined;

  const EXPECTED_CHARTS = 2;
  const [chartsMounted, setChartsMounted] = useState(0);
  const reportChartMount = useCallback(() => {
    setChartsMounted((n) => Math.min(EXPECTED_CHARTS, n + 1));
  }, []);

  // Deep-link "Pilares" -> "Planos de ação" com pesquisa/fator pré-selecionados.
  const [planSeed, setPlanSeed] = useState<{ surveyId?: string; factorId?: string }>({});
  const [activeTab, setActiveTab] = useState("overview");
  const handleCreatePlan = useCallback((surveyId: string, factorId: string) => {
    setPlanSeed({ surveyId, factorId });
    setActiveTab("plans");
  }, []);

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-card p-6 rounded-2xl border shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-primary/10 text-primary">
              <BarChart3 className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Pesquisa de Clima</h1>
              <p className="text-muted-foreground">Acompanhe o engajamento e satisfação da equipe</p>
            </div>
          </div>
          {isAdmin && (
            <Button className="gradient-primary shadow-glow h-11 px-6 rounded-xl" onClick={() => setCreateOpen(true)}>
              <Plus className="h-5 w-5 mr-2" />
              Nova Pesquisa
            </Button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <ClimaMetricCard
            label="eNPS"
            value={stats.enps}
            icon={ThumbsUp}
            suffix=""
            delta={stats.deltas.enps}
            previousLabel={previousLabel}
          />
          <ClimaMetricCard
            label="Satisfação Geral"
            value={stats.satisfaction}
            icon={Smile}
            suffix="/5"
            delta={stats.deltas.satisfaction}
            previousLabel={previousLabel}
          />
          <ClimaMetricCard
            label="Taxa de Resposta"
            value={stats.responseRate}
            icon={TrendingUp}
            suffix="%"
            delta={stats.deltas.responseRate}
            previousLabel={previousLabel}
          />
          <ClimaMetricCard label="Respondentes" value={stats.totalRespondents} icon={Users} suffix="" />
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="surveys">Pesquisas</TabsTrigger>
            <TabsTrigger value="dimensions">Dimensões</TabsTrigger>
            <TabsTrigger value="pillars">Pilares</TabsTrigger>
            <TabsTrigger value="plans">Planos de ação</TabsTrigger>
            {isAdmin && <TabsTrigger value="pulse">Pesquisa contínua</TabsTrigger>}
            {isAdmin && <TabsTrigger value="heatmap">Mapa de calor</TabsTrigger>}
            {isAdmin && <TabsTrigger value="risk">Risco de engajamento</TabsTrigger>}
            {isAdmin && <TabsTrigger value="leadership">Liderança</TabsTrigger>}
            {isAdmin && <TabsTrigger value="groups">Comparacao de grupos</TabsTrigger>}
            {isAdmin && <TabsTrigger value="comments">Comentários</TabsTrigger>}
            {isAdmin && <TabsTrigger value="opinions">Opiniões</TabsTrigger>}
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
                  <ChartMountReporter onMount={reportChartMount}>
                    <ENPSTrendChart data={enpsHistory} />
                  </ChartMountReporter>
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
                  <ChartMountReporter onMount={reportChartMount}>
                    <EngagementPieChart data={pieData} />
                  </ChartMountReporter>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="surveys">
            <SurveysTab
              loading={loading}
              isAdmin={isAdmin}
              surveys={surveys}
              totalProfiles={totalProfiles}
              hasAnswered={hasAnswered}
              onRespond={setRespondingSurvey}
              onEditQuestions={setEditingSurvey}
              onEditSurvey={isAdmin ? setEditingSurveyMeta : undefined}
              onActivate={(id) => setSurveyStatus(id, "active")}
              onClose={(id) => setSurveyStatus(id, "closed")}
              onGenerateNext={isAdmin ? generatePulseOccurrence : undefined}
            />
          </TabsContent>

          <TabsContent value="pillars">
            <PillarsTab surveys={surveys} onCreatePlan={handleCreatePlan} />
          </TabsContent>

          <TabsContent value="plans">
            <ActionPlansTab
              surveys={surveys}
              initialSurveyId={planSeed.surveyId}
              initialFactorId={planSeed.factorId}
              onSeedConsumed={() => setPlanSeed({})}
            />
          </TabsContent>

          <TabsContent value="dimensions">
            <DimensionsTab surveys={surveys} metricsBySurvey={metricsBySurvey} />
          </TabsContent>

          {isAdmin && (
            <TabsContent value="heatmap">
              <HeatmapTab surveys={surveys} />
            </TabsContent>
          )}

          {isAdmin && (
            <>
            <TabsContent value="pulse">
              <PulseSurveysTab
                surveys={surveys}
                loading={loading}
                onGenerateNext={generatePulseOccurrence}
              />
            </TabsContent>

            <TabsContent value="groups">
              <GroupComparisonTab surveys={surveys} />
            </TabsContent>
            </>
          )}


          {isAdmin && (
            <TabsContent value="risk" className="space-y-4">
              <EngagementRiskTab />
            </TabsContent>
          )}

          {isAdmin && (
            <TabsContent value="leadership" className="space-y-4">
              <LeadershipScoreTab />
            </TabsContent>
          )}

          {isAdmin && (
            <TabsContent value="comments" className="space-y-4">
              <CommentsTab surveys={surveys} />
            </TabsContent>
          )}

          {isAdmin && (
            <TabsContent value="opinions" className="space-y-4">
              <OpinionChannelTab />
            </TabsContent>
          )}
        </Tabs>

        <ChartsMountIndicator
          expected={EXPECTED_CHARTS}
          mounted={chartsMounted}
          scope="clima:overview"
        />
      </div>

      <SurveyForm open={createOpen} onOpenChange={setCreateOpen} onSubmit={createSurvey} />

      <SurveyForm
        open={!!editingSurveyMeta}
        onOpenChange={(o) => !o && setEditingSurveyMeta(null)}
        survey={editingSurveyMeta}
        onSubmit={createSurvey}
        onUpdate={updateSurvey}
      />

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
