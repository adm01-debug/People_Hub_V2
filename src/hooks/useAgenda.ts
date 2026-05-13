import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { createRealtimeChannel } from "@/lib/realtime";
import { parseLocalDate } from "@/lib/dates";

export type AgendaKind = "training" | "one_on_one";
export type AgendaBucket =
  | "overdue"
  | "today"
  | "tomorrow"
  | "next_7"
  | "next_30"
  | "later";

export interface AgendaItem {
  id: string;
  kind: AgendaKind;
  title: string;
  description: string;
  /** ISO timestamp (timestamptz) for sorting; for trainings, normalized to local 23:59:59 of due_date */
  at: string;
  /** Whether this item is overdue (past due_date / past scheduled_at) */
  isOverdue: boolean;
  link: string;
  /** For trainings: progress 0..100 */
  progress?: number;
}

interface UseAgendaOptions {
  /** Window forward from today (days). Defaults to 30. */
  windowDays?: number;
  /** Show only this kind. Undefined = both. */
  filterKind?: AgendaKind | "all";
}

export interface AgendaState {
  loading: boolean;
  items: AgendaItem[];
  error: string | null;
  reload: () => void;
}

function startOfTodayLocal(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDayLocal(d: Date): Date {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export function bucketFor(item: AgendaItem, _now = new Date()): AgendaBucket {
  if (item.isOverdue) return "overdue";
  const at = new Date(item.at);
  const today = startOfTodayLocal();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayAfter = new Date(today);
  dayAfter.setDate(dayAfter.getDate() + 2);
  const in7 = new Date(today);
  in7.setDate(in7.getDate() + 7);
  const in30 = new Date(today);
  in30.setDate(in30.getDate() + 30);

  if (at < tomorrow) return "today";
  if (at < dayAfter) return "tomorrow";
  if (at < in7) return "next_7";
  if (at < in30) return "next_30";
  return "later";
}

export function useAgenda(opts: UseAgendaOptions = {}): AgendaState {
  const { user } = useAuth();
  const windowDays = opts.windowDays ?? 30;
  const filterKind = opts.filterKind ?? "all";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<AgendaItem[]>([]);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);

    const today = startOfTodayLocal();
    const past = new Date(today);
    past.setDate(past.getDate() - 30);
    const future = new Date(today);
    future.setDate(future.getDate() + windowDays);

    try {
      const enrPromise =
        filterKind === "one_on_one"
          ? Promise.resolve({ data: [] as unknown[], error: null as null })
          : supabase
              .from("training_enrollments")
              .select(
                "id, status, progress, training:trainings(id, title, due_date)",
              )
              .eq("user_id", user.id)
              .in("status", ["not_started", "in_progress"])
              .then((r) => ({ data: r.data as unknown[], error: r.error }));

      const ooPromise =
        filterKind === "training"
          ? Promise.resolve({ data: [] as unknown[], error: null as null })
          : supabase
              .from("one_on_ones")
              .select(
                "id, scheduled_at, duration_minutes, status, manager_id, report_id, manager:profiles!one_on_ones_manager_id_fkey(id, full_name), report:profiles!one_on_ones_report_id_fkey(id, full_name)",
              )
              .or(`manager_id.eq.${user.id},report_id.eq.${user.id}`)
              .eq("status", "scheduled")
              .gte("scheduled_at", past.toISOString())
              .lte("scheduled_at", future.toISOString())
              .then((r) => ({ data: r.data as unknown[], error: r.error }));

      const [enrRes, ooRes] = await Promise.all([enrPromise, ooPromise]);

      if (enrRes.error) throw new Error(enrRes.error.message);
      if (ooRes.error) throw new Error(ooRes.error.message);

      const now = new Date();
      const next: AgendaItem[] = [];

      // Trainings
      type EnrRow = {
        id: string;
        progress: number;
        training: {
          id: string;
          title: string;
          due_date: string | null;
        } | null;
      };
      const enrollments = (enrRes.data as EnrRow[] | null) ?? [];
      const horizon = new Date(today);
      horizon.setDate(horizon.getDate() + windowDays);
      for (const e of enrollments) {
        const t = e.training;
        if (!t || !t.due_date) continue;
        const due = parseLocalDate(t.due_date);
        if (!due) continue;
        // Show overdue + within window
        if (due > horizon) continue;
        const atDate = endOfDayLocal(due);
        const isOverdue = due < today;
        const progressPct = Math.round(e.progress ?? 0);
        const dueLabel = due.toLocaleDateString("pt-BR");
        const description = isOverdue
          ? `Vencido em ${dueLabel} • ${progressPct}% concluído`
          : `Vence em ${dueLabel} • ${progressPct}% concluído`;
        next.push({
          id: `training-${e.id}`,
          kind: "training",
          title: t.title,
          description,
          at: atDate.toISOString(),
          isOverdue,
          link: "/treinamentos",
          progress: progressPct,
        });
      }

      // 1:1s
      type OORow = {
        id: string;
        scheduled_at: string;
        duration_minutes: number;
        manager_id: string;
        report_id: string;
        manager: { id: string; full_name: string } | null;
        report: { id: string; full_name: string } | null;
      };
      const meetings = (ooRes.data as OORow[] | null) ?? [];
      for (const m of meetings) {
        const at = new Date(m.scheduled_at);
        const isOverdue = at < now;
        const otherName =
          m.manager_id === user.id
            ? m.report?.full_name ?? "colaborador"
            : m.manager?.full_name ?? "gestor";
        const hhmm = at.toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        });
        const dateLabel = at.toLocaleDateString("pt-BR", {
          day: "2-digit",
          month: "short",
        });
        const description = isOverdue
          ? `${dateLabel} ${hhmm} • Não realizada (${m.duration_minutes} min)`
          : `${dateLabel} ${hhmm} • ${m.duration_minutes} min`;
        next.push({
          id: `oneonone-${m.id}`,
          kind: "one_on_one",
          title: `1:1 com ${otherName}`,
          description,
          at: at.toISOString(),
          isOverdue,
          link: `/one-on-one?id=${m.id}`,
        });
      }

      // Sort: overdue first (most recent overdue → oldest), then upcoming asc
      next.sort((a, b) => {
        if (a.isOverdue && !b.isOverdue) return -1;
        if (!a.isOverdue && b.isOverdue) return 1;
        if (a.isOverdue && b.isOverdue) {
          return new Date(b.at).getTime() - new Date(a.at).getTime();
        }
        return new Date(a.at).getTime() - new Date(b.at).getTime();
      });

      setItems(next);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao carregar agenda";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [user, windowDays, filterKind]);

  useEffect(() => {
    load();
  }, [load]);

  // Realtime
  useEffect(() => {
    if (!user) return;
    const channel = createRealtimeChannel(`agenda-rt-${user.id}`, [
      { table: "training_enrollments", onChange: () => load() },
      { table: "one_on_ones", onChange: () => load() },
      { table: "trainings", onChange: () => load() },
    ]);
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, load]);

  return { loading, items, error, reload: load };
}
