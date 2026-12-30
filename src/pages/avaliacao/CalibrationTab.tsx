import { useMemo, useState } from "react";
import { Plus, Scale, Trash2, Pencil } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { CalibrationSessionForm } from "@/components/calibration/CalibrationSessionForm";
import { CalibrationItemsTable } from "@/components/calibration/CalibrationItemsTable";
import { useCalibration, type CalibrationSession } from "@/hooks/useCalibration";
import { useCycleConfig } from "@/hooks/useCycleConfig";
import { useAuth } from "@/hooks/useAuth";
import { formatLocalDateBR } from "@/lib/dates";
import type { Cycle } from "@/hooks/evaluations.types";

interface Props {
  cycles: Cycle[];
  loading: boolean;
}

const STATUS_LABEL = {
  draft: "Rascunho",
  in_progress: "Em andamento",
  closed: "Encerrada",
} as const;

/** Sessões de calibração de notas por ciclo. */
export function CalibrationTab({ cycles, loading }: Props) {
  const { user, hasRole } = useAuth();
  const canManage = hasRole("admin") || hasRole("gestor");

  const cycleOptions = useMemo(
    () => cycles.map((c) => ({ value: c.id, label: c.name })),
    [cycles],
  );
  const [cycleId, setCycleId] = useState("");
  const effectiveCycleId = cycleId || cycles[0]?.id || "";
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CalibrationSession | null>(null);

  const {
    sessions,
    sessionsLoading,
    items,
    itemsLoading,
    upsertSession,
    deleteSession,
    setSessionStatus,
    seedItems,
    updateItem,
  } = useCalibration(effectiveCycleId || null, sessionId);

  const { scores } = useCycleConfig(effectiveCycleId || null, { withScores: true });

  const selected = sessions.find((s) => s.id === sessionId) ?? null;
  const editable = canManage && selected?.status !== "closed";

  if (loading) return <Skeleton className="h-72 w-full" />;
  if (cycles.length === 0)
    return (
      <EmptyState
        icon={Scale}
        title="Nenhum ciclo disponível"
        description="Crie um ciclo de avaliação para iniciar a calibração."
      />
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
              onValueChange={(v) => {
                setCycleId(v);
                setSessionId(null);
              }}
            />
          </div>
          {canManage && (
            <Button
              size="sm"
              className="gap-1.5"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" /> Nova sessão
            </Button>
          )}
        </CardContent>
      </Card>

      {sessionsLoading ? (
        <Skeleton className="h-32 w-full" />
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={Scale}
          title="Nenhuma sessão de calibração"
          description="Crie uma sessão para o comitê revisar as notas do ciclo."
        />
      ) : (
        <div className="space-y-2">
          {sessions.map((s) => (
            <Card
              key={s.id}
              className={`shadow-card transition-colors ${sessionId === s.id ? "border-primary" : ""}`}
            >
              <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  className="text-left"
                  onClick={() => setSessionId(sessionId === s.id ? null : s.id)}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{s.name}</span>
                    <Badge variant="outline" className="text-overline">
                      {STATUS_LABEL[s.status]}
                    </Badge>
                    {s.department && (
                      <Badge variant="secondary" className="text-overline">
                        {s.department}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {s.scheduled_at
                      ? formatLocalDateBR(s.scheduled_at.slice(0, 10))
                      : "Sem data definida"}
                  </p>
                </button>
                {canManage && (s.facilitator_id === user?.id || hasRole("admin")) && (
                  <div className="flex items-center gap-2">
                    {s.status !== "closed" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setSessionStatus(s.id, s.status === "draft" ? "in_progress" : "closed")
                        }
                      >
                        {s.status === "draft" ? "Iniciar" : "Encerrar"}
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSessionStatus(s.id, "in_progress")}
                      >
                        Reabrir
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label="Editar sessão"
                      onClick={() => {
                        setEditing(s);
                        setFormOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                      aria-label="Excluir sessão"
                      onClick={() => {
                        if (confirm(`Excluir a sessão "${s.name}"?`)) deleteSession(s.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {selected && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h3 className="text-sm font-semibold">Avaliados — {selected.name}</h3>
            {editable && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  seedItems(
                    selected.id,
                    scores.map((s) => ({ evalueeId: s.evalueeId, finalScore: s.finalScore })),
                  )
                }
              >
                Importar avaliados do ciclo
              </Button>
            )}
          </div>
          <CalibrationItemsTable
            items={items}
            loading={itemsLoading}
            canEdit={!!editable}
            onUpdate={updateItem}
          />
        </div>
      )}

      {formOpen && (
        <CalibrationSessionForm
          cycleId={effectiveCycleId}
          session={editing}
          open={formOpen}
          onOpenChange={(o) => {
            setFormOpen(o);
            if (!o) setEditing(null);
          }}
          onSave={upsertSession}
        />
      )}
    </div>
  );
}
