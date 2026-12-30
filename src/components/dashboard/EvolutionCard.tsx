import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Award, ChevronRight, TrendingUp, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useCareerProgress } from "@/hooks/useCareerProgress";

// EvolutionCardProps removed as it's now internal

export function EvolutionCard({ loading: externalLoading }: { loading?: boolean }) {
  const {
    currentLevel,
    nextLevel,
    progress,
    daysInLevel,
    requirementsCompleted,
    requirementsTotal,
    trackName,
    hasData,
    loading: internalLoading
  } = useCareerProgress();

  const loading = externalLoading || internalLoading;
  if (loading) {
    return (
      <Card className="shadow-card overflow-hidden">
        <CardHeader className="pb-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-32 mt-1" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-4 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-card overflow-hidden border-primary/20 bg-gradient-to-br from-card via-card to-primary/5 animated-border group/evolution">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Evolução Profissional
            </CardTitle>
            <CardDescription>
              {hasData ? `Trilha: ${trackName}` : "Trilha de carreira ainda não definida"}
            </CardDescription>
          </div>
          <div className="p-2 rounded-full bg-primary/10 text-primary group-hover/evolution:scale-110 group-hover/evolution:rotate-12 transition-transform duration-300">
            <Star className="h-5 w-5 fill-primary/20 group-hover/evolution:fill-primary/40 transition-colors" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {!hasData ? (
          <EmptyState
            icon={Award}
            title="Nenhum progresso registrado"
            description="Seu degrau na trilha de carreira ainda não foi atribuído pelo RH."
            cta="Ver Plano de Carreira"
            link="/plano-carreira"
          />
        ) : (
          <>
            <div className="flex items-center justify-between gap-4">
              <div className="text-center flex-1 p-3 rounded-xl bg-background border shadow-sm group-hover/evolution:border-primary/30 transition-colors">
                <p className="text-overline uppercase tracking-wider text-muted-foreground font-bold">Atual</p>
                <p className="text-lg font-bold text-primary group-hover/evolution:scale-105 transition-transform">{currentLevel}</p>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
              <div className="text-center flex-1 p-3 rounded-xl bg-background border shadow-sm border-dashed">
                <p className="text-overline uppercase tracking-wider text-muted-foreground font-bold">Próximo</p>
                <p className="text-lg font-bold text-muted-foreground">{nextLevel || "Topo da trilha"}</p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">Progresso para o próximo nível</span>
                <span className="text-primary font-bold">{progress}%</span>
              </div>
              <Progress value={progress} className="h-3 rounded-full bg-primary/10" />
              <div className="flex justify-between items-center text-overline text-muted-foreground font-medium uppercase tracking-tighter">
                <span>Há {daysInLevel} dias neste degrau</span>
                <span className="flex items-center gap-1">
                  <Award className="h-3 w-3 text-warning fill-warning/20" />
                  {requirementsTotal > 0
                    ? `${requirementsCompleted}/${requirementsTotal} requisitos concluídos`
                    : "Sem requisitos definidos"}
                </span>
              </div>
            </div>
          </>
        )}

        <Button variant="outline" className="w-full group hover:border-primary/50 transition-colors" asChild>
          <Link to="/plano-carreira">
            Ver Plano de Carreira
            <ChevronRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
