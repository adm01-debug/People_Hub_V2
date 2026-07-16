import { BookOpen, Clock, Users, Award } from "lucide-react";
import { KpiCard } from "@/components/dashboard/KpiCard";
import type { useTrainingsList } from "@/hooks/useTrainings";

interface Props {
  loading: boolean;
  stats: ReturnType<typeof useTrainingsList>["stats"];
}

export function TreinamentosKpis({ loading, stats }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard
        loading={loading}
        icon={BookOpen}
        label="Cursos Disponíveis"
        value={stats.totalCourses.toString()}
        sub="No catálogo"
        tone="primary"
      />
      <KpiCard
        loading={loading}
        icon={Clock}
        label="Horas de Conteúdo"
        value={stats.totalHours.toString()}
        sub="Estimado total"
        tone="info"
      />
      <KpiCard
        loading={loading}
        icon={Users}
        label="Colaboradores Ativos"
        value={stats.uniqueLearners.toString()}
        sub="Participando"
        tone="success"
      />
      <KpiCard
        loading={loading}
        icon={Award}
        label="Certificados Emitidos"
        value={stats.certificates.toString()}
        sub="Conquistas"
        tone="warning"
      />
    </div>
  );
}
