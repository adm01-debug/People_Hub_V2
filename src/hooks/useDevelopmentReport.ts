import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { parseLocalDate } from "@/lib/dates";
import { asArray } from "@/lib/rpc";

export interface DevReportFilters {
  from: string; // ISO date YYYY-MM-DD
  to: string; // ISO date YYYY-MM-DD
  department: string; // "" = all
  ownerId: string; // "" = all
}

interface EnrollmentRow {
  id: string;
  user_id: string;
  status: string;
  enrolled_at: string;
  completed_at: string | null;
  user?: {
    id: string;
    full_name: string;
    department: string | null;
  } | null;
}

interface PdiActionRow {
  id: string;
  plan_id: string;
  completed: boolean;
  completed_at: string | null;
  due_date: string | null;
  created_at: string;
  plan?: {
    id: string;
    employee_id: string;
    employee?: {
      id: string;
      full_name: string;
      department: string | null;
    } | null;
  } | null;
}

export interface DevReportData {
  loading: boolean;
  error: string | null;
  refetch: () => void;
  // Raw counts
  enrollments: EnrollmentRow[];
  actions: PdiActionRow[];
  // Filter options
  departments: string[];
  owners: { id: string; name: string }[];
  // KPIs
  kpis: {
    enrollmentsCount: number;
    completionsCount: number;
    completionRate: number; // 0–100
    pdiCompletedCount: number;
    pdiOverdueCount: number;
  };
  // Charts
  completionsByMonth: { month: string; treino: number; pdi: number }[];
  topOwners: { name: string; total: number }[];
  byDepartment: { department: string; concluido: number; pendente: number }[];
  pdiStatus: { name: string; value: number; key: string }[];
}

const MONTHS_PT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function inRange(iso: string | null | undefined, from: string, to: string): boolean {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  const f = new Date(`${from}T00:00:00`).getTime();
  const tt = new Date(`${to}T23:59:59`).getTime();
  return t >= f && t <= tt;
}

