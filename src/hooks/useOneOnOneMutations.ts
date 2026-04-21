import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { createNotification } from "@/hooks/useNotifications";
import { useAnnounce, useAnnounceError } from "@/hooks/useAnnounce";
import type { OneOnOne } from "./oneonone.types";

export function useOneOnOneMutations() {
  const { user } = useAuth();
  const announce = useAnnounce();
  const announceError = useAnnounceError();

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
      announceError("Erro ao agendar 1:1");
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
    setTimeout(() => announce("Reunião 1:1 agendada", "assertive"), 120);
  };

  const updateMeeting = async (id: string, patch: Partial<OneOnOne>) => {
    const { error } = await supabase.from("one_on_ones").update(patch as any).eq("id", id);
    if (error) toast.error("Erro ao atualizar", { description: error.message });
  };

  const completeMeeting = async (id: string) => {
    const { error } = await supabase.from("one_on_ones").update({ status: "completed" }).eq("id", id);
    if (error) {
      toast.error("Erro", { description: error.message });
    } else {
      toast.success("1:1 marcada como realizada");
      setTimeout(() => announce("Reunião 1:1 marcada como realizada", "assertive"), 120);
    }
  };

  const deleteMeeting = async (id: string) => {
    const { error } = await supabase.from("one_on_ones").delete().eq("id", id);
    if (error) {
      toast.error("Erro ao remover", { description: error.message });
      announceError("Erro ao remover 1:1");
    } else {
      toast.success("1:1 removida");
      setTimeout(() => announce("Reunião 1:1 removida", "assertive"), 120);
    }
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
  };
}
