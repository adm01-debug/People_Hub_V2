import { useState } from "react";
import { AlertTriangle, Pencil, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { READINESS_LABEL, RISK_LABEL, readinessVariant, severityVariant } from "./labels";
import type { SuccessionCandidate } from "@/hooks/useSuccession";

interface Props {
  candidates: SuccessionCandidate[];
  loading: boolean;
  canManage: boolean;
  error?: boolean;
  onRetry?: () => void;
  onAdd: () => void;
  onEdit: (candidate: SuccessionCandidate) => void;
  onDelete: (id: string) => void | Promise<boolean>;
}

/** Lista de sucessores mapeados para um cargo-chave. */
export function SuccessionCandidatesList({
  candidates,
  loading,
  canManage,
  error,
  onRetry,
  onAdd,
  onEdit,
  onDelete,
}: Props) {
  const [toDelete, setToDelete] = useState<SuccessionCandidate | null>(null);
  const [removing, setRemoving] = useState(false);

  const handleConfirmRemove = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!toDelete || removing) return;
    const target = toDelete;
    setRemoving(true);
    try {
      const ok = await onDelete(target.id);
      if (ok !== false) setToDelete(null);
    } catch {
      toast.error("Erro ao remover sucessor", {
        description: "Não foi possível remover o sucessor agora. Tente novamente.",
      });
    } finally {
      setRemoving(false);
    }
  };

  if (loading) return <Skeleton className="h-40 w-full" />;

  if (error) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Não foi possível carregar os sucessores"
        description="Verifique sua conexão e tente novamente. Nenhum dado foi alterado."
      >
        <Button variant="outline" onClick={onRetry}>
          Tentar novamente
        </Button>
      </EmptyState>
    );
  }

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
                    <Badge variant="outline">Posição: {c.position}</Badge>
                  </div>
                  {c.strengths && (
                    <p className="text-xs text-muted-foreground mt-2">
                      <span className="font-medium">Pontos fortes:</span> {c.strengths}
                    </p>
                  )}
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
                      onClick={() => setToDelete(c)}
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

      <AlertDialog
        open={toDelete !== null}
        onOpenChange={(open) => {
          if (!open && !removing) setToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover sucessor?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete ? `"${toDelete.userName}" deixará de ser mapeado como sucessor deste cargo.` : ""} Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removing}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className={cn(buttonVariants({ variant: "destructive" }))}
              disabled={removing}
              onClick={handleConfirmRemove}
            >
              {removing ? "Removendo…" : "Remover"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}