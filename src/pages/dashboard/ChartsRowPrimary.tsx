import { MessageSquare, Target } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState as SharedEmptyState } from "@/components/ui/empty-state";
import { FeedbackTrendChart, TeamProgressChart } from "@/components/charts";
import type { FeedbackTrendPoint, ObjectiveProgressBar } from "@/hooks/useDashboard";

/**
 * Primeira linha de gráficos: tendência de feedbacks e progresso por objetivo.
 * Se `objectivesBars` estiver vazio, mostra CTA para /metas.
 */
export function ChartsRowPrimary({
  loading,
  feedbackTrend,
  objectivesBars,
}: {
  loading: boolean;
  feedbackTrend: FeedbackTrendPoint[];
  objectivesBars: ObjectiveProgressBar[];
}) {
  return (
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
          {loading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : (
            <FeedbackTrendChart data={feedbackTrend} />
          )}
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
            <SharedEmptyState
              icon={Target}
              title="Foco em Resultados"
              description="Nenhum objetivo cadastrado para este ciclo."
              cta="Estabelecer Metas"
              link="/metas"
              illustration="target"
            />
          ) : (
            <TeamProgressChart data={objectivesBars} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
