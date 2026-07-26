import { Loader2, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { useCycleConfig } from "@/hooks/useCycleConfig";
import { EVALUATOR_TYPE_LABEL } from "@/hooks/evaluations.types";

interface CycleProgressPanelProps {
  cycleId: string;
}

/**
 * Painel de acompanhamento de preenchimento do ciclo, agregado por tipo de
 * avaliador. Visível apenas para admin/gestor — a RPC rejeita demais perfis,
 * e o hook não dispara a query nesse caso.
 */
export function CycleProgressPanel({ cycleId }: CycleProgressPanelProps) {
  const { progress, progressLoading, canSeeProgress } = useCycleConfig(cycleId);

  if (!canSeeProgress) return null;

  const total = progress.reduce((s, r) => s + r.total, 0);
  const submitted = progress.reduce((s, r) => s + r.submitted, 0);
  const overall = total > 0 ? Math.round((submitted / total) * 1000) / 10 : 0;

  return (
    <Card className="shadow-card">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Users className="h-4 w-4 text-primary" />
          Progresso de preenchimento
          {total > 0 && (
            <span className="ml-auto text-sm font-normal text-muted-foreground">
              {submitted}/{total} · {overall}%
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {progressLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : progress.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Nenhuma avaliação gerada"
            description="Gere a matriz de avaliadores para acompanhar o preenchimento."
          />
        ) : (
          progress.map((row) => (
            <div key={row.type} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{EVALUATOR_TYPE_LABEL[row.type]}</span>
                <span className="text-muted-foreground">
                  {row.submitted}/{row.total} enviadas · {row.completionPct}%
                </span>
              </div>
              <Progress value={row.completionPct} className="h-2" />
              <p className="text-xs text-muted-foreground">
                {row.inProgress} em andamento · {row.pending} não iniciadas
              </p>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
