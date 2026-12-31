import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarClock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { OneOnOne, ProfileLite } from "@/hooks/oneonone.types";

interface Props {
  meetings: OneOnOne[];
  reports: ProfileLite[];
  currentUserId: string;
  onOpenMeeting: (meeting: OneOnOne) => void;
}

function counterpartName(m: OneOnOne, currentUserId: string): string {
  const other = m.manager_id === currentUserId ? m.report : m.manager;
  return other?.full_name ?? "";
}

export function AgendaOutsideGridList({
  meetings,
  reports,
  currentUserId,
  onOpenMeeting,
}: Props) {
  if (meetings.length === 0) return null;

  const fallbackName = (m: OneOnOne) =>
    reports.find((r) => r.id === m.report_id)?.full_name ?? "";

  return (
    <Card data-testid="agenda-outside-grid">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <CalendarClock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          Fora do horário da grade
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {meetings.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => onOpenMeeting(m)}
                className="flex w-full items-center justify-between gap-3 py-2 text-left text-sm hover:bg-muted/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md px-2"
              >
                <span className="capitalize">
                  {format(new Date(m.scheduled_at), "EEE, d 'de' MMM 'às' HH:mm", {
                    locale: ptBR,
                  })}
                </span>
                <span className="text-muted-foreground">
                  {counterpartName(m, currentUserId) || fallbackName(m)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
