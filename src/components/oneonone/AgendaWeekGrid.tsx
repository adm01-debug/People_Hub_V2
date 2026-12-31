import { useMemo } from "react";
import { addDays, format, isSameDay, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { AgendaMeetingChip } from "./AgendaMeetingChip";
import type { OneOnOne } from "@/hooks/oneonone.types";

interface Props {
  weekStart: Date; // segunda-feira
  meetings: OneOnOne[];
  currentUserId: string;
  onSelectSlot: (date: Date, hour: number) => void;
  onSelectMeeting: (meeting: OneOnOne) => void;
}

// Faixas horárias visíveis (08:00–20:00, slots de 1h)
export const AGENDA_FIRST_HOUR = 8;
export const AGENDA_LAST_HOUR = 20;

// Dias visíveis na grade (segunda a sexta)
export const AGENDA_VISIBLE_DAYS = 5;

const HOURS = Array.from(
  { length: AGENDA_LAST_HOUR - AGENDA_FIRST_HOUR + 1 },
  (_, i) => AGENDA_FIRST_HOUR + i,
);

export function AgendaWeekGrid({
  weekStart,
  meetings,
  currentUserId,
  onSelectSlot,
  onSelectMeeting,
}: Props) {
  const days = useMemo(
    () => Array.from({ length: AGENDA_VISIBLE_DAYS }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  const meetingsByDayHour = useMemo(() => {
    const map = new Map<string, OneOnOne[]>();
    meetings.forEach((m) => {
      const d = new Date(m.scheduled_at);
      const key = `${startOfDay(d).getTime()}-${d.getHours()}`;
      const list = map.get(key) ?? [];
      list.push(m);
      map.set(key, list);
    });
    return map;
  }, [meetings]);

  const today = new Date();

  return (
    <div
      className="overflow-x-auto rounded-lg border bg-card"
    >
      <div
        role="grid"
        aria-label="Agenda semanal de reuniões 1:1"
        aria-readonly="true"
        className="grid min-w-[720px]"
        style={{ gridTemplateColumns: `60px repeat(${AGENDA_VISIBLE_DAYS}, 1fr)` }}
      >
        {/* Cabeçalho */}
        <div role="row" className="contents">
          <div role="columnheader" className="border-b border-r bg-muted/30 p-2 text-xs font-medium text-muted-foreground">
            Hora
          </div>
          {days.map((day) => {
            const isToday = isSameDay(day, today);
            return (
              <div
                key={day.toISOString()}
                role="columnheader"
                className={cn(
                  "border-b border-r last:border-r-0 p-2 text-center",
                  isToday && "bg-primary-light/50",
                )}
              >
                <p className="text-xs font-medium uppercase text-muted-foreground">
                  {format(day, "EEE", { locale: ptBR })}
                </p>
                <p className={cn("text-sm font-semibold", isToday && "text-primary")}>
                  {format(day, "d 'de' MMM", { locale: ptBR })}
                </p>
              </div>
            );
          })}
        </div>

        {/* Linhas de hora */}
        {HOURS.map((hour) => (
          <div key={`row-${hour}`} role="row" className="contents">
            <div
              role="rowheader"
              className="border-b border-r bg-muted/20 p-2 text-xs text-muted-foreground"
            >
              {String(hour).padStart(2, "0")}:00
            </div>
            {days.map((day) => {
              const key = `${startOfDay(day).getTime()}-${hour}`;
              const cellMeetings = meetingsByDayHour.get(key) ?? [];
              return (
                <div
                  key={`${day.toISOString()}-${hour}`}
                  role="gridcell"
                  className="border-b border-r last:border-r-0 p-1 min-h-[64px] hover:bg-muted/20 transition-colors"
                >
                  {cellMeetings.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => onSelectSlot(day, hour)}
                      className="w-full h-full min-h-[56px] rounded-md text-xs text-muted-foreground/0 hover:text-muted-foreground hover:bg-primary-light/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={`Agendar 1:1 em ${format(day, "EEEE d 'de' MMMM", { locale: ptBR })} às ${hour}:00`}
                    >
                      + Agendar
                    </button>
                  ) : (
                    <div className="space-y-1">
                      {cellMeetings.map((m) => (
                        <AgendaMeetingChip
                          key={m.id}
                          meeting={m}
                          currentUserId={currentUserId}
                          onClick={() => onSelectMeeting(m)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
