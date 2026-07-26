import { useMemo, useState } from "react";
import { Grid3x3 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { NineBoxGrid } from "@/components/nine-box/NineBoxGrid";
import { NineBoxPlacementDialog } from "@/components/nine-box/NineBoxPlacementDialog";
import { useNineBox, type BoxIndex, type NineBoxPerson } from "@/hooks/useNineBox";
import { useAuth } from "@/hooks/useAuth";
import type { Cycle } from "@/hooks/evaluations.types";

interface Props {
  cycles: Cycle[];
  loading: boolean;
}

/** Matriz de talentos (Nine Box) por ciclo de avaliação. */
export function NineBoxTab({ cycles, loading }: Props) {
  const { hasRole } = useAuth();
  const canEdit = hasRole("admin") || hasRole("gestor");

  const cycleOptions = useMemo(
    () => cycles.map((c) => ({ value: c.id, label: c.name })),
    [cycles],
  );
  const [cycleId, setCycleId] = useState<string>(() => cycles[0]?.id ?? "");
  const effectiveCycleId = cycleId || cycles[0]?.id || "";

  const { config, people, loading: matrixLoading, savePlacement, clearPlacement } =
    useNineBox(effectiveCycleId || null);

  const [selected, setSelected] = useState<NineBoxPerson | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleDrop = (person: NineBoxPerson, perfBox: BoxIndex, potBox: BoxIndex) => {
    if (!effectiveCycleId) return;
    void savePlacement({
      cycleId: effectiveCycleId,
      userId: person.userId,
      configId: config?.id ?? person.configId,
      perfBox,
      potBox,
      perfScore: person.perfScore,
      potScore: person.potScore,
      notes: person.notes,
    });
  };

  if (loading) return <Skeleton className="h-72 w-full" />;
  if (cycles.length === 0)
    return (
      <EmptyState
        icon={Grid3x3}
        title="Nenhum ciclo disponível"
        description="Crie um ciclo de avaliação para montar a matriz Nine Box."
      />
    );

  const unplaced = people.filter(
    (p) => (p.finalPerfBox ?? p.suggestedPerfBox) === null || (p.finalPotBox ?? p.suggestedPotBox) === null,
  );

  return (
    <div className="space-y-4">
      <Card className="shadow-card">
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="w-full sm:w-72">
            <NativeSelect
              aria-label="Selecionar ciclo"
              options={cycleOptions}
              value={effectiveCycleId}
              onValueChange={setCycleId}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {canEdit
              ? "Arraste os colaboradores entre os quadrantes ou clique para justificar o posicionamento."
              : "Visualização somente leitura."}
          </p>
        </CardContent>
      </Card>

      {matrixLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <NineBoxGrid
          config={config}
          people={people}
          canEdit={canEdit}
          onSelect={(p) => {
            setSelected(p);
            setDialogOpen(true);
          }}
          onDrop={handleDrop}
        />
      )}

      {unplaced.length > 0 && (
        <Card className="shadow-card">
          <CardContent className="p-4 space-y-2">
            <p className="text-sm font-medium">
              Sem posicionamento ({unplaced.length})
            </p>
            <p className="text-xs text-muted-foreground">
              Sem nota consolidada no ciclo ou sem potencial definido.
            </p>
            <div className="flex flex-wrap gap-2">
              {unplaced.map((p) => (
                <button
                  key={p.userId}
                  type="button"
                  onClick={() => {
                    setSelected(p);
                    setDialogOpen(true);
                  }}
                  className="rounded-md bg-muted/50 hover:bg-muted px-2.5 py-1 text-xs transition-colors"
                >
                  {p.fullName}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <NineBoxPlacementDialog
        cycleId={effectiveCycleId}
        person={selected}
        config={config}
        canEdit={canEdit}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSave={savePlacement}
        onClear={clearPlacement}
      />
    </div>
  );
}
