import { Calendar, GraduationCap, MessageSquare, Target, TrendingDown, TrendingUp } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { KpiCard } from "@/components/dashboard/KpiCard";
import type { DashboardKPIs } from "@/hooks/useDashboard";

/**
 * Grid dos 4 KPIs principais: objetivos, feedbacks/mês, 1:1s e treinamentos.
 * Componente puro — recebe `kpis` e `loading` do hook e não faz side-effects.
 */
export function KpiGrid({ loading, kpis }: { loading: boolean; kpis: DashboardKPIs }) {
  const trendDeltaPositive = kpis.feedbacksMonthDelta >= 0;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard
        loading={loading}
        icon={Target}
        label="Progresso de Objetivos"
        value={`${kpis.objectivesAvgProgress}%`}
        sub={
          <div className="flex flex-col gap-1 mt-1">
            <Progress value={kpis.objectivesAvgProgress} className="h-1" />
            <span>{kpis.objectivesCount} resultados-chave ativos</span>
          </div>
        }
        tone="primary"
      />
      <KpiCard
        loading={loading}
        icon={MessageSquare}
        label="Feedbacks no Mês"
        value={kpis.feedbacksMonth.toString()}
        sub={
          <span
            className={`flex items-center gap-1 ${
              trendDeltaPositive ? "text-success" : "text-destructive"
            }`}
          >
            {trendDeltaPositive ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <TrendingDown className="h-3 w-3" />
            )}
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
  );
}
