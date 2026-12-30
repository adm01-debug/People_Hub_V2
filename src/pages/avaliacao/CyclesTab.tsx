import { Calendar, ClipboardCheck, Pencil, Plus, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { CycleForm, GenerateEvaluationsDialog } from "@/components/evaluation";
import { CycleProgressPanel } from "@/components/evaluation/CycleProgressPanel";
import { useEvaluationMutations } from "@/hooks/useEvaluationMutations";
import { formatLocalDateBR } from "@/lib/dates";
import { statusBadge } from "./helpers";
import type { Cycle } from "@/hooks/evaluations.types";

type Mutations = ReturnType<typeof useEvaluationMutations>;

interface Props {
  loading: boolean;
  cycles: Cycle[];
  isAdmin: boolean;
  editingCycleId: string | null;
  generateCycleId: string | null;
  setEditingCycleId: (id: string | null) => void;
  setGenerateCycleId: (id: string | null) => void;
  upsertCycle: Mutations["upsertCycle"];
  deleteCycle: Mutations["deleteCycle"];
  bulkCreateEvaluations: Mutations["bulkCreateEvaluations"];
}

export function CyclesTab({
  loading,
  cycles,
  isAdmin,
  editingCycleId,
  generateCycleId,
  setEditingCycleId,
  setGenerateCycleId,
  upsertCycle,
  deleteCycle,
  bulkCreateEvaluations,
}: Props) {
  if (loading) return <Skeleton className="h-32 w-full" />;
  if (cycles.length === 0)
    return (
      <EmptyState
        icon={ClipboardCheck}
        title="Nenhum ciclo cadastrado"
        description="Os ciclos de avaliação aparecerão aqui."
      />
    );
  return (
    <>
      {cycles.map((c) => (
        <div key={c.id} className="space-y-3">
        <Card className="shadow-card hover:shadow-md transition-all hover:bg-muted/5">
          <CardContent className="p-4 flex items-center justify-between gap-4 flex-wrap">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold">{c.name}</h3>
                {statusBadge(c.status)}
                <Badge variant="outline" className="text-overline">
                  {c.cycle_kind}º
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {formatLocalDateBR(c.start_date)} — {formatLocalDateBR(c.end_date)}
              </p>
            </div>
            {isAdmin && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setGenerateCycleId(c.id)}
                  className="h-8 gap-1.5 shadow-sm hover:bg-primary hover:text-primary-foreground transition-all"
                >
                  <Plus className="h-3.5 w-3.5" /> Gerar avaliações
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setEditingCycleId(c.id)}
                  aria-label="Editar ciclo"
                  className="h-8 w-8"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    if (confirm(`Excluir o ciclo "${c.name}"?`)) deleteCycle(c.id);
                  }}
                  className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                  aria-label="Excluir ciclo"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
                {editingCycleId === c.id && (
                  <CycleForm
                    cycle={c}
                    open={true}
                    onOpenChange={(o) => !o && setEditingCycleId(null)}
                    onSave={upsertCycle}
                  />
                )}
                {generateCycleId === c.id && (
                  <GenerateEvaluationsDialog
                    cycleId={c.id}
                    cycleName={c.name}
                    open={true}
                    onOpenChange={(o) => !o && setGenerateCycleId(null)}
                    onGenerate={bulkCreateEvaluations}
                  />
                )}
              </div>
            )}
          </CardContent>
        </Card>
        {isAdmin && c.status === "active" && <CycleProgressPanel cycleId={c.id} />}
        </div>
      ))}
    </>
  );
}
