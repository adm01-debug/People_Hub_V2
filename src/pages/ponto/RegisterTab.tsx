import { PunchCard } from "./PunchCard";
import { TodayStatusCard } from "./TodayStatusCard";
import { RecentEventsCard } from "./RecentEventsCard";
import type { UseGeolocationResult } from "@/hooks/useGeolocation";
import type { PontoActionType, PontoStatus, TimeEntry } from "@/hooks/ponto/usePonto";

export interface RegisterTabProps {
  status: PontoStatus;
  geo: UseGeolocationResult;
  onAction: (type: PontoActionType) => void;
  workedMin: number;
  entries: TimeEntry[];
  loadingEntries: boolean;
  lastEntry: { type: string; time: string } | null;
}

export function RegisterTab({
  status,
  geo,
  onAction,
  workedMin,
  entries,
  loadingEntries,
  lastEntry,
}: RegisterTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <PunchCard status={status} geo={geo} onAction={onAction} />
      <div className="space-y-6">
        <TodayStatusCard workedMin={workedMin} />
        <RecentEventsCard entries={entries} loading={loadingEntries} lastEntry={lastEntry} />
      </div>
    </div>
  );
}
