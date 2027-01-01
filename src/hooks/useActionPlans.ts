import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAnnounceError, useAnnounceSuccess } from "@/hooks/useAnnounce";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { createNotification } from "@/hooks/useNotifications";
import type { Database } from "@/integrations/supabase/types";

export type ActionPlanStatus = Database["public"]["Enums"]["action_plan_status"];
export type ActionPlanPriority = Database["public"]["Enums"]["action_plan_priority"];

export interface ActionPlanTask {
  id: string;
  plan_id: string;
  title: string;
  description: string | null;
  assignee_id: string | null;
  status: ActionPlanStatus;
  priority: ActionPlanPriority;
  due_date: string | null;
  completed: boolean;
  completed_at: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface ActionPlan {
  id: string;
  title: string;
  description: string | null;
  survey_id: string | null;
  factor_id: string | null;
  department_id: string | null;
  owner_id: string | null;
  status: ActionPlanStatus;
  priority: ActionPlanPriority;
  start_date: string | null;
  due_date: string | null;
  progress: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  tasks: ActionPlanTask[];
}

export interface ActionPlanInput {
  id?: string;
  title: string;
  description?: string | null;
  survey_id?: string | null;
  factor_id?: string | null;
  department_id?: string | null;
  owner_id?: string | null;
  status?: ActionPlanStatus;
  priority?: ActionPlanPriority;
  start_date?: string | null;
  due_date?: string | null;
}

export interface ActionPlanTaskInput {
  id?: string;
  plan_id: string;
  title: string;
  description?: string | null;
  assignee_id?: string | null;
  status?: ActionPlanStatus;
  priority?: ActionPlanPriority;
  due_date?: string | null;
  completed?: boolean;
  position?: number;
}

const PLAN_COLUMNS =
  "id, title, description, survey_id, factor_id, department_id, owner_id, status, priority, start_date, due_date, progress, created_by, created_at, updated_at";
const TASK_COLUMNS =
  "id, plan_id, title, description, assignee_id, status, priority, due_date, completed, completed_at, position, created_at, updated_at";

export const actionPlanKeys = {
  all: ["action-plans"] as const,
  list: (surveyId?: string | null) =>
    [...actionPlanKeys.all, "list", surveyId ?? "all"] as const,
  tasks: (planId: string) => [...actionPlanKeys.all, "tasks", planId] as const,
};

export interface ActionPlanProgress {
  total: number;
  done: number;
  percent: number;
}

/**
 * Progresso exibido na UI. O valor autoritativo vem do banco (`recalc_action_plan_progress`),
 * mas durante uma mutação otimista a lista de tarefas fica defasada — derivamos das tarefas
 * quando o plano as traz carregadas e caímos no `progress` persistido quando não há tarefas.
 */
export function computeTaskProgress(tasks: ActionPlanTask[]): ActionPlanProgress {
  const total = tasks.length;
  const done = tasks.reduce((acc, t) => acc + (t.completed ? 1 : 0), 0);
  return { total, done, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

export function displayProgress(plan: ActionPlan): number {
  if (plan.tasks.length > 0) return computeTaskProgress(plan.tasks).percent;
  return Math.max(0, Math.min(100, Number(plan.progress) || 0));
}

function mapTask(row: Record<string, unknown>): ActionPlanTask {
  return {
    id: row.id as string,
    plan_id: row.plan_id as string,
    title: row.title as string,
    description: (row.description as string | null) ?? null,
    assignee_id: (row.assignee_id as string | null) ?? null,
    status: (row.status as ActionPlanStatus) ?? "draft",
    priority: (row.priority as ActionPlanPriority) ?? "medium",
    due_date: (row.due_date as string | null) ?? null,
    completed: Boolean(row.completed),
    completed_at: (row.completed_at as string | null) ?? null,
    position: Number(row.position) || 0,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
  };
}

export function mapPlan(row: Record<string, unknown>): ActionPlan {
  const rawTasks = row.action_plan_tasks;
  const tasks = Array.isArray(rawTasks) ? (rawTasks as Record<string, unknown>[]) : [];
  return {
    id: row.id as string,
    title: row.title as string,
    description: (row.description as string | null) ?? null,
    survey_id: (row.survey_id as string | null) ?? null,
    factor_id: (row.factor_id as string | null) ?? null,
    department_id: (row.department_id as string | null) ?? null,
    owner_id: (row.owner_id as string | null) ?? null,
    status: (row.status as ActionPlanStatus) ?? "draft",
    priority: (row.priority as ActionPlanPriority) ?? "medium",
    start_date: (row.start_date as string | null) ?? null,
    due_date: (row.due_date as string | null) ?? null,
    progress: Number(row.progress) || 0,
    created_by: (row.created_by as string | null) ?? null,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
    tasks: tasks.map(mapTask).sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at)),
  };
}

async function fetchActionPlans(surveyId?: string | null): Promise<ActionPlan[]> {
  let query = supabase
    .from("action_plans")
    .select(`${PLAN_COLUMNS}, action_plan_tasks(${TASK_COLUMNS})`)
    .order("created_at", { ascending: false })
    .limit(200);
  if (surveyId) query = query.eq("survey_id", surveyId);
  const { data, error } = await query;
  if (error) throw error;
  return ((data as Record<string, unknown>[] | null) ?? []).map(mapPlan);
}

export function useActionPlans(surveyId?: string | null) {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: actionPlanKeys.list(surveyId),
    queryFn: () => fetchActionPlans(surveyId),
    enabled: !!user,
    staleTime: 30_000,
    meta: { errorToast: "Erro ao carregar planos de ação" },
  });

  return {
    plans: query.data ?? [],
    loading: query.isPending,
    error: query.error as Error | null,
    refetch: query.refetch,
  };
}

