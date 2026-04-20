import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import type { OneOnOne, ProfileLite } from "./oneonone.types";

export type { MeetingStatus, ProfileLite, OneOnOneTopic, OneOnOneAction, OneOnOne } from "./oneonone.types";

export function useOneOnOnesList() {
  const { user } = useAuth();
  const channelId = useId();
  const [meetings, setMeetings] = useState<OneOnOne[]>([]);
  const [directReports, setDirectReports] = useState<ProfileLite[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [{ data: meets, error: e1 }, { data: reports, error: e2 }] = await Promise.all([
        supabase
          .from("one_on_ones")
          .select(
            `*,
            manager:profiles!one_on_ones_manager_id_fkey(id,full_name,job_title,avatar_url),
            report:profiles!one_on_ones_report_id_fkey(id,full_name,job_title,avatar_url),
            topics:one_on_one_topics(*),
            actions:one_on_one_actions(*)`,
          )
          .order("scheduled_at", { ascending: true }),
        supabase
          .from("profiles")
          .select("id,full_name,job_title,avatar_url")
          .eq("manager_id", user.id),
      ]);
      if (e1) throw e1;
      if (e2) throw e2;
      setMeetings((meets ?? []) as unknown as OneOnOne[]);
      setDirectReports((reports ?? []) as ProfileLite[]);
    } catch (err: any) {
      toast.error("Erro ao carregar 1:1s", { description: err.message });
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel(`oneonone-list-rt-${user.id}-${channelId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "one_on_ones" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "one_on_one_topics" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "one_on_one_actions" }, () => load())
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          console.warn(`[oneonone-list-rt-${user.id}] realtime subscribe status:`, status);
        }
      });
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user, load, channelId]);

  const stats = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const scheduled = meetings.filter((m) => m.status === "scheduled" && new Date(m.scheduled_at) >= now).length;
    const completedThisMonth = meetings.filter(
      (m) => m.status === "completed" && new Date(m.scheduled_at) >= startOfMonth,
    ).length;
    const overdue = meetings.filter((m) => m.status === "scheduled" && new Date(m.scheduled_at) < now).length;
    const reportsCount = directReports.length;
    return { scheduled, completedThisMonth, overdue, reportsCount };
  }, [meetings, directReports]);

  return { meetings, directReports, loading, stats, reload: load };
}
