import { describe, expect, it } from "vitest";
import {
  computeTaskProgress,
  displayProgress,
  mapPlan,
  type ActionPlan,
  type ActionPlanTask,
} from "@/hooks/useActionPlans";

function makeTask(over: Partial<ActionPlanTask> = {}): ActionPlanTask {
  return {
    id: over.id ?? "t1",
    plan_id: "p1",
    title: over.title ?? "Tarefa",
    description: null,
    assignee_id: null,
    status: over.completed ? "completed" : "active",
    priority: "medium",
    due_date: null,
    completed: over.completed ?? false,
    completed_at: null,
    position: over.position ?? 0,
    created_at: over.created_at ?? "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...over,
  };
}

describe("computeTaskProgress", () => {
  it("devolve zero quando não há tarefas", () => {
    expect(computeTaskProgress([])).toEqual({ total: 0, done: 0, percent: 0 });
  });

  it("arredonda o percentual concluído", () => {
    expect(
      computeTaskProgress([makeTask({ completed: true }), makeTask({ completed: true }), makeTask()]),
    ).toEqual({ total: 3, done: 2, percent: 67 });
  });
});

describe("displayProgress", () => {
  it("usa o progresso persistido quando ainda não há tarefas carregadas", () => {
    const plan = { progress: 42.5, tasks: [] } as unknown as ActionPlan;
    expect(displayProgress(plan)).toBe(42.5);
  });

  it("clampa valores fora da faixa 0–100", () => {
    const plan = { progress: 130, tasks: [] } as unknown as ActionPlan;
    expect(displayProgress(plan)).toBe(100);
  });

  it("prioriza a contagem das tarefas quando existem", () => {
    const plan = {
      progress: 10,
      tasks: [makeTask({ id: "a", completed: true }), makeTask({ id: "b" })],
    } as unknown as ActionPlan;
    expect(displayProgress(plan)).toBe(50);
  });
});

describe("mapPlan", () => {
  it("normaliza campos ausentes do registro da view", () => {
    const plan = mapPlan({ id: "p1", title: "Reduzir turnover" });
    expect(plan).toMatchObject({
      id: "p1",
      title: "Reduzir turnover",
      status: "draft",
      priority: "medium",
      progress: 0,
      tasks: [],
      survey_id: null,
      owner_id: null,
    });
  });

  it("ordena as tarefas por posição", () => {
    const plan = mapPlan({
      id: "p1",
      title: "Plano",
      action_plan_tasks: [
        { id: "c", plan_id: "p1", title: "Terceira", position: 2 },
        { id: "a", plan_id: "p1", title: "Primeira", position: 0 },
        { id: "b", plan_id: "p1", title: "Segunda", position: 1 },
      ],
    });
    expect(plan.tasks.map((t) => t.id)).toEqual(["a", "b", "c"]);
  });

  it("ignora relação de tarefas em formato inesperado", () => {
    const plan = mapPlan({ id: "p1", title: "Plano", action_plan_tasks: null });
    expect(plan.tasks).toEqual([]);
  });
});