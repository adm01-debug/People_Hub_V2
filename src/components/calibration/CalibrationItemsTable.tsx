import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Scale } from "lucide-react";
import type { CalibrationItem, CalibrationItemStatus } from "@/hooks/useCalibration";

interface Props {
  items: CalibrationItem[];
  loading: boolean;
  canEdit: boolean;
  onUpdate: (
    itemId: string,
    patch: {
      calibrated_score?: number | null;
      rationale?: string | null;
      status?: CalibrationItemStatus;
    },
  ) => Promise<boolean>;
}

const STATUS_LABEL: Record<CalibrationItemStatus, string> = {
  pending: "Pendente",
  discussed: "Discutido",
  approved: "Aprovado",
};

const delta = (item: CalibrationItem) =>
  item.originalScore !== null && item.calibratedScore !== null
    ? item.calibratedScore - item.originalScore
    : null;

/** Lista editável dos avaliados discutidos na sessão de calibração. */
export function CalibrationItemsTable({ items, loading, canEdit, onUpdate }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const [score, setScore] = useState("");
  const [rationale, setRationale] = useState("");

  if (loading) return <Skeleton className="h-40 w-full" />;
  if (items.length === 0)
    return (
      <EmptyState
        icon={Scale}
        title="Nenhum avaliado na sessão"
        description="Importe os avaliados do ciclo para iniciar a calibração."
      />
    );

  const startEdit = (item: CalibrationItem) => {
    setEditing(item.id);
    setScore(item.calibratedScore !== null ? String(item.calibratedScore) : "");
    setRationale(item.rationale ?? "");
  };

  const save = async (item: CalibrationItem) => {
    const parsed = score.trim() === "" ? null : Number(score);
    const ok = await onUpdate(item.id, {
      calibrated_score: parsed !== null && Number.isFinite(parsed) ? parsed : null,
      rationale: rationale.trim() || null,
      status: "discussed",
    });
    if (ok) setEditing(null);
  };

  return (
    <div className="space-y-2">
      {items.map((item) => {
        const d = delta(item);
        return (
          <Card key={item.id} className="shadow-card">
            <CardContent className="p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">{item.evalueeName}</span>
                  <Badge variant="outline" className="text-overline">
                    {STATUS_LABEL[item.status]}
                  </Badge>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-muted-foreground">
                    Original: {item.originalScore?.toFixed(2) ?? "—"}
                  </span>
                  <span className="font-semibold">
                    Calibrada: {item.calibratedScore?.toFixed(2) ?? "—"}
                  </span>
                  {d !== null && d !== 0 && (
                    <Badge variant={d > 0 ? "default" : "destructive"} className="text-overline">
                      {d > 0 ? "+" : ""}
                      {d.toFixed(2)}
                    </Badge>
                  )}
                </div>
              </div>

              {editing === item.id ? (
                <div className="space-y-2">
                  <Input
                    type="number"
                    step="0.01"
                    value={score}
                    onChange={(e) => setScore(e.target.value)}
                    placeholder="Nota calibrada"
                    aria-label={`Nota calibrada de ${item.evalueeName}`}
                  />
                  <Textarea
                    rows={2}
                    value={rationale}
                    onChange={(e) => setRationale(e.target.value)}
                    placeholder="Justificativa da calibração…"
                    aria-label={`Justificativa de ${item.evalueeName}`}
                  />
                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
                      Cancelar
                    </Button>
                    <Button size="sm" onClick={() => save(item)}>
                      Salvar
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs text-muted-foreground flex-1">
                    {item.rationale || "Sem justificativa registrada."}
                  </p>
                  {canEdit && (
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => startEdit(item)}>
                        Calibrar
                      </Button>
                      {item.status !== "approved" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onUpdate(item.id, { status: "approved" })}
                        >
                          Aprovar
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
