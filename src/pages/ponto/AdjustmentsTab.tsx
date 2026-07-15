import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NewAdjustmentDialog } from "@/components/ponto/NewAdjustmentDialog";
import { AdjustmentsList } from "@/components/ponto/AdjustmentsList";
import { AbsencesCard } from "@/components/ponto/AbsencesCard";
import type { TimeAdjustment } from "@/hooks/ponto/useTimeAdjustments";

export interface AdjustmentsTabProps {
  adjustments: TimeAdjustment[];
  loadingAdjustments: boolean;
}

export function AdjustmentsTab({ adjustments, loadingAdjustments }: AdjustmentsTabProps) {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle>Solicitar Ajuste</CardTitle>
            <CardDescription>
              Esqueceu de bater o ponto? Solicite a correção aqui.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground bg-muted/30 p-4 rounded-lg border border-dashed">
              Selecione o registro ou a data ausente para enviar uma justificativa ao seu gestor.
            </p>
            <NewAdjustmentDialog />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Minhas solicitações</CardTitle>
            <CardDescription>Status das suas solicitações de ajuste</CardDescription>
          </CardHeader>
          <CardContent>
            <AdjustmentsList adjustments={adjustments} isLoading={loadingAdjustments} />
          </CardContent>
        </Card>
      </div>
      <AbsencesCard />
    </div>
  );
}
