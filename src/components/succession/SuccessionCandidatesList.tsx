import { Pencil, Trash2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { READINESS_LABEL, RISK_LABEL, readinessVariant, severityVariant } from "./labels";
import type { SuccessionCandidate } from "@/hooks/useSuccession";

interface Props {
  candidates: SuccessionCandidate[];
  loading: boolean;
  canManage: boolean;
  onAdd: () => void;
  onEdit: (candidate: SuccessionCandidate) => void;
  onDelete: (id: string) => void;
}

/** Lista de sucessores mapeados para um cargo-chave. */
export function SuccessionCandidatesList({
  candidates,
  loading,
  canManage,
  onAdd,
  onEdit,
  onDelete,
}: Props) {
  if (loading) return <Skeleton className="h-40 w-full" />;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Sucessores ({candidates.length})</h3>
        {canManage && (
          <Button size="sm" variant="outline" onClick={onAdd}>
            <UserPlus className="h-4 w-4 mr-2" />
            Adicionar
          </Button>
        )}
      </div>

      {candidates.length === 0 ? (
        <EmptyState
          icon={UserPlus}
          title="Nenhum sucessor mapeado"
          description="Adicione candidatos e classifique sua prontidão para assumir o cargo."
        />
      ) : (
        <div className="space-y-2">
          {candidates.map((c) => (
            <Card key={c.id}>
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{c.userName}</p>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    <Badge variant={readinessVariant(c.readiness)}>
                      {READINESS_LABEL[c.readiness]}
                    </Badge>
                    <Badge variant={severityVariant(c.risk_of_loss)}>
                      Risco de perda: {RISK_LABEL[c.risk_of_loss]}
                    </Badge>
                    <Badge variant="outline">
                      Impacto: {RISK_LABEL[c.impact_of_loss]}
                    </Badge>
                  </div>
                  {c.gaps && (
                    <p className="text-xs text-muted-foreground mt-2">
                      <span className="font-medium">Lacunas:</span> {c.gaps}
                    </p>
                  )}
                </div>
                {canManage && (
                  <div className="flex gap-1 shrink-0">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Editar ${c.userName}`}
                      onClick={() => onEdit(c)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Remover ${c.userName}`}
                      onClick={() => onDelete(c.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