async function notifyAssignee(userId: string | null | undefined, title: string, message: string) {
  if (!userId) return;
  await createNotification({
    userId,
    type: "climate",
    title,
    message: message.slice(0, 120),
    link: "/clima",
    silent: true,
  });
}

export function useActionPlanMutations() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const announceSuccess = useAnnounceSuccess();
  const announceError = useAnnounceError();

  const invalidate = useCallback(() => {
    qc.invalidateQueries({ queryKey: actionPlanKeys.all });
  }, [qc]);

  const savePlan = useMutation({
    mutationFn: async (input: ActionPlanInput) => {
      if (!user) throw new Error("Não autenticado");
      if (!input.title.trim()) throw new Error("Informe o título do plano");
      const payload = {
        title: input.title.trim(),
        description: input.description ?? null,
        survey_id: input.survey_id ?? null,
        factor_id: input.factor_id ?? null,
        department_id: input.department_id ?? null,
        owner_id: input.owner_id ?? null,
        status: input.status ?? "draft",
        priority: input.priority ?? "medium",
        start_date: input.start_date ?? null,
        due_date: input.due_date ?? null,
      };
      if (input.id) {
        const { error } = await supabase.from("action_plans").update(payload).eq("id", input.id);
        if (error) throw error;
        return { id: input.id, created: false as const, payload };
      }
      const { data, error } = await supabase
        .from("action_plans")
        .insert({ ...payload, created_by: user.id })
        .select("id")
        .single();
      if (error) throw error;
      return { id: data.id as string, created: true as const, payload };
    },
    onSuccess: async (res) => {
      invalidate();
      toast.success(res.created ? "Plano de ação criado" : "Plano de ação atualizado");
      announceSuccess(res.created ? "Plano de ação criado" : "Plano de ação atualizado");
      if (res.created && res.payload.owner_id !== user?.id) {
        await notifyAssignee(
          res.payload.owner_id,
          "Você é responsável por um novo plano de ação",
          res.payload.title,
        );
      }
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erro ao salvar plano de ação");
      announceError("Erro ao salvar plano de ação");
    },
  });

  const deletePlan = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("action_plans").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: () => {
      invalidate();
      toast.success("Plano de ação excluído");
      announceSuccess("Plano de ação excluído");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erro ao excluir plano de ação");
      announceError("Erro ao excluir plano de ação");
    },
  });

  const saveTask = useMutation({
    mutationFn: async (input: ActionPlanTaskInput) => {
      if (!input.title.trim()) throw new Error("Informe o título da tarefa");
      const payload = {
        plan_id: input.plan_id,
        title: input.title.trim(),
        description: input.description ?? null,
        assignee_id: input.assignee_id ?? null,
        status: input.status ?? "draft",
        priority: input.priority ?? "medium",
        due_date: input.due_date ?? null,
        completed: input.completed ?? false,
        position: input.position ?? 0,
      };
      if (input.id) {
        const { error } = await supabase.from("action_plan_tasks").update(payload).eq("id", input.id);
        if (error) throw error;
        return { created: false as const, payload };
      }
      const { error } = await supabase.from("action_plan_tasks").insert(payload);
      if (error) throw error;
      return { created: true as const, payload };
    },
    onSuccess: async (res) => {
      invalidate();
      if (res.created) {
        await notifyAssignee(
          res.payload.assignee_id,
          "Nova tarefa em plano de ação",
          res.payload.title,
        );
      }
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erro ao salvar tarefa");
      announceError("Erro ao salvar tarefa");
    },
  });

  const toggleTask = useMutation({
    mutationFn: async ({ task, completed }: { task: ActionPlanTask; completed: boolean }) => {
      const { error } = await supabase
        .from("action_plan_tasks")
        .update({ completed })
        .eq("id", task.id);
      if (error) throw error;
    },
    onSuccess: () => {
      // O progresso do plano é recalculado por trigger no banco; invalidar traz o valor novo.
      invalidate();
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erro ao atualizar tarefa");
      announceError("Erro ao atualizar tarefa");
    },
  });

  const deleteTask = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("action_plan_tasks").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: () => {
      invalidate();
      toast.success("Tarefa removida");
      announceSuccess("Tarefa removida");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erro ao remover tarefa");
      announceError("Erro ao remover tarefa");
    },
  });

  return { savePlan, deletePlan, saveTask, toggleTask, deleteTask };
}