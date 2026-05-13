import * as React from "react";
import {
  Target,
  MessageSquare,
  Calendar,
  GraduationCap,
  TrendingUp,
  TrendingDown,
  Smile,
  Star,
  ArrowRight,
  Activity,
  ClipboardCheck,
  BookOpen,
  CalendarClock,
  AlertCircle,
  RefreshCw,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { AppLayout } from "@/components/layout";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { EmptyState as SharedEmptyState } from "@/components/ui/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { KPISkeleton } from "@/components/ui/skeletons";
import {
  FeedbackTrendChart,
  TeamProgressChart,
  PerformanceRadarChart,
  OneOnOneFrequencyChart,
} from "@/components/charts";
import { useDashboard } from "@/hooks/useDashboard";
import { PinnedShortcuts } from "@/components/dashboard/PinnedShortcuts";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { FeatureCard } from "@/components/dashboard/FeatureCard";
import { ActivityList } from "@/components/dashboard/ActivityList";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const UPCOMING_ICONS = {
  one_on_one: Calendar,
  evaluation: ClipboardCheck,
  kr_deadline: Target,
} as const;



export default function Dashboard() {
  const {
    loading,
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

  const trendDeltaPositive = kpis.feedbacksMonthDelta >= 0;

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Visão geral da sua jornada — dados em tempo real.
          </p>
        </div>

        {/* Pinned shortcuts (Cmd+K) */}
        <PinnedShortcuts />

        {/* === Destaque: Treinamentos & Agenda === */}
        <section aria-label="Atalhos de Treinamentos e Agenda" className="grid gap-4 md:grid-cols-2">
          <FeatureCard
            loading={loading}
            icon={GraduationCap}
            tone="success"
            title="Treinamentos"
            href="/treinamentos"
            primaryStat={{
              label: "em andamento",
              value: kpis.trainingsInProgress,
            }}
            secondaryStat={{
              label: "concluídos",
              value: kpis.trainingsCompleted,
            }}
            items={activities
              .filter((a) => a.kind === "training")
              .slice(0, 3)
              .map((a) => ({
                id: a.id,
                title: a.title,
                description: a.description,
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
            primaryStat={{
              label: "1:1s agendados",
              value: kpis.oneOnOnesUpcoming,
            }}
            secondaryStat={{
              label: "1:1s realizados",
              value: kpis.oneOnOnesCompleted,
            }}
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

        {/* KPI Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            loading={loading}
            icon={Target}
            label="Progresso de Objetivos"
            value={`${kpis.objectivesAvgProgress}%`}
            sub={`${kpis.objectivesCount} objetivos ativos`}
            tone="primary"
          />
          <KpiCard
            loading={loading}
            icon={MessageSquare}
            label="Feedbacks no Mês"
            value={kpis.feedbacksMonth.toString()}
            sub={
              <span className={`flex items-center gap-1 ${trendDeltaPositive ? "text-success" : "text-destructive"}`}>
                {trendDeltaPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                {Math.abs(kpis.feedbacksMonthDelta)} vs mês anterior
              </span>
            }
            tone="info"
          />
          <KpiCard
            loading={loading}
            icon={Calendar}
            label="1:1s"
            value={kpis.oneOnOnesUpcoming.toString()}
            sub={`${kpis.oneOnOnesCompleted} realizadas`}
            tone="warning"
          />
          <KpiCard
            loading={loading}
            icon={GraduationCap}
            label="Treinamentos"
            value={kpis.trainingsInProgress.toString()}
            sub={`${kpis.trainingsCompleted} concluídos`}
            tone="success"
          />
        </div>

        {/* eNPS + Score */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="shadow-card">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 rounded-lg bg-primary-light">
                <Smile className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">eNPS atual</p>
                {loading ? (
                  <Skeleton className="h-8 w-20 mt-1" />
                ) : kpis.enps === null ? (
                  <p className="text-sm text-muted-foreground mt-1">Sem pesquisa ativa</p>
                ) : (
                  <p className="text-3xl font-bold">{kpis.enps}</p>
                )}
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/clima">
                  Ver <ArrowRight className="h-4 w-4 ml-1" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 rounded-lg bg-warning-light">
                <Star className="h-6 w-6 text-warning" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">Score médio em avaliações</p>
                {loading ? (
                  <Skeleton className="h-8 w-20 mt-1" />
                ) : kpis.evaluationsAvgScore === null ? (
                  <p className="text-sm text-muted-foreground mt-1">Sem avaliações recebidas</p>
                ) : (
                  <p className="text-3xl font-bold">{kpis.evaluationsAvgScore.toFixed(1)}</p>
                )}
                {kpis.evaluationsPending > 0 && (
                  <Badge variant="secondary" className="mt-1">
                    {kpis.evaluationsPending} para responder
                  </Badge>
                )}
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/avaliacao">
                  Ver <ArrowRight className="h-4 w-4 ml-1" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Charts row 1 */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <MessageSquare className="h-5 w-5 text-primary" />
                Tendência de Feedbacks
              </CardTitle>
              <CardDescription>Últimos 6 meses por tipo</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? <Skeleton className="h-[300px] w-full" /> : <FeedbackTrendChart data={feedbackTrend} />}
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Target className="h-5 w-5 text-primary" />
                Progresso por Objetivo
              </CardTitle>
              <CardDescription>Seus objetivos do período</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-[300px] w-full" />
              ) : objectivesBars.length === 0 ? (
                <EmptyState icon={Target} message="Nenhum objetivo cadastrado" cta="Criar objetivo" link="/metas" />
              ) : (
                <TeamProgressChart data={objectivesBars} />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Charts row 2 */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Calendar className="h-5 w-5 text-primary" />
                Frequência de 1:1s
              </CardTitle>
              <CardDescription>Últimas 8 semanas</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? <Skeleton className="h-[260px] w-full" /> : <OneOnOneFrequencyChart data={oneOnOneFreq} />}
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Users className="h-5 w-5 text-primary" />


                    Competências
                  </CardTitle>
                  <CardDescription>
                    Média das suas avaliações recebidas
                    {competenciesPeriod !== "all"
                      ? ` — últimos ${competenciesPeriod} dias`
                      : " — todo o período"}
                  </CardDescription>
                </div>
                <div className="w-full sm:w-44">
                  <label htmlFor="competencies-period" className="sr-only">
                    Filtrar período do radar de competências
                  </label>
                  <NativeSelect
                    id="competencies-period"
                    aria-label="Filtrar período do radar de competências"
                    value={String(competenciesPeriod)}
                    onValueChange={(v) =>
                      setCompetenciesPeriod(
                        v === "all"
                          ? "all"
                          : (Number(v) as 30 | 90 | 180 | 365),
                      )
                    }
                    options={[
                      { value: "30", label: "Últimos 30 dias" },
                      { value: "90", label: "Últimos 90 dias" },
                      { value: "180", label: "Últimos 180 dias" },
                      { value: "365", label: "Último ano" },
                      { value: "all", label: "Todo o período" },
                    ]}
                    disabled={loading}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {loading || competenciesLoading ? (
                <Skeleton className="h-[300px] w-full" />
              ) : competenciesError ? (
                <Alert
                  variant="destructive"
                  role="alert"
                  aria-live="polite"
                  className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex gap-3">
                    <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <div className="space-y-1">
                      <AlertTitle>Não conseguimos carregar suas competências</AlertTitle>
                      <AlertDescription>
                        Tivemos um problema ao buscar as avaliações que alimentam o radar. Verifique sua conexão e tente novamente.
                      </AlertDescription>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => reloadCompetencies()}
                    disabled={competenciesLoading}
                    className="self-start gap-2 sm:self-center"
                    aria-label="Tentar carregar o radar de competências novamente"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${competenciesLoading ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                    Tentar novamente
                  </Button>
                </Alert>
              ) : competencies.length === 0 ? (
                <EmptyState icon={Users} message="Sem avaliações submetidas ainda" cta="Ir para avaliações" link="/avaliacao" />

              ) : (
                <PerformanceRadarChart data={competencies} />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Activities + Upcoming */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Activity className="h-5 w-5 text-primary" />
                Atividades recentes
              </CardTitle>
              <CardDescription>O que aconteceu por aqui</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <ActivityList loading={loading} activities={activities} />

            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <BookOpen className="h-5 w-5 text-primary" />
                Próximas ações
              </CardTitle>
              <CardDescription>O que precisa da sua atenção</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {loading ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-lg border">
                      <Skeleton className="h-8 w-8 rounded-md" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : upcoming.length === 0 ? (
                <EmptyState icon={BookOpen} message="Tudo em dia!" />
              ) : (
                upcoming.map((u) => {
                  const Icon = UPCOMING_ICONS[u.kind];
                  return (
                    <Link
                      key={u.id}
                      to={u.link}
                      aria-label={`${u.title}. ${u.description}`}
                      className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-muted/40 hover:border-primary/40 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      <div className="p-2 rounded-md bg-warning-light shrink-0">
                        <Icon className="h-4 w-4 text-warning" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{u.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{u.description}</p>
                      </div>
                      {u.at && (
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {format(new Date(u.at), "dd/MM HH:mm", { locale: ptBR })}
                        </span>
                      )}
                    </Link>
                  );
                })
              )}
            </CardContent>
          </Card>

        </div>
      </div>
    </AppLayout>
  );
}

interface KpiCardProps {
  loading: boolean;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub: React.ReactNode;
  tone: "primary" | "success" | "warning" | "info";
}

/**
 * KpiCard — wrapped in forwardRef so it can safely receive refs from
 * animation libs, tooltips, or future composition without triggering
 * "Function components cannot be given refs" warnings.
 */
const KpiCard = React.forwardRef<HTMLDivElement, KpiCardProps>(function KpiCard(
  { loading, icon: Icon, label, value, sub, tone },
  ref,
) {
  const toneMap = {
    primary: { bg: "bg-primary/10", text: "text-primary" },
    success: { bg: "bg-success/10", text: "text-success" },
    warning: { bg: "bg-warning/10", text: "text-warning" },
    info: { bg: "bg-info/10", text: "text-info" },
  };
  const t = toneMap[tone];
  return (
    <Card
      ref={ref}
      role="article"
      aria-label={`${label}: ${value}`}
      className="shadow-card hover:shadow-md transition-shadow"
    >
      <CardContent className="p-6">
        {loading ? (
          <KPISkeleton className="border-0 shadow-none p-0" />
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-xl ${t.bg}`}>
                <Icon className={`h-6 w-6 ${t.text}`} />
              </div>
            </div>
            <p className="text-2xl font-bold tracking-tight">{value}</p>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mt-1">{label}</p>
            <div className="text-xs text-muted-foreground mt-2">{sub}</div>
          </>
        )}
      </CardContent>
    </Card>
  );
});

function EmptyState({
  icon,
  message,
  cta,
  link,
}: {
  icon: React.ComponentType<{ className?: string }>;
  message: string;
  cta?: string;
  link?: string;
}) {
  return <SharedEmptyState icon={icon as any} title={message} cta={cta} link={link} className="py-10" />;
}

