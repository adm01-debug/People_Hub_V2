import { useCallback, useMemo, useState } from "react";
import { addDays, addWeeks, endOfDay, format, startOfDay, startOfWeek } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { useViewPreferences } from "@/hooks/useViewPreferences";
import { AgendaWeekGrid } from "./AgendaWeekGrid";
import {
  AGENDA_FIRST_HOUR,
  AGENDA_LAST_HOUR,
  AGENDA_VISIBLE_DAYS,
} from "./AgendaWeekGrid";
import { AgendaOutsideGridList } from "./AgendaOutsideGridList";
import { AgendaDayList } from "./AgendaDayList";
import { OneOnOneForm } from "./OneOnOneForm";
import type { OneOnOne, ProfileLite } from "@/hooks/oneonone.types";

interface Props {
  meetings: OneOnOne[];
  reports: ProfileLite[];
  currentUserId: string;
  onCreate: (input: { report_id: string; scheduled_at: string; duration_minutes: number; notes?: string | null }) => Promise<void> | void;
  onConfirm: (meeting: OneOnOne) => void | Promise<void>;
  onComplete: (meeting: OneOnOne) => void | Promise<void>;
  onOpenMeeting: (meeting: OneOnOne) => void;
}

type ViewMode = "day" | "week";

interface AgendaPrefs {
  mode: ViewMode;
}

const DEFAULT_AGENDA_PREFS: AgendaPrefs = { mode: "week" };

const validatePrefs = (raw: unknown): AgendaPrefs | null => {
  if (!raw || typeof raw !== "object") return null;
  const m = (raw as { mode?: unknown }).mode;
  if (m === "day" || m === "week") return { mode: m };
  return null;
};

const modeOptions = [
  { value: "day", label: "Dia" },
  { value: "week", label: "Semana" },
];

export function AgendaView({
  meetings,
  reports,
  currentUserId,
  onCreate,
  onConfirm,
  onComplete,
  onOpenMeeting,
}: Props) {
  const { values, setValues } = useViewPreferences<AgendaPrefs>(
    "oneonone-agenda",
    DEFAULT_AGENDA_PREFS,
    validatePrefs,
  );
  const mode = values?.mode ?? "week";
  const setMode = useCallback(
    (m: ViewMode) => setValues({ mode: m }),
    [setValues],
  );

  const [cursor, setCursor] = useState<Date>(() => startOfDay(new Date()));
  const [formOpen, setFormOpen] = useState(false);
  const [defaultReport, setDefaultReport] = useState<string | undefined>();
  const [defaultDate, setDefaultDate] = useState<Date | undefined>();
  const [defaultTime, setDefaultTime] = useState<string | undefined>();

  const weekStart = useMemo(
    () => startOfWeek(cursor, { weekStartsOn: 1 }),
    [cursor],
  );

  // Semana inteira (segunda a domingo)
  const weekMeetings = useMemo(() => {
    const start = weekStart.getTime();
    const end = endOfDay(addDays(weekStart, 6)).getTime();
    return meetings.filter((m) => {
      const t = new Date(m.scheduled_at).getTime();
      return t >= start && t <= end;
    });
  }, [meetings, weekStart]);

  // Reuniões que não têm célula na grade (fim de semana ou fora de 08h–20h)
  const outsideGridMeetings = useMemo(() => {
    const gridEnd = addDays(weekStart, AGENDA_VISIBLE_DAYS).getTime();
    return weekMeetings.filter((m) => {
      const d = new Date(m.scheduled_at);
      if (d.getTime() >= gridEnd) return true;
      const hour = d.getHours();
      return hour < AGENDA_FIRST_HOUR || hour > AGENDA_LAST_HOUR;
    });
  }, [weekMeetings, weekStart]);

  // Filtra meetings do período visível
  const visibleMeetings = useMemo(() => {
    if (mode === "day") {
      const start = startOfDay(cursor).getTime();
      const end = endOfDay(cursor).getTime();
      return meetings.filter((m) => {
        const t = new Date(m.scheduled_at).getTime();
        return t >= start && t <= end;
      });
    }
    const start = weekStart.getTime();
    const end = endOfDay(addDays(weekStart, AGENDA_VISIBLE_DAYS - 1)).getTime();
    return meetings.filter((m) => {
      const t = new Date(m.scheduled_at).getTime();
      return t >= start && t <= end;
    });
  }, [meetings, mode, cursor, weekStart]);

  const goToday = () => setCursor(startOfDay(new Date()));
  const goPrev = () =>
    setCursor((c) => (mode === "day" ? addDays(c, -1) : addWeeks(c, -1)));
  const goNext = () =>
    setCursor((c) => (mode === "day" ? addDays(c, 1) : addWeeks(c, 1)));

  const periodLabel =
    mode === "day"
      ? format(cursor, "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR })
      : `${format(weekStart, "d MMM", { locale: ptBR })} – ${format(addDays(weekStart, 6), "d MMM yyyy", { locale: ptBR })}`;

  const handleSelectSlot = (date: Date, hour: number) => {
    setDefaultDate(date);
    setDefaultTime(`${String(hour).padStart(2, "0")}:00`);
    setDefaultReport(undefined);
    setFormOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <NativeSelect
            value={mode}
            onValueChange={(v) => setMode(v as ViewMode)}
            options={modeOptions}
            aria-label="Modo de visualização"
            className="w-32"
          />
          <Button size="sm" variant="outline" onClick={goToday}>
            Hoje
          </Button>
          <Button size="icon" variant="ghost" onClick={goPrev} aria-label="Período anterior">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" onClick={goNext} aria-label="Próximo período">
            <ChevronRight className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium capitalize">{periodLabel}</span>
        </div>
        <OneOnOneForm
          reports={reports}
          onSubmit={onCreate}
          defaultReportId={defaultReport}
          defaultDate={defaultDate}
          defaultTime={defaultTime}
          open={formOpen}
          onOpenChange={(o) => {
            setFormOpen(o);
            if (!o) {
              setDefaultDate(undefined);
              setDefaultTime(undefined);
            }
          }}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div>
          {mode === "week" ? (
            <>
              <AgendaWeekGrid
                weekStart={weekStart}
                meetings={visibleMeetings}
                currentUserId={currentUserId}
                onSelectSlot={handleSelectSlot}
                onSelectMeeting={onOpenMeeting}
              />
              <div className="mt-4">
                <AgendaOutsideGridList
                  meetings={outsideGridMeetings}
                  reports={reports}
                  currentUserId={currentUserId}
                  onOpenMeeting={onOpenMeeting}
                />
              </div>
            </>
          ) : (
            <AgendaDayList
              date={cursor}
              meetings={visibleMeetings}
              currentUserId={currentUserId}
              onConfirm={onConfirm}
              onComplete={onComplete}
              onOpen={onOpenMeeting}
            />
          )}
        </div>
        <AgendaDayList
          date={new Date()}
          meetings={meetings}
          currentUserId={currentUserId}
          onConfirm={onConfirm}
          onComplete={onComplete}
          onOpen={onOpenMeeting}
        />
      </div>
    </div>
  );
}
