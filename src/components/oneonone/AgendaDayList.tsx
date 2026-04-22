import { useMemo } from "react";
import { format, isSameDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Clock, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmAttendanceButton } from "./ConfirmAttendanceButton";
import { resolveChipState } from "./AgendaMeetingChip";
import type { OneOnOne } from "@/hooks/oneonone.types";

interface Props {
  date: Date;
  meetings: OneOnOne[];
  currentUserId: string;
  onConfirm: (meeting: OneOnOne) => void | Promise<void>;
  onComplete: (meeting: OneOnOne) => void | Promise<void>;
  onOpen: (meeting: OneOnOne) => void;
}

const stateBadge: Record<string, { label: string; className: string }> = {
  confirmed: { label: "Confirmada", className: "bg-success text-success-foreground" },
  pending: { label: "Aguardando", className: "bg-warning text-warning-foreground" },
  overdue: { label: "Atrasada", className: "bg-destructive text-destructive-foreground" },
  completed: { label: "Realizada", className: "bg-muted text-muted-foreground" },
};

export function AgendaDayList({ date, meetings, currentUserId, onConfirm, onComplete, onOpen }: Props) {
  const dayMeetings = useMemo(
    () =>
      meetings
        .filter((m) => isSameDay(new Date(m.scheduled_at), date))
        .sort((a, b) => +new Date(a.scheduled_at) - +new Date(b.scheduled_at)),
    [meetings, date],
  );

  const isToday = isSameDay(date, new Date());

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="text-base">
          {isToday ? "Hoje" : format(date, "EEEE", { locale: ptBR })}
        </CardTitle>
        <CardDescription>{format(date, "d 'de' MMMM 'de' yyyy", { locale: ptBR })}</CardDescription>
      </CardHeader>
      <CardContent>
        {dayMeetings.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma reunião para este dia.</p>
        ) : (
          <ul className="space-y-3">
            {dayMeetings.map((m) => {
              const state = resolveChipState(m);
              const other = m.manager_id === currentUserId ? m.report : m.manager;
              const isReport = m.report_id === currentUserId;
              const canConfirm = isReport && m.status === "scheduled" && !m.confirmed_at;
              const badge = stateBadge[state];
              return (
                <li
                  key={m.id}
                  className="flex flex-col gap-2 rounded-lg border p-3 hover:bg-muted/30 transition-colors sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      {format(new Date(m.scheduled_at), "HH:mm")}
                      <span className="text-muted-foreground font-normal">
                        · {m.duration_minutes} min
                      </span>
                    </div>
                    <p className="text-sm mt-1 truncate">{other?.full_name ?? "—"}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className={badge.className}>{badge.label}</Badge>
                    {canConfirm && (
                      <ConfirmAttendanceButton onConfirm={() => onConfirm(m)} />
                    )}
                    {m.status === "scheduled" && m.manager_id === currentUserId && (
                      <Button size="sm" variant="outline" onClick={() => onComplete(m)}>
                        <CheckCircle2 className="h-4 w-4 mr-2" /> Realizar
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => onOpen(m)}>
                      Abrir
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
