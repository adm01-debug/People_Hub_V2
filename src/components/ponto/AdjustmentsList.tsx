import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, Clock, XCircle, ArrowRight } from "lucide-react";
import { adjustmentTypeLabel, type TimeAdjustment } from "@/hooks/ponto/useTimeAdjustments";

function fmtDT(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface Props {
  adjustments: TimeAdjustment[];
  isLoading: boolean;
}

function StatusBadge({ status }: { status: string }) {
  if (status === "approved")
    return (
      <Badge variant="outline" className="gap-1 bg-green-500/10 text-green-600 border-green-500/20">
        <CheckCircle2 className="w-3 h-3" /> Aprovado
      </Badge>
    );
  if (status === "rejected")
    return (
      <Badge variant="outline" className="gap-1 bg-destructive/10 text-destructive border-destructive/20">
        <XCircle className="w-3 h-3" /> Rejeitado
      </Badge>
    );
  return (
    <Badge variant="outline" className="gap-1 bg-amber-500/10 text-amber-600 border-amber-500/20">
      <Clock className="w-3 h-3" /> Pendente
    </Badge>
  );
}

export function AdjustmentsList({ adjustments, isLoading }: Props) {
  if (isLoading) {
    return (
      <div className="space-y-2" aria-busy="true">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  if (adjustments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <CheckCircle2 className="w-12 h-12 text-muted-foreground/30 mb-2" aria-hidden="true" />
        <p className="text-sm font-medium text-muted-foreground">Nenhuma solicitação registrada.</p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {adjustments.map((a) => {
        const when = new Date(a.requested_at).toLocaleString("pt-BR", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
        return (
          <li
            key={a.id}
            className="rounded-xl border p-4 space-y-2 hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold">{adjustmentTypeLabel(a.requested_type)}</p>
                <p className="text-xs text-muted-foreground">{when}</p>
              </div>
              <StatusBadge status={a.status} />
            </div>
            <p className="text-sm text-muted-foreground line-clamp-3">{a.reason}</p>
            {a.review_notes && (
              <p className="text-xs italic text-muted-foreground border-l-2 border-muted pl-2">
                Retorno do gestor: {a.review_notes}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
