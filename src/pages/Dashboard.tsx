import { Activity, AlertCircle, CalendarClock, GraduationCap, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AppLayout } from "@/components/layout";
import { PinnedShortcuts } from "@/components/dashboard/PinnedShortcuts";
import { EvolutionCard } from "@/components/dashboard/EvolutionCard";
import { FeatureCard } from "@/components/dashboard/FeatureCard";
import { HeadcountWidget } from "@/components/dashboard/HeadcountWidget";
import { useDashboard } from "@/hooks/useDashboard";
import { useFeatureFlag } from "@/hooks/useFeatureFlag";
import { DashboardHeader } from "./dashboard/DashboardHeader";
import { KpiGrid } from "./dashboard/KpiGrid";
import { SentimentScoreCards } from "./dashboard/SentimentScoreCards";
import { ChartsRowPrimary } from "./dashboard/ChartsRowPrimary";
import { ChartsRowSecondary } from "./dashboard/ChartsRowSecondary";
import { ActivitiesAndUpcoming } from "./dashboard/ActivitiesAndUpcoming";

/**
 * Página `/` (Dashboard) — orquestrador enxuto.
 *
 * Toda a UI foi extraída para `./dashboard/*`:
 * - `DashboardHeader` — cabeçalho com pulso animado.
 * - `KpiGrid` — 4 KPIs (objetivos, feedbacks/mês, 1:1s, treinamentos).
 * - `SentimentScoreCards` — eNPS + score médio de avaliações.
 * - `ChartsRowPrimary` — tendência de feedbacks + progresso por objetivo.
 * - `ChartsRowSecondary` — frequência de 1:1s + radar de competências.
 * - `ActivitiesAndUpcoming` — atividades recentes + próximas ações.
 *
 * Este arquivo apenas consome `useDashboard()` e distribui os dados para as
 * seções, mantendo o wiring de EvolutionCard + PinnedShortcuts + FeatureCards
 * inline pois dependem de composição específica de layout.
 */
export function Dashboard() {
  const {
    loading,
    mainError,
    reloadMain,
    kpis,
    feedbackTrend,
    oneOnOneFreq,
    competencies,
    competenciesError,
    competenciesLoading,
    competenciesPeriod,
    setCompetenciesPeriod,
    reloadCompetencies,
    objectivesBars,
    activities,
    upcoming,
  } = useDashboard();
  const newDashboardV2 = useFeatureFlag("new-dashboard-v2");

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
        <DashboardHeader />

        {/* Linha de destaque: evolução + shortcuts fixados */}
        <div className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-8 lg:col-span-8">
            <EvolutionCard loading={loading} />
          </div>
          <div className="md:col-span-4 lg:col-span-4 flex flex-col gap-4">
            <div className="bg-muted/30 p-5 rounded-2xl border border-dashed border-border/60 flex-1 flex flex-col justify-center hover:bg-muted/40 transition-colors group/shortcuts">
              <h3 className="text-overline font-bold uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2">
                <Activity className="h-3 w-3 group-hover/shortcuts:animate-pulse" />
                Acesso Rápido
              </h3>
              <PinnedShortcuts />
            </div>
          </div>
        </div>

        {/* Feature cards — Treinamentos e Agenda */}
        <section
          aria-label="Atalhos de Treinamentos e Agenda"
          className="grid gap-4 md:grid-cols-2"
        >
          <FeatureCard
            loading={loading}
            icon={GraduationCap}
            tone="success"
            title="Treinamentos"
            href="/treinamentos"
            primaryStat={{ label: "em andamento", value: kpis.trainingsInProgress }}
            secondaryStat={{ label: "concluídos", value: kpis.trainingsCompleted }}
            items={activities
              .filter((a) => a.kind === "training")
              .slice(0, 3)
              .map((a) => ({
                id: a.id,
                title: a.title,
                description: "Treinamento Interno",
                at: a.at,
                link: a.link,
              }))}
            emptyMessage="Nenhum treinamento ativo."
          />
          <FeatureCard
            loading={loading}
            icon={CalendarClock}
            tone="warning"
            title="Agenda"
            subtitle="Próximos 1:1s e prazos"
            href="/agenda"
            primaryStat={{ label: "1:1s agendados", value: kpis.oneOnOnesUpcoming }}
            secondaryStat={{ label: "1:1s realizados", value: kpis.oneOnOnesCompleted }}
            items={upcoming.slice(0, 3).map((u) => ({
              id: u.id,
              title: u.title,
              description: u.description,
              at: u.at,
              link: u.link,
            }))}
            emptyMessage="Nenhum compromisso próximo."
          />
        </section>

        {mainError && (
          <Alert
            variant="destructive"
            role="alert"
            aria-live="polite"
            className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
          >
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <div className="space-y-1">
                <AlertTitle>Não conseguimos carregar os indicadores do painel</AlertTitle>
                <AlertDescription>
                  Tivemos um problema ao buscar os dados do seu painel. Verifique sua conexão e
                  tente novamente.
                </AlertDescription>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => reloadMain()}
              disabled={loading}
              className="self-start gap-2 sm:self-center"
              aria-label="Tentar carregar os indicadores do painel novamente"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Tentar de novo
            </Button>
          </Alert>
        )}

        <KpiGrid loading={loading} kpis={kpis} />
        {/* `new-dashboard-v2` (feature flag): headcount por departamento no layout novo;
            fora do roll-out a seção continua na posição original. */}
        {!newDashboardV2 && <HeadcountWidget />}
        <SentimentScoreCards loading={loading} kpis={kpis} />
        <ChartsRowPrimary
          loading={loading}
          feedbackTrend={feedbackTrend}
          objectivesBars={objectivesBars}
        />
        {newDashboardV2 && <HeadcountWidget />}
        <ChartsRowSecondary
          loading={loading}
          oneOnOneFreq={oneOnOneFreq}
          competencies={competencies}
          competenciesError={competenciesError}
          competenciesLoading={competenciesLoading}
          competenciesPeriod={competenciesPeriod}
          setCompetenciesPeriod={setCompetenciesPeriod}
          reloadCompetencies={reloadCompetencies}
        />
        <ActivitiesAndUpcoming loading={loading} activities={activities} upcoming={upcoming} />
      </div>
    </AppLayout>
  );
}
