import { AlertTriangle, CheckCircle2, Clock, Target } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import type { PDIEmployeeMetrics } from "@/hooks/usePDIByEmployee";

interface Props {
  metrics: PDIEmployeeMetrics;
  employeeName: string;
}

/**
 * Aggregate PDI progress summary card. Uses semantic <dl> for metric
 * pairs so screen readers can navigate the figures, and a polite
 * status region announces overdue actions when present.
 */
export function PDIProgressSummary({ metrics, employeeName }: Props) {
  const {
    overallProgress,
    totalPlans,
    activePlans,
    completedPlans,
    doneActions,
    totalActions,
    pendingActions,
    overdueActions,
  } = metrics;

  return (
    <Card className="shadow-card">
      <CardContent className="p-6 space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" aria-hidden="true" />
              <span className="text-sm font-medium">Progresso geral (planos ativos)</span>
            </div>
            <span className="text-2xl font-bold tabular-nums">{overallProgress}%</span>
          </div>
          <Progress
            value={overallProgress}
            className="h-2"
            aria-label={`Progresso geral dos PDIs ativos de ${employeeName}: ${overallProgress}%`}
          />
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t">
          <Metric
            label="Planos"
            value={`${activePlans} ativos`}
            sub={`${totalPlans} no total · ${completedPlans} concluídos`}
            icon={<Target className="h-4 w-4 text-primary" aria-hidden="true" />}
          />
          <Metric
            label="Ações concluídas"
            value={`${doneActions}/${totalActions}`}
            sub={totalActions === 0 ? "Sem ações" : `${Math.round((doneActions / totalActions) * 100)}%`}
            icon={<CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />}
          />
          <Metric
            label="Ações pendentes"
            value={`${pendingActions}`}
            sub={pendingActions === 0 ? "Tudo em dia" : "A executar"}
            icon={<Clock className="h-4 w-4 text-warning" aria-hidden="true" />}
          />
          <Metric
            label="Atrasadas"
            value={`${overdueActions}`}
            sub={
              overdueActions > 0 ? (
                <Badge variant="destructive" className="mt-0.5 gap-1">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  Atenção
                </Badge>
              ) : (
                "Sem atrasos"
              )
            }
            icon={<AlertTriangle className="h-4 w-4 text-destructive" aria-hidden="true" />}
          />
        </dl>

        {overdueActions > 0 && (
          <div
            role="status"
            aria-live="polite"
            className="text-sm text-destructive flex items-center gap-2"
          >
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            {overdueActions} {overdueActions === 1 ? "ação atrasada" : "ações atrasadas"} neste colaborador.
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Metric({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: string;
  sub: React.ReactNode;
  icon: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <dt className="text-xs text-muted-foreground flex items-center gap-1.5">
        {icon}
        {label}
      </dt>
      <dd className="text-lg font-semibold tabular-nums">{value}</dd>
      <dd className="text-xs text-muted-foreground">{sub}</dd>
    </div>
  );
}
