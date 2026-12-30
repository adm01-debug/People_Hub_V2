import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useDepartments } from "@/hooks/useOrganization";
import { useEngagementTaxonomy } from "@/hooks/useEngagement";
import {
  useActionPlanMutations,
  type ActionPlan,
  type ActionPlanInput,
  type ActionPlanPriority,
  type ActionPlanStatus,
} from "@/hooks/useActionPlans";
import type { Survey } from "@/hooks/useClimate";
import { PRIORITY_LABEL, STATUS_LABEL } from "./planLabels";

const STATUS_OPTIONS = Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }));
const PRIORITY_OPTIONS = Object.entries(PRIORITY_LABEL).map(([value, label]) => ({ value, label }));

interface ActionPlanFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  surveys: Survey[];
  plan?: ActionPlan | null;
  /** Pré-seleções ao criar a partir de um fator crítico. */
  defaultSurveyId?: string | null;
  defaultFactorId?: string | null;
}

export function ActionPlanFormDialog({
  open,
  onOpenChange,
  surveys,
  plan,
  defaultSurveyId,
  defaultFactorId,
}: ActionPlanFormDialogProps) {
  const { savePlan } = useActionPlanMutations();
  const { data: departments = [] } = useDepartments();
  const { factors } = useEngagementTaxonomy();
  const [form, setForm] = useState<ActionPlanInput>({ title: "" });

  useEffect(() => {
    if (!open) return;
    setForm(
      plan
        ? {
            id: plan.id,
            title: plan.title,
            description: plan.description,
            survey_id: plan.survey_id,
            factor_id: plan.factor_id,
            department_id: plan.department_id,
            owner_id: plan.owner_id,
            status: plan.status,
            priority: plan.priority,
            start_date: plan.start_date,
            due_date: plan.due_date,
          }
        : {
            title: "",
            survey_id: defaultSurveyId ?? null,
            factor_id: defaultFactorId ?? null,
            status: "draft",
            priority: "medium",
          },
    );
  }, [open, plan, defaultSurveyId, defaultFactorId]);

  const set = <K extends keyof ActionPlanInput>(key: K, value: ActionPlanInput[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const submit = () => {
    if (!form.title.trim()) {
      toast.error("Informe o título do plano");
      return;
    }
    savePlan.mutate(form, { onSuccess: () => onOpenChange(false) });
  };

  const surveyOptions = surveys.map((s) => ({ value: s.id, label: s.name }));
  const factorOptions = factors.map((f) => ({ value: f.id, label: f.name }));
  const departmentOptions = departments.map((d: { id: string; name: string }) => ({ value: d.id, label: d.name }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{plan ? "Editar plano de ação" : "Novo plano de ação"}</DialogTitle>
          <DialogDescription>
            Defina responsável, prazo e prioridade. O progresso é calculado pelas tarefas concluídas.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="plan-title">Título</Label>
            <Input
              id="plan-title"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="Ex.: Reduzir sobrecarga no time de atendimento"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="plan-description">Descrição</Label>
            <Textarea
              id="plan-description"
              value={form.description ?? ""}
              onChange={(e) => set("description", e.target.value || null)}
              rows={3}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Pesquisa de clima</Label>
              <NativeSelect
                options={surveyOptions}
                placeholder="Nenhuma"
                value={form.survey_id ?? ""}
                onValueChange={(v) => set("survey_id", v || null)}
                aria-label="Pesquisa de clima"
              />
            </div>
            <div className="space-y-1">
              <Label>Fator</Label>
              <NativeSelect
                options={factorOptions}
                placeholder="Nenhum"
                value={form.factor_id ?? ""}
                onValueChange={(v) => set("factor_id", v || null)}
                aria-label="Fator de engajamento"
              />
            </div>
            <div className="space-y-1">
              <Label>Departamento</Label>
              <NativeSelect
                options={departmentOptions}
                placeholder="Todos"
                value={form.department_id ?? ""}
                onValueChange={(v) => set("department_id", v || null)}
                aria-label="Departamento"
              />
            </div>
            <div className="space-y-1">
              <Label>Status</Label>
              <NativeSelect
                options={STATUS_OPTIONS}
                value={form.status ?? "draft"}
                onValueChange={(v) => set("status", v as ActionPlanStatus)}
                aria-label="Status do plano"
              />
            </div>
            <div className="space-y-1">
              <Label>Prioridade</Label>
              <NativeSelect
                options={PRIORITY_OPTIONS}
                value={form.priority ?? "medium"}
                onValueChange={(v) => set("priority", v as ActionPlanPriority)}
                aria-label="Prioridade do plano"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="plan-start">Início</Label>
              <Input
                id="plan-start"
                type="date"
                value={form.start_date ?? ""}
                onChange={(e) => set("start_date", e.target.value || null)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="plan-due">Prazo</Label>
              <Input
                id="plan-due"
                type="date"
                value={form.due_date ?? ""}
                onChange={(e) => set("due_date", e.target.value || null)}
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={savePlan.isPending}>
            {savePlan.isPending ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}