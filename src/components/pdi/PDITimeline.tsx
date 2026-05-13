import { CheckCircle2, Circle, AlertCircle } from "lucide-react";
import type { PDIAction } from "@/hooks/pdi.types";
import { Checkbox } from "@/components/ui/checkbox";
import { usePDIMutations } from "@/hooks/usePDIMutations";
import { formatLocalDateBR, parseLocalDate } from "@/lib/dates";

interface Props {
  actions: PDIAction[];
}

export function PDITimeline({ actions }: Props) {
  const { toggleAction } = usePDIMutations();

  if (!actions || actions.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-6">
        Nenhuma ação para exibir na timeline.
      </p>
    );
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const sorted = [...actions].sort((a, b) => {
    const da = parseLocalDate(a.due_date);
    const db = parseLocalDate(b.due_date);
    if (!da && !db) return 0;
    if (!da) return 1;
    if (!db) return -1;
    return da.getTime() - db.getTime();
  });

  return (
    <div className="relative pl-6 space-y-4">
      <div className="absolute left-[10px] top-2 bottom-2 w-px bg-border" />
      {sorted.map((a) => {
        const dueLocal = parseLocalDate(a.due_date);
        const overdue = !!dueLocal && !a.completed && dueLocal < today;
        const Icon = a.completed ? CheckCircle2 : overdue ? AlertCircle : Circle;
        const iconClass = a.completed
          ? "text-success"
          : overdue
          ? "text-destructive"
          : "text-muted-foreground";

        return (
          <div key={a.id} className="relative group">
            <div className="absolute -left-6 top-0.5 bg-background rounded-full">
              <Icon className={`h-5 w-5 ${iconClass}`} />
            </div>
            <div className="flex items-start justify-between gap-3 p-3 rounded-md border bg-card hover:bg-muted/30 transition-colors">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p
                    className={`text-sm font-medium ${
                      a.completed ? "line-through text-muted-foreground" : ""
                    }`}
                  >
                    {a.title}
                  </p>
                  {overdue && (
                    <span className="text-xs px-1.5 py-0.5 rounded bg-destructive/10 text-destructive font-medium">
                      Atrasada
                    </span>
                  )}
                </div>
                {a.description && (
                  <p className="text-xs text-muted-foreground mt-1">{a.description}</p>
                )}
                <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                  {a.due_date && (
                    <span>Prazo: {formatLocalDateBR(a.due_date)}</span>
                  )}
                  {a.completed_at && (
                    <span className="text-success">
                      Concluída em{" "}
                      {new Date(a.completed_at).toLocaleDateString("pt-BR")}
                    </span>
                  )}
                </div>
              </div>
              <Checkbox
                checked={a.completed}
                onCheckedChange={(v) => toggleAction(a.id, !!v, a.version)}
                className="mt-1"
              />

            </div>
          </div>
        );
      })}
    </div>
  );
}
