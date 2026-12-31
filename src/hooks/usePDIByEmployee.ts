import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { usePDIList } from "./usePDIList";
import { parseLocalDate } from "@/lib/dates";
import type { PDIPlan } from "./pdi.types";

export type PDIEmployeeProfile = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  job_title: string | null;
  manager_id: string | null;
};

export type PDIEmployeeMetrics = {
  totalPlans: number;
  activePlans: number;
  completedPlans: number;
  cancelledPlans: number;
  totalActions: number;
  doneActions: number;
  pendingActions: number;
  overdueActions: number;
  /** Weighted average progress across active plans (0–100). */
  overallProgress: number;
};

/**
 * Filter the central PDI list down to a single employee and derive
 * aggregate metrics. Inherits realtime updates from `usePDIList`.
 */
export function usePDIByEmployee(employeeId: string | undefined) {
  const { plans: allPlans, loading: plansLoading } = usePDIList();
  const [profile, setProfile] = useState<PDIEmployeeProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!employeeId) {
      setProfile(null);
      setProfileError(null);
      setProfileLoading(false);
      return;
    }
    setProfileLoading(true);
    setProfileError(null);
    (async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, job_title, manager_id")
        .eq("id", employeeId)
        .maybeSingle();
      if (cancelled) return;
      // Sem ler o erro o cabecalho ficava vazio e parecia colaborador inexistente.
      if (error) {
        setProfileError(error.message);
        setProfile(null);
      } else {
        setProfile((data as PDIEmployeeProfile) ?? null);
      }
      setProfileLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [employeeId]);

  const plans = useMemo<PDIPlan[]>(
    () => (employeeId ? allPlans.filter((p) => p.employee_id === employeeId) : []),
    [allPlans, employeeId]
  );

  const metrics = useMemo<PDIEmployeeMetrics>(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let totalActions = 0;
    let doneActions = 0;
    let overdueActions = 0;

    plans.forEach((p) => {
      (p.actions || []).forEach((a) => {
        totalActions += 1;
        if (a.completed) {
          doneActions += 1;
          return;
        }
        if (a.due_date) {
          const due = parseLocalDate(a.due_date);
          if (due && due < today) overdueActions += 1;
        }
      });
    });

    const activePlansList = plans.filter((p) => p.status === "active");
    const overallProgress =
      activePlansList.length === 0
        ? 0
        : Math.round(
            activePlansList.reduce((sum, p) => sum + Number(p.progress || 0), 0) /
              activePlansList.length
          );

    return {
      totalPlans: plans.length,
      activePlans: activePlansList.length,
      completedPlans: plans.filter((p) => p.status === "completed").length,
      cancelledPlans: plans.filter((p) => p.status === "cancelled").length,
      totalActions,
      doneActions,
      pendingActions: totalActions - doneActions,
      overdueActions,
      overallProgress,
    };
  }, [plans]);

  return {
    profile,
    plans,
    metrics,
    loading: plansLoading || profileLoading,
    profileError,
  };
}
