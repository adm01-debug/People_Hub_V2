import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { createNotification } from "@/hooks/useNotifications";

export type MeetingStatus = "scheduled" | "completed" | "cancelled";

export interface ProfileLite {
  id: string;
  full_name: string;
  email: string;
  job_title: string | null;
  avatar_url: string | null;
}

export interface OneOnOneTopic {
  id: string;
  meeting_id: string;
  title: string;
  discussed: boolean;
  created_by: string;
  created_at: string;
}

export interface OneOnOneAction {
  id: string;
  meeting_id: string;
  title: string;
  completed: boolean;
  due_date: string | null;
  assignee_id: string | null;
  created_at: string;
}

export interface OneOnOne {
  id: string;
  manager_id: string;
  report_id: string;
  scheduled_at: string;
  duration_minutes: number;
  status: MeetingStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
  manager?: ProfileLite;
  report?: ProfileLite;
  topics: OneOnOneTopic[];
  actions: OneOnOneAction[];
}

export function useOneOnOnes() {
  const { user } = useAuth();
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
            manager:profiles!one_on_ones_manager_id_fkey(id,full_name,email,job_title,avatar_url),
            report:profiles!one_on_ones_report_id_fkey(id,full_name,email,job_title,avatar_url),
            topics:one_on_one_topics(*),
            actions:one_on_one_actions(*)`,
          )
          .order("scheduled_at", { ascending: true }),
        supabase
          .from("profiles")
          .select("id,full_name,email,job_title,avatar_url")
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
      .channel(`oneonone-rt-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "one_on_ones" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "one_on_one_topics" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "one_on_one_actions" }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user, load]);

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

  // ---- Mutations ----
  const createMeeting = async (input: {
    report_id: string;
    scheduled_at: string;
    duration_minutes: number;
    notes?: string | null;
  }) => {
    if (!user) return;
    const { error } = await supabase.from("one_on_ones").insert({
      manager_id: user.id,
      report_id: input.report_id,
      scheduled_at: input.scheduled_at,
      duration_minutes: input.duration_minutes,
      notes: input.notes ?? null,
    });
    if (error) {
      toast.error("Erro ao agendar", { description: error.message });
      return;
    }
    await createNotification({
      userId: input.report_id,
      type: "one_on_one",
      title: "Nova 1:1 agendada",
      message: `Reunião agendada para ${new Date(input.scheduled_at).toLocaleString("pt-BR")}`,
      link: "/1-1",
    });
    toast.success("1:1 agendada");
  };

  const updateMeeting = async (id: string, patch: Partial<OneOnOne>) => {
    const { error } = await supabase.from("one_on_ones").update(patch as any).eq("id", id);
    if (error) toast.error("Erro ao atualizar", { description: error.message });
  };

  const completeMeeting = async (id: string) => {
    const { error } = await supabase.from("one_on_ones").update({ status: "completed" }).eq("id", id);
    if (error) toast.error("Erro", { description: error.message });
    else toast.success("1:1 marcada como realizada");
  };

  const deleteMeeting = async (id: string) => {
    const { error } = await supabase.from("one_on_ones").delete().eq("id", id);
    if (error) toast.error("Erro ao remover", { description: error.message });
    else toast.success("1:1 removida");
  };

  const addTopic = async (meeting_id: string, title: string) => {
    if (!user || !title.trim()) return;
    const { error } = await supabase
      .from("one_on_one_topics")
      .insert({ meeting_id, title: title.trim(), created_by: user.id });
    if (error) toast.error("Erro ao adicionar tópico", { description: error.message });
  };

  const toggleTopicDiscussed = async (id: string, discussed: boolean) => {
    const { error } = await supabase.from("one_on_one_topics").update({ discussed }).eq("id", id);
    if (error) toast.error("Erro", { description: error.message });
  };

  const deleteTopic = async (id: string) => {
    const { error } = await supabase.from("one_on_one_topics").delete().eq("id", id);
    if (error) toast.error("Erro", { description: error.message });
  };

  const addAction = async (
    meeting_id: string,
    payload: { title: string; assignee_id?: string | null; due_date?: string | null },
  ) => {
    if (!payload.title.trim()) return;
    const { error } = await supabase.from("one_on_one_actions").insert({
      meeting_id,
      title: payload.title.trim(),
      assignee_id: payload.assignee_id ?? null,
      due_date: payload.due_date ?? null,
    });
    if (error) toast.error("Erro ao adicionar ação", { description: error.message });
  };

  const toggleActionCompleted = async (id: string, completed: boolean) => {
    const { error } = await supabase.from("one_on_one_actions").update({ completed }).eq("id", id);
    if (error) toast.error("Erro", { description: error.message });
  };

  const deleteAction = async (id: string) => {
    const { error } = await supabase.from("one_on_one_actions").delete().eq("id", id);
    if (error) toast.error("Erro", { description: error.message });
  };

  return {
    meetings,
    directReports,
    loading,
    stats,
    createMeeting,
    updateMeeting,
    completeMeeting,
    deleteMeeting,
    addTopic,
    toggleTopicDiscussed,
    deleteTopic,
    addAction,
    toggleActionCompleted,
    deleteAction,
    reload: load,
  };
}
