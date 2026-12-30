import { useEffect, useState } from "react";
import { CalendarDays, ClipboardList, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { formatLocalDateBR } from "@/lib/dates";
import { computeTaskProgress, displayProgress, type ActionPlan } from "@/hooks/useActionPlans";

export const STATUS_LABEL: Record<string, string> = {
  draft: "Rascunho",
  active: "Em andamento",
  paused: "Pausado",
  completed: "Concluído",
  cancelled: "Cancelado",
};

export const PRIORITY_LABEL: Record<string, string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
  critical: "Crítica",
};

interface PlanCardProps {
  plan: ActionPlan;
  onEdit: () => void;
  onDelete: () => void;
  onToggleTask: (taskId: string, completed: boolean) => void;
  onDeleteTask: (taskId: string) => void;
  onAddTask: (title: string) => void;
}

export function PlanCard({ plan, onEdit, onDelete, onToggleTask, onDeleteTask, onAddTask }: PlanCardProps) {
  const [title, setTitle] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const progress = displayProgress(plan);
  const counts = computeTaskProgress(plan.tasks);

  useEffect(() => {
    if (!localError) return;
    const id = window.setTimeout(() => setLocalError(null), 4000);
    return () => window.clearTimeout(id);
  }, [localError]);

  const submit = () => {
    const value = title.trim();
    if (!value) {
      setLocalError("Informe o título da tarefa");
      return;
    }
    onAddTask(value);
    setTitle("");
  };

  return (
    <Card>
      <CardHeader className="space-y-2 pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base">{plan.title}</CardTitle>
          <div className="flex shrink-0 gap-1">
            <Badge variant={plan.status === "completed" ? "default" : "secondary"}>
              {STATUS_LABEL[plan.status]}
            </Badge>
            <Badge variant={plan.priority === "critical" ? "destructive" : "outline"}>
              {PRIORITY_LABEL[plan.priority]}
            </Badge>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {plan.due_date && (
            <span className="flex items-center gap-1">
              <CalendarDays className="h-3 w-3" aria-hidden />
              {formatLocalDateBR(plan.due_date)}
            </span>
          )}
          <span className="flex items-center gap-1">
            <ClipboardList className="h-3 w-3" aria-hidden />
            {counts.done}/{counts.total} tarefas
          </span>
          <span className="ml-auto">{progress}%</span>
        </div>
        {plan.description && <p className="text-sm text-muted-foreground">{plan.description}</p>}
      </CardHeader>
      <CardContent className="space-y-3">
        <Progress value={progress} aria-label={`Progresso do plano ${progress}%`} />
        <ul className="space-y-1">
          {plan.tasks.map((task) => (
            <li key={task.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={task.completed}
                onChange={(e) => onToggleTask(task.id, e.target.checked)}
                aria-label={`Concluir tarefa ${task.title}`}
                className="h-4 w-4 shrink-0 rounded border-input accent-primary"
              />
              <span className={task.completed ? "line-through text-muted-foreground" : ""}>
                {task.title}
              </span>
              {task.due_date && (
                <span className="ml-auto text-xs text-muted-foreground">
                  {formatLocalDateBR(task.due_date)}
                </span>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0"
                aria-label={`Remover tarefa ${task.title}`}
                onClick={() => onDeleteTask(task.id)}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </li>
          ))}
        </ul>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nova tarefa"
            aria-label="Nova tarefa"
          />
          <Button type="submit" size="sm" variant="outline">
            Adicionar
          </Button>
        </form>
        {localError && (
          <p role="alert" className="text-xs text-destructive">
            {localError}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onEdit}>
            Editar
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive"
            aria-label={`Excluir plano ${plan.title}`}
            onClick={onDelete}
          >
            <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden />
            Excluir
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}