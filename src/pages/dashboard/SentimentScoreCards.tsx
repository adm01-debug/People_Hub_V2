import { ArrowRight, Smile, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { DashboardKPIs } from "@/hooks/useDashboard";

/**
 * Dois cartões lado-a-lado: eNPS atual (Clima) e Score médio de avaliações.
 * Cada um com CTA "Ver" apontando para a página relevante.
 */
export function SentimentScoreCards({
  loading,
  kpis,
}: {
  loading: boolean;
  kpis: DashboardKPIs;
}) {
  return (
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
  );
}
