import { useMemo, useState } from "react";
import { CalendarDays, ClipboardList, Plus, Trash2, Target, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/ui/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { formatLocalDateBR } from "@/lib/dates";
import type { Survey } from "@/hooks/useClimate";
import {
  computeTaskProgress,
  displayProgress,
  useActionPlanMutations,
  useActionPlans,
  type ActionPlan,
  type ActionPlanPriority,
  type ActionPlanStatus,
} from "@/hooks/useActionPlans";
import { ActionPlanFormDialog } from "./ActionPlanFormDialog";

const STATUS_LABEL: Record<ActionPlanStatus, string> = {
  draft: "Rascunho",
  active: "Em andamento",
  paused: "Pausado",
  completed: "Concluído",
  cancelled: "Cancelado",
};

const PRIORITY_LABEL: Record<ActionPlanPriority, string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
  critical: "Crítica",
};

const STATUS_OPTIONS = [
  { value: "all", label: "Todos os status" },
  ...Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label })),
];

const PRIORITY_OPTIONS = [
  { value: "all", label: "Todas as prioridades" },
  ...Object.entries(PRIORITY_LABEL).map(([value, label]) => ({ value, label })),
];

interface ActionPlansTabProps {
  surveys: Survey[];
}

export function ActionPlansTab({ surveys }: ActionPlansTabProps) {
  const [surveyFilter, setSurveyFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);

  const { plans, loading, error } = useActionPlans(surveyFilter === "all" ? null : surveyFilter);
  const { deletePlan, saveTask, toggleTask, deleteTask } = useActionPlanMutations();

  const filtered = useMemo(
    () =>
      plans.filter(
        (p) =>
          (statusFilter === "all" || p.status === statusFilter) &&
          (priorityFilter === "all" || p.priority === priorityFilter),
      ),
    [plans, statusFilter, priorityFilter],
  );

  const surveyOptions = [
    { value: "all", label: "Todas as pesquisas" },
    ...surveys.map((s) => ({ value: s.id, label: s.name })),
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect
          options={surveyOptions}
          value={surveyFilter}
          onValueChange={setSurveyFilter}
          triggerClassName="w-56"
        />
        <NativeSelect
          options={STATUS_OPTIONS}
          value={statusFilter}
          onValueChange={setStatusFilter}
          triggerClassName="w-44"
        />
        <NativeSelect
          options={PRIORITY_OPTIONS}
          value={priorityFilter}
          onValueChange={setPriorityFilter}
          triggerClassName="w-44"
        />
        <Button size="sm" className="ml-auto" onClick={() => setDialogOpen(true)}>
          <Plus className="mr-1 h-4 w-4" aria-hidden /> Novo plano
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error.message}
        </p>
      )}

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          illustration="target"
          icon={Target}
          title="Nenhum plano de ação"
          description="Crie planos a partir de um fator crítico do termômetro de engajamento para transformar o diagnóstico em ação."
          cta="Criar plano de ação"
          onAction={() => setDialogOpen(true)}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              onDelete={() => deletePlan.mutate(plan.id)}
              onToggleTask={(taskId, completed) => {
                const task = plan.tasks.find((t) => t.id === taskId);
                if (task) toggleTask.mutate({ task, completed });
              }}
              onDeleteTask={(taskId) => deleteTask.mutate(taskId)}
              onAddTask={(title) => saveTask.mutate({ plan_id: plan.id, title })}
            />
          ))}
        </div>
      )}

      <ActionPlanFormDialog open={dialogOpen} onOpenChange={setDialogOpen} surveys={surveys} />
    </div>
  );
}

interface PlanCardProps {
  plan: ActionPlan;
  onDelete: () => void;
  onToggleTask: (taskId: string, completed: boolean) => void;
  onDeleteTask: (taskId: string) => void;
  onAddTask: (title: string) => void;
}

function PlanCard({ plan, onDelete, onToggleTask, onDeleteTask, onAddTask }: PlanCardProps) {
  const [newTask, setNewTask] = useState("");
  const progress = displayProgress(plan);
  const counts = computeTaskProgress(plan.tasks);

  const submitTask = () => {
    if (!newTask.trim()) return;
    onAddTask(newTask.trim());
    setNewTask("");
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
        <div className="space-y-1">
          <CardTitle className="text-base">{plan.title}</CardTitle>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={plan.status === "completed" ? "default" : "secondary"}>
              {STATUS_LABEL[plan.status]}
            </Badge>
            <Badge variant={plan.priority === "critical" ? "destructive" : "outline"}>
              {PRIORITY_LABEL[plan.priority]}
            </Badge>
            {plan.due_date && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <CalendarDays className="h-3 w-3" aria-hidden />
                {formatLocalDateBR(plan.due_date)}
              </span>
            )}
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <ClipboardList className="h-3 w-3" aria-hidden />
              {counts.done}/{counts.total} tarefas
            </span>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Excluir plano ${plan.title}`}
          onClick={onDelete}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {plan.description && <p className="text-sm text-muted-foreground">{plan.description}</p>}
        <div className="space-y-1" aria-label={`Progresso do plano: ${progress}%`}>
          <Progress value={progress} />
          <p className="text-right text-xs text-muted-foreground">{progress}%</p>
        </div>
        <ul className="space-y-1">
          {plan.tasks.map((task) => (
            <li key={task.id} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={task.completed}
                onCheckedChange={(v) => onToggleTask(task.id, v === true)}
                aria-label={`Concluir tarefa ${task.title}`}
              />
              <span className={task.completed ? "line-through text-muted-foreground" : ""}>
                {task.title}
              </span>
              {task.due_date && (
                <span className="text-xs text-muted-foreground">{formatLocalDateBR(task.due_date)}</span>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="ml-auto h-7 w-7"
                aria-label={`Remover tarefa ${task.title}`}
                onClick={() => onDeleteTask(task.id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <UserRound className="h-4 w-4 text-muted-foreground" aria-hidden />
          <input
            className="h-9 flex-1 rounded-md border border-input bg-background px-3 text-sm"
            placeholder="Nova tarefa"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submitTask();
            }}
            aria-label="Nova tarefa"
          />
          <Button size="sm" variant="outline" onClick={submitTask}>
            Adicionar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}