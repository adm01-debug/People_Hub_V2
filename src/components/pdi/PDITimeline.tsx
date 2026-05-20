import { CheckCircle2, Circle, AlertCircle, GraduationCap, Users, BookOpen, Briefcase, MessageSquare, Star, ExternalLink, Calendar } from "lucide-react";
import type { PDIAction, PDIActionType } from "@/hooks/pdi.types";
import { Checkbox } from "@/components/ui/checkbox";
import { usePDIMutations } from "@/hooks/usePDIMutations";
import { formatLocalDateBR, parseLocalDate } from "@/lib/dates";

const actionTypeIcon = (type: PDIActionType) => {
  switch (type) {
    case "training": return GraduationCap;
    case "meeting": return Users;
    case "book": return BookOpen;
    case "project": return Briefcase;
    case "mentoring": return Users;
    case "feedback": return MessageSquare;
    default: return Star;
  }
};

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
      <div className="absolute left-[8px] top-2 bottom-2 w-1 bg-gradient-to-b from-primary/20 via-primary/10 to-transparent rounded-full" />
      {sorted.map((a) => {
        const dueLocal = parseLocalDate(a.due_date);
        const overdue = !!dueLocal && !a.completed && dueLocal < today;
        const TypeIcon = actionTypeIcon(a.action_type);
        const iconClass = a.completed
          ? "bg-success text-success-foreground border-success"
          : overdue
          ? "bg-destructive/10 text-destructive border-destructive"
          : "bg-background text-primary border-primary/30";

        return (
          <div key={a.id} className="relative group pl-2">
            <div className={`absolute -left-[30px] top-0.5 w-10 h-10 rounded-full border-4 flex items-center justify-center transition-all z-10 ${iconClass} ${a.completed ? 'shadow-sm' : 'shadow-glow'}`}>
              <TypeIcon className="h-4 w-4" />
            </div>
            <div className="flex items-start justify-between gap-3 p-4 rounded-2xl border bg-card hover:bg-muted/30 transition-all hover:shadow-md ml-4">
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
                <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground flex-wrap">
                  {a.due_date && (
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> Prazo: {formatLocalDateBR(a.due_date)}
                    </span>
                  )}
                  {a.external_link && (
                    <a href={a.external_link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline font-bold" onClick={(e) => e.stopPropagation()}>
                      <ExternalLink className="h-3 w-3" /> Acessar conteúdo
                    </a>
                  )}
                  {a.completed_at && (
                    <span className="flex items-center gap-1 text-success font-medium">
                      <CheckCircle2 className="h-3 w-3" /> Concluída em {formatLocalDateBR(a.completed_at)}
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
