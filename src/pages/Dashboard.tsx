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
  Users,
  CalendarClock,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { AppLayout } from "@/components/layout";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { EmptyState as SharedEmptyState } from "@/components/ui/empty-state";
import { KPISkeleton } from "@/components/ui/skeletons";
import { NativeSelect } from "@/components/ui/native-select";
import {
  FeedbackTrendChart,
  TeamProgressChart,
  PerformanceRadarChart,
  OneOnOneFrequencyChart,
} from "@/components/charts";
import { useDashboard } from "@/hooks/useDashboard";
import { PinnedShortcuts } from "@/components/dashboard/PinnedShortcuts";
import { formatDistanceToNow, format } from "date-fns";
import { ptBR } from "date-fns/locale";

const ACTIVITY_ICONS = {
  feedback: MessageSquare,
  kr_update: Target,
  one_on_one: Calendar,
  training: GraduationCap,
  evaluation: ClipboardCheck,
} as const;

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
      <div className="space-y-10 animate-fade-in pb-10">
        {/* Premium Header Section */}
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between border-b pb-8 border-border/40">
          <div className="space-y-1">
            <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground via-foreground/90 to-foreground/70 sm:text-5xl">
              Dashboard
            </h1>
            <p className="text-lg text-muted-foreground/80 font-medium">
              Acompanhe sua evolução e próximos passos.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" className="rounded-full px-6 hover:bg-primary-light hover:text-primary transition-all duration-300">
              Personalizar
            </Button>
            <Button className="rounded-full px-6 shadow-glow hover:scale-105 transition-transform duration-300">
              Novo Objetivo
            </Button>
          </div>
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

        {/* Premium KPI Grid - Bento Style */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            loading={loading}
            icon={Target}
            label="Objetivos"
            value={`${kpis.objectivesAvgProgress}%`}
            sub={`${kpis.objectivesCount} em andamento`}
            tone="primary"
          />
          <KpiCard
            loading={loading}
            icon={MessageSquare}
            label="Feedbacks"
            value={kpis.feedbacksMonth.toString()}
            sub={
              <span className={`flex items-center gap-1 font-medium ${trendDeltaPositive ? "text-success" : "text-destructive"}`}>
                {trendDeltaPositive ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                {Math.abs(kpis.feedbacksMonthDelta)} este mês
              </span>
            }
            tone="info"
          />
          <KpiCard
            loading={loading}
            icon={Calendar}
            label="1:1s Agendadas"
            value={kpis.oneOnOnesUpcoming.toString()}
            sub={`${kpis.oneOnOnesCompleted} concluídas`}
            tone="warning"
          />
          <KpiCard
            loading={loading}
            icon={GraduationCap}
            label="Treinamentos"
            value={kpis.trainingsInProgress.toString()}
            sub={`${kpis.trainingsCompleted} certificados`}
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

        {/* Premium Activities + Upcoming Section */}
        <div className="grid gap-8 lg:grid-cols-2">
          <Card className="shadow-card border-none bg-gradient-to-tr from-card via-card to-primary-light/10 rounded-[2.5rem] overflow-hidden">
            <CardHeader className="p-8 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-3 text-2xl font-black tracking-tight">
                    <div className="p-2.5 rounded-xl bg-primary/10">
                      <Activity className="h-6 w-6 text-primary" />
                    </div>
                    Atividades
                  </CardTitle>
                  <CardDescription className="text-base font-medium mt-1">O pulso da sua jornada</CardDescription>
                </div>
                <Button variant="ghost" className="rounded-full font-bold">Ver Tudo</Button>
              </div>
            </CardHeader>
            <CardContent className="p-8 pt-4 space-y-4">
              {loading ? (
                <SkeletonList />
              ) : activities.length === 0 ? (
                <EmptyState icon={Activity} message="Sem atividades recentes" />
              ) : (
                activities.slice(0, 4).map((a, index) => {
                  const Icon = ACTIVITY_ICONS[a.kind];
                  return (
                    <Link
                      key={a.id}
                      to={a.link}
                      className={`group flex items-center gap-5 p-5 rounded-3xl border border-transparent bg-white/50 hover:bg-white hover:border-primary/20 hover:shadow-xl hover:-translate-x-1 transition-all duration-300 animate-fade-in stagger-${index + 1}`}
                    >
                      <div className="p-3.5 rounded-2xl bg-primary-light group-hover:scale-110 transition-transform duration-500">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-base font-bold text-foreground/90 leading-tight truncate">{a.title}</p>
                        <p className="text-sm font-medium text-muted-foreground/70 truncate">{a.description}</p>
                      </div>
                      <span className="text-xs font-bold text-muted-foreground/60 bg-muted/30 px-3 py-1.5 rounded-full">
                        {formatDistanceToNow(new Date(a.at), { locale: ptBR, addSuffix: true })}
                      </span>
                    </Link>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card className="shadow-card border-none bg-gradient-to-tr from-card via-card to-warning-light/10 rounded-[2.5rem] overflow-hidden">
            <CardHeader className="p-8 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-3 text-2xl font-black tracking-tight">
                    <div className="p-2.5 rounded-xl bg-warning/10">
                      <BookOpen className="h-6 w-6 text-warning" />
                    </div>
                    Próximas Ações
                  </CardTitle>
                  <CardDescription className="text-base font-medium mt-1">O que requer sua atenção</CardDescription>
                </div>
                <Button variant="ghost" className="rounded-full font-bold">Agenda</Button>
              </div>
            </CardHeader>
            <CardContent className="p-8 pt-4 space-y-4">
              {loading ? (
                <SkeletonList />
              ) : upcoming.length === 0 ? (
                <EmptyState icon={BookOpen} message="Tudo em dia!" />
              ) : (
                upcoming.slice(0, 4).map((u, index) => {
                  const Icon = UPCOMING_ICONS[u.kind];
                  return (
                    <Link
                      key={u.id}
                      to={u.link}
                      className={`group flex items-center gap-5 p-5 rounded-3xl border border-transparent bg-white/50 hover:bg-white hover:border-warning/20 hover:shadow-xl hover:translate-x-1 transition-all duration-300 animate-fade-in stagger-${index + 1}`}
                    >
                      <div className="p-3.5 rounded-2xl bg-warning-light group-hover:scale-110 transition-transform duration-500">
                        <Icon className="h-5 w-5 text-warning" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-base font-bold text-foreground/90 leading-tight truncate">{u.title}</p>
                        <p className="text-sm font-medium text-muted-foreground/70 truncate">{u.description}</p>
                      </div>
                      {u.at && (
                        <span className="text-xs font-bold text-warning-foreground bg-warning-light px-3 py-1.5 rounded-full border border-warning/10">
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
    primary: { bg: "bg-primary-light", text: "text-primary" },
    success: { bg: "bg-success-light", text: "text-success" },
    warning: { bg: "bg-warning-light", text: "text-warning" },
    info: { bg: "bg-info-light", text: "text-info" },
  };
  const t = toneMap[tone];
  return (
    <Card
      ref={ref}
      role="article"
      aria-label={`${label}: ${value}`}
      className="group relative overflow-hidden shadow-card border-border/50 hover:shadow-xl hover:-translate-y-1 transition-all duration-500 rounded-3xl"
    >
      <CardContent className="p-7">
        {loading ? (
          <KPISkeleton className="border-0 shadow-none p-0" />
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <div className={`p-3 rounded-2xl ${t.bg} group-hover:scale-110 transition-transform duration-500`}>
                <Icon className={`h-6 w-6 ${t.text}`} />
              </div>
              <div className="h-10 w-10 rounded-full bg-muted/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-4xl font-black tracking-tighter text-foreground/90">{value}</p>
              <p className="text-sm font-semibold text-muted-foreground/80 uppercase tracking-wider">{label}</p>
            </div>
            <div className="mt-4 pt-4 border-t border-border/30">
              <div className="text-sm font-medium">{sub}</div>
            </div>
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

function SkeletonList() {
  return (
    <>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-3 rounded-lg border">
          <Skeleton className="h-8 w-8 rounded-md" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </>
  );
}

interface FeatureCardItem {
  id: string;
  title: string;
  description: string;
  at: string | null;
  link: string;
}

interface FeatureCardProps {
  loading: boolean;
  icon: React.ComponentType<{ className?: string }>;
  tone: "primary" | "success" | "warning" | "info";
  title: string;
  subtitle?: string;
  href: string;
  primaryStat: { label: string; value: number };
  secondaryStat: { label: string; value: number };
  items: FeatureCardItem[];
  emptyMessage: string;
}

/**
 * FeatureCard — destaque no topo do Dashboard para uma área (Treinamentos/Agenda).
 * Mostra dois stats agregados + os 3 próximos itens, e um CTA para abrir a página completa.
 */
function FeatureCard({
  loading,
  icon: Icon,
  tone,
  title,
  subtitle,
  href,
  primaryStat,
  secondaryStat,
  items,
  emptyMessage,
}: FeatureCardProps) {
  const toneMap = {
    primary: { bg: "bg-primary-light", text: "text-primary" },
    success: { bg: "bg-success-light", text: "text-success" },
    warning: { bg: "bg-warning-light", text: "text-warning" },
    info: { bg: "bg-info-light", text: "text-info" },
  };
  const t = toneMap[tone];

  return (
    <Card className="group overflow-hidden border-border/40 shadow-card hover:shadow-2xl transition-all duration-500 rounded-[2rem] bg-gradient-to-b from-card to-muted/20">
      <CardHeader className="pb-4 pt-7 px-7">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className={`p-3.5 rounded-2xl ${t.bg} shadow-sm group-hover:rotate-6 transition-transform duration-500`}>
              <Icon className={`h-6 w-6 ${t.text}`} />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-xl font-bold tracking-tight">{title}</CardTitle>
              {subtitle && (
                <CardDescription className="text-sm font-medium text-muted-foreground/70 truncate">
                  {subtitle}
                </CardDescription>
              )}
            </div>
          </div>
          <Button variant="secondary" size="sm" asChild className="rounded-full px-5 font-semibold hover:bg-primary hover:text-white transition-all duration-300">
            <Link to={href}>
              Explorar
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 px-7 pb-7">
        {/* Stats Section with Glass Effect */}
        <div className="grid grid-cols-2 gap-4">
          <div className="group/stat rounded-2xl border border-border/40 bg-white/40 backdrop-blur-sm p-4 hover:bg-white/80 transition-all duration-300">
            {loading ? (
              <Skeleton className="h-8 w-14" />
            ) : (
              <p className="text-3xl font-black tracking-tighter text-foreground group-hover/stat:scale-105 transition-transform duration-300">
                {primaryStat.value}
              </p>
            )}
            <p className="text-[0.7rem] font-bold text-muted-foreground uppercase tracking-widest mt-1 opacity-70">
              {primaryStat.label}
            </p>
          </div>
          <div className="group/stat rounded-2xl border border-border/40 bg-white/40 backdrop-blur-sm p-4 hover:bg-white/80 transition-all duration-300">
            {loading ? (
              <Skeleton className="h-8 w-14" />
            ) : (
              <p className="text-3xl font-black tracking-tighter text-foreground group-hover/stat:scale-105 transition-transform duration-300">
                {secondaryStat.value}
              </p>
            )}
            <p className="text-[0.7rem] font-bold text-muted-foreground uppercase tracking-widest mt-1 opacity-70">
              {secondaryStat.label}
            </p>
          </div>
        </div>

        {/* Próximos itens */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Próximos
          </p>
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <p className="text-sm text-muted-foreground py-2">{emptyMessage}</p>
          ) : (
            items.map((item) => (
              <Link
                key={item.id}
                to={item.link}
                className="flex items-start gap-2 rounded-md px-2 py-1.5 hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{item.description}</p>
                </div>
                {item.at && (
                  <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
                    {format(new Date(item.at), "dd/MM HH:mm", { locale: ptBR })}
                  </span>
                )}
              </Link>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
