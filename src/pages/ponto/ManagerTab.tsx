import { TeamAttendanceHeatmap } from "@/components/ponto/TeamAttendanceHeatmap";
import { ManagerAdjustmentsQueue } from "@/components/ponto/ManagerAdjustmentsQueue";
import { ManagerAbsencesQueue } from "@/components/ponto/ManagerAbsencesQueue";

export function ManagerTab() {
  return (
    <div className="space-y-8">
      <TeamAttendanceHeatmap />
      <ManagerAdjustmentsQueue />
      <ManagerAbsencesQueue />
    </div>
  );
}
