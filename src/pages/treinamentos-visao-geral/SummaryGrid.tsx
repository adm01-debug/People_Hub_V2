import { AlertTriangle, CalendarClock, GraduationCap, Play } from "lucide-react";
import { SummaryCard } from "./SummaryCard";

export function SummaryGrid({
  totalCourses,
  myInProgress,
  myAlertsCount,
  totalOrgAlerts,
}: {
  totalCourses: number;
  myInProgress: number;
  myAlertsCount: number;
  totalOrgAlerts: number;
}) {
  return (
    <div className="grid gap-4 md:grid-cols-4">
      <SummaryCard label="Cursos disponíveis" value={totalCourses} icon={GraduationCap} tone="primary" />
      <SummaryCard label="Minhas matrículas ativas" value={myInProgress} icon={Play} tone="primary" />
      <SummaryCard
        label="Meus alertas de prazo"
        value={myAlertsCount}
        icon={AlertTriangle}
        tone={myAlertsCount > 0 ? "destructive" : "muted"}
      />
      <SummaryCard
        label="Alertas na organização"
        value={totalOrgAlerts}
        icon={CalendarClock}
        tone={totalOrgAlerts > 0 ? "warning" : "muted"}
      />
    </div>
  );
}