export function useDevelopmentReport(filters: DevReportFilters): DevReportData {
  const [enrollments, setEnrollments] = useState<EnrollmentRow[]>([]);
  const [actions, setActions] = useState<PdiActionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [enrollRes, actionsRes] = await Promise.all([
      supabase
        .from("training_enrollments")
        .select(
          "id, user_id, status, enrolled_at, completed_at, user:profiles!training_enrollments_user_id_fkey(id, full_name, department)"
        )
        .order("enrolled_at", { ascending: false })
        .limit(1000),
      supabase
        .from("pdi_actions")
        .select(
          "id, plan_id, completed, completed_at, due_date, created_at, plan:pdi_plans!pdi_actions_plan_id_fkey(id, employee_id, employee:profiles!pdi_plans_employee_id_fkey(id, full_name, department))"
        )
        .order("created_at", { ascending: false })
        .limit(1000),
    ]);

    // Fronteira banco -> UI: sem leitura de error, uma falha vira lista vazia
    // e o relatorio aparece zerado como se nao houvesse dado.
    const failure = enrollRes.error ?? actionsRes.error;
    if (failure) {
      setEnrollments([]);
      setActions([]);
      setError(failure.message || "Erro desconhecido ao carregar o relatório");
      setLoading(false);
      return;
    }

    setEnrollments(asArray<EnrollmentRow>(enrollRes.data));
    setActions(asArray<PdiActionRow>(actionsRes.data));
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  // Filter options derived from raw data (before period filter)
  const departments = useMemo(() => {
    const set = new Set<string>();
    enrollments.forEach((e) => {
      if (e.user?.department) set.add(e.user.department);
    });
    actions.forEach((a) => {
      const d = a.plan?.employee?.department;
      if (d) set.add(d);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [enrollments, actions]);

  const owners = useMemo(() => {
    const map = new Map<string, string>();
    enrollments.forEach((e) => {
      if (e.user?.id && e.user?.full_name) map.set(e.user.id, e.user.full_name);
    });
    actions.forEach((a) => {
      const emp = a.plan?.employee;
      if (emp?.id && emp.full_name) map.set(emp.id, emp.full_name);
    });
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [enrollments, actions]);

  // Apply filters
  const filteredEnrollments = useMemo(() => {
    return enrollments.filter((e) => {
      if (filters.department && e.user?.department !== filters.department) return false;
      if (filters.ownerId && e.user_id !== filters.ownerId) return false;
      return true;
    });
  }, [enrollments, filters.department, filters.ownerId]);

  const filteredActions = useMemo(() => {
    return actions.filter((a) => {
      const dept = a.plan?.employee?.department ?? null;
      if (filters.department && dept !== filters.department) return false;
      if (filters.ownerId && a.plan?.employee_id !== filters.ownerId) return false;
      return true;
    });
  }, [actions, filters.department, filters.ownerId]);

  // KPIs (period-bounded)
  const kpis = useMemo(() => {
    const enrollmentsInPeriod = filteredEnrollments.filter((e) =>
      inRange(e.enrolled_at, filters.from, filters.to)
    );
    const completionsInPeriod = filteredEnrollments.filter((e) =>
      inRange(e.completed_at, filters.from, filters.to)
    );
    const pdiCompleted = filteredActions.filter(
      (a) => a.completed && inRange(a.completed_at, filters.from, filters.to)
    );
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const pdiOverdue = filteredActions.filter((a) => {
      if (a.completed) return false;
      const due = parseLocalDate(a.due_date);
      return due !== null && due.getTime() < today.getTime();
    });
    const enrollmentsCount = enrollmentsInPeriod.length;
    const completionsCount = completionsInPeriod.length;
    const rate =
      enrollmentsCount === 0
        ? 0
        : Math.round((completionsCount / enrollmentsCount) * 100);
    return {
      enrollmentsCount,
      completionsCount,
      completionRate: rate,
      pdiCompletedCount: pdiCompleted.length,
      pdiOverdueCount: pdiOverdue.length,
    };
  }, [filteredEnrollments, filteredActions, filters.from, filters.to]);

  // Completions by month — last 6 months ending at filters.to
  const completionsByMonth = useMemo(() => {
    const end = new Date(`${filters.to}T00:00:00`);
    const buckets: { key: string; label: string; treino: number; pdi: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(end.getFullYear(), end.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      buckets.push({ key, label: `${MONTHS_PT[d.getMonth()]}/${String(d.getFullYear()).slice(2)}`, treino: 0, pdi: 0 });
    }
    const bucketIndex = (iso: string) => {
      const d = new Date(iso);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      return buckets.findIndex((b) => b.key === key);
    };
    filteredEnrollments.forEach((e) => {
      if (!e.completed_at) return;
      const idx = bucketIndex(e.completed_at);
      if (idx >= 0) buckets[idx].treino += 1;
    });
    filteredActions.forEach((a) => {
      if (!a.completed || !a.completed_at) return;
      const idx = bucketIndex(a.completed_at);
      if (idx >= 0) buckets[idx].pdi += 1;
    });
    return buckets.map((b) => ({ month: b.label, treino: b.treino, pdi: b.pdi }));
  }, [filteredEnrollments, filteredActions, filters.to]);

  // Top 5 owners by completed (training + PDI) in period
  const topOwners = useMemo(() => {
    const counts = new Map<string, { name: string; total: number }>();
    filteredEnrollments.forEach((e) => {
      if (!e.completed_at || !inRange(e.completed_at, filters.from, filters.to)) return;
      const id = e.user?.id;
      const name = e.user?.full_name;
      if (!id || !name) return;
      const cur = counts.get(id) ?? { name, total: 0 };
      cur.total += 1;
      counts.set(id, cur);
    });
    filteredActions.forEach((a) => {
      if (!a.completed || !a.completed_at || !inRange(a.completed_at, filters.from, filters.to)) return;
      const id = a.plan?.employee_id;
      const name = a.plan?.employee?.full_name;
      if (!id || !name) return;
      const cur = counts.get(id) ?? { name, total: 0 };
      cur.total += 1;
      counts.set(id, cur);
    });
    return Array.from(counts.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [filteredEnrollments, filteredActions, filters.from, filters.to]);

  // Distribution by department — concluído (training+pdi completed in period) vs pendente
  const byDepartment = useMemo(() => {
    const map = new Map<string, { concluido: number; pendente: number }>();
    const ensure = (dep: string | null) => {
      const key = dep || "Sem departamento";
      if (!map.has(key)) map.set(key, { concluido: 0, pendente: 0 });
      return map.get(key)!;
    };
    filteredEnrollments.forEach((e) => {
      const bucket = ensure(e.user?.department ?? null);
      const isCompleted = e.completed_at && inRange(e.completed_at, filters.from, filters.to);
      if (isCompleted) bucket.concluido += 1;
      else bucket.pendente += 1;
    });
    filteredActions.forEach((a) => {
      const bucket = ensure(a.plan?.employee?.department ?? null);
      const isCompleted = a.completed && a.completed_at && inRange(a.completed_at, filters.from, filters.to);
      if (isCompleted) bucket.concluido += 1;
      else bucket.pendente += 1;
    });
    return Array.from(map.entries())
      .map(([department, v]) => ({ department, ...v }))
      .sort((a, b) => b.concluido + b.pendente - (a.concluido + a.pendente));
  }, [filteredEnrollments, filteredActions, filters.from, filters.to]);

  // PDI action status pie
  const pdiStatus = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let completed = 0;
    let pendingOnTime = 0;
    let overdue = 0;
    let noDue = 0;
    filteredActions.forEach((a) => {
      if (a.completed) {
        completed += 1;
        return;
      }
      const due = parseLocalDate(a.due_date);
      if (!due) {
        noDue += 1;
      } else if (due.getTime() < today.getTime()) {
        overdue += 1;
      } else {
        pendingOnTime += 1;
      }
    });
    return [
      { key: "completed", name: "Concluída", value: completed },
      { key: "pending", name: "Pendente no prazo", value: pendingOnTime },
      { key: "overdue", name: "Atrasada", value: overdue },
      { key: "noDue", name: "Sem prazo", value: noDue },
    ];
  }, [filteredActions]);

  return {
    loading,
    error,
    refetch: fetchAll,
    enrollments: filteredEnrollments,
    actions: filteredActions,
    departments,
    owners,
    kpis,
    completionsByMonth,
    topOwners,
    byDepartment,
    pdiStatus,
  };
}
