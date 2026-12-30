import { useEffect, useMemo, useState } from "react";
import { Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useActionPlanMutations, useActionPlans, type ActionPlan } from "@/hooks/useActionPlans";
import type { Survey } from "@/hooks/useClimate";
import { ActionPlanFormDialog } from "./ActionPlanFormDialog";
import { PlanCard } from "./PlanCard";
import { PRIORITY_LABEL, STATUS_LABEL } from "./planLabels";

const STATUS_OPTIONS = Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }));
const PRIORITY_OPTIONS = Object.entries(PRIORITY_LABEL).map(([value, label]) => ({ value, label }));

interface ActionPlansTabProps {
  surveys: Survey[];
  initialSurveyId?: string;
  initialFactorId?: string;
  onSeedConsumed?: () => void;
}

export function ActionPlansTab({
  surveys,
  initialSurveyId,
  initialFactorId,
  onSeedConsumed,
}: ActionPlansTabProps) {
  const [surveyId, setSurveyId] = useState<string>(initialSurveyId ?? "");
  const [status, setStatus] = useState<string>("all");
  const [priority, setPriority] = useState<string>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ActionPlan | null>(null);
  const [seed, setSeed] = useState<{ surveyId?: string; factorId?: string } | null>(null);

  const { plans, loading, error } = useActionPlans(surveyId || null);
  const { deletePlan, toggleTask, deleteTask, saveTask } = useActionPlanMutations();

  // Deep-link vindo de "Pilares": abre o formulário já apontando para o fator crítico.
  useEffect(() => {
    if (!initialFactorId) return;
    setSurveyId(initialSurveyId ?? "");
    setSeed({ surveyId: initialSurveyId, factorId: initialFactorId });
    setEditing(null);
    setFormOpen(true);
    onSeedConsumed?.();
  }, [initialFactorId, initialSurveyId, onSeedConsumed]);

  const filtered = useMemo(
    () =>
      plans.filter(
        (p) =>
          (status === "all" || p.status === status) &&
          (priority === "all" || p.priority === priority),
      ),
    [plans, status, priority],
  );

  const openNew = () => {
    setEditing(null);
    setSeed(null);
    setFormOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[180px] flex-1">
          <NativeSelect
            options={surveys.map((s) => ({ value: s.id, label: s.name }))}
            placeholder="Todas as pesquisas"
            value={surveyId}
            onValueChange={setSurveyId}
            aria-label="Filtrar por pesquisa"
          />
        </div>
        <NativeSelect
          options={[{ value: "all", label: "Todos os status" }, ...STATUS_OPTIONS]}
          value={status}
          onValueChange={setStatus}
          aria-label="Filtrar por status"
          triggerClassName="w-[170px]"
        />
        <NativeSelect
          options={[{ value: "all", label: "Todas as prioridades" }, ...PRIORITY_OPTIONS]}
          value={priority}
          onValueChange={setPriority}
          aria-label="Filtrar por prioridade"
          triggerClassName="w-[180px]"
        />
        <Button onClick={openNew}>Novo plano</Button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          Não foi possível carregar os planos de ação: {error.message}
        </p>
      )}

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Target}
          illustration="target"
          title="Nenhum plano de ação"
          description="Planos de ação transformam fatores críticos de clima em tarefas com responsável e prazo. Você só vê planos dos quais é responsável, criador ou gestor do time."
          cta="Criar plano de ação"
          onAction={openNew}
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {filtered.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              onEdit={() => {
                setEditing(plan);
                setSeed(null);
                setFormOpen(true);
              }}
              onDelete={() => deletePlan.mutate(plan.id)}
              onToggleTask={(taskId, completed) => {
                const task = plan.tasks.find((t) => t.id === taskId);
                if (task) toggleTask.mutate({ task, completed });
              }}
              onDeleteTask={(taskId) => deleteTask.mutate(taskId)}
              onAddTask={(title) =>
                saveTask.mutate({ plan_id: plan.id, title, position: plan.tasks.length })
              }
            />
          ))}
        </div>
      )}

      <ActionPlanFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        surveys={surveys}
        plan={editing}
        defaultSurveyId={seed?.surveyId}
        defaultFactorId={seed?.factorId}
      />
    </div>
  );
}