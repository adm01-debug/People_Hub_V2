import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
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
  loadError?: string | null;
  onRetry?: () => void;
}

export function HistoryTab({
  entries,
  loadingEntries,
  adjustments,
  loadError,
  onRetry,
}: HistoryTabProps) {
  return (
    <div className="space-y-8">
      {loadError && (
        <Alert variant="destructive" role="alert">
          <AlertTitle>Não foi possível carregar o histórico</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-3">
            <span>{loadError}</span>
            {onRetry && (
              <Button size="sm" variant="outline" onClick={onRetry}>
                Tentar de novo
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}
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
