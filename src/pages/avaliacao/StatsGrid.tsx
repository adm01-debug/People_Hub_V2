import { AlertCircle, BarChart3, CheckCircle2, Clock } from "lucide-react";
import { KpiCard } from "@/components/dashboard/KpiCard";

interface Props {
  loading: boolean;
  stats: { pending: number; completed: number; avgReceived: string; overdue: number };
}

export function StatsGrid({ loading, stats }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard loading={loading} icon={Clock} label="Pendentes" value={stats.pending.toString()} sub="Para você responder" tone="warning" />
      <KpiCard loading={loading} icon={CheckCircle2} label="Concluídas" value={stats.completed.toString()} sub="Você já enviou" tone="success" />
      <KpiCard loading={loading} icon={BarChart3} label="Score Médio" value={stats.avgReceived} sub="Baseado em recebidas" tone="primary" />
      <KpiCard loading={loading} icon={AlertCircle} label="Atrasadas" value={stats.overdue.toString()} sub="Prazo expirado" tone="warning" />
    </div>
  );
}
