import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PontoHistoryTable } from "@/components/ponto/PontoHistoryTable";
import { HoursBankCard } from "@/components/ponto/HoursBankCard";
import { CompensationRulesCard } from "@/components/ponto/CompensationRulesCard";
import { AnalyticsCard } from "@/components/ponto/AnalyticsCard";
import { AiInsightsCard } from "@/components/ponto/AiInsightsCard";
import { CltComplianceCard } from "@/components/ponto/CltComplianceCard";
import type { TimeEntry } from "@/hooks/ponto/usePonto";
import type { TimeAdjustment } from "@/hooks/ponto/useTimeAdjustments";

export interface HistoryTabProps {
  entries: TimeEntry[];
  loadingEntries: boolean;
  adjustments: TimeAdjustment[];
}

export function HistoryTab({ entries, loadingEntries, adjustments }: HistoryTabProps) {
  return (
    <div className="space-y-8">
      <HoursBankCard entries={entries} />
      <CompensationRulesCard entries={entries} />
      <AnalyticsCard entries={entries} />
      <AiInsightsCard entries={entries} />
      <CltComplianceCard entries={entries} />
      <Card>
        <CardHeader>
          <CardTitle>Histórico Detalhado</CardTitle>
          <CardDescription>
            Acompanhe seus registros mais recentes agrupados por dia.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PontoHistoryTable entries={entries} loading={loadingEntries} adjustments={adjustments} />
        </CardContent>
      </Card>
    </div>
  );
}
