import { useCallback, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { logger } from "@/lib/logger";
import { toast } from "sonner";
import { useAnnounceError, useAnnounceSuccess } from "@/hooks/useAnnounce";

// Limite adotado para textos livres: MAX_MESSAGE = 2000 de src/components/recognition/RecognitionForm.tsx:31 (contador em :125).
export const SUCCESSION_TEXT_MAX = 2000;

export function exceedsTextLimit(...values: Array<string | null | undefined>): boolean {
  return values.some((value) => (value ?? "").trim().length > SUCCESSION_TEXT_MAX);
}

export const SUCCESSION_TEXT_LIMIT_MESSAGE = `Máximo de ${SUCCESSION_TEXT_MAX} caracteres neste campo.`;

export type Criticality = "low" | "medium" | "high" | "critical";
export type RiskLevel = "low" | "medium" | "high";
export type Readiness = "ready_now" | "ready_1_2" | "ready_3_5" | "developing";

export interface SuccessionPlan {
  id: string;
  position_title: string;
  incumbent_id: string | null;
  incumbentName: string | null;
  department: string | null;
  criticality: Criticality;
  incumbent_risk: RiskLevel;
  notes: string | null;
}

export type SuccessionPlanInput = Omit<SuccessionPlan, "id" | "incumbentName">;

export interface SuccessionCandidate {
  id: string;
  plan_id: string;
  user_id: string;
  userName: string;
  readiness: Readiness;
  risk_of_loss: RiskLevel;
  impact_of_loss: RiskLevel;
  strengths: string | null;
  gaps: string | null;
  position: number;
}

export type SuccessionCandidateInput = Omit<
  SuccessionCandidate,
  "id" | "userName" | "plan_id"
>;

export interface TalentPool {
  id: string;
  name: string;
  description: string | null;
  color: string;
  criteria: string | null;
  memberCount: number;
}

export interface TalentPoolMember {
  id: string;
  pool_id: string;
  user_id: string;
  userName: string;
  notes: string | null;
  joined_at: string;
}

export interface PersonOption {
  id: string;
  full_name: string;
}

export const successionKeys = {
  all: ["succession"] as const,
  plans: () => [...successionKeys.all, "plans"] as const,
  candidates: (planId: string) => [...successionKeys.all, "candidates", planId] as const,
  pools: () => [...successionKeys.all, "pools"] as const,
  poolMembers: (poolId: string) => [...successionKeys.all, "pool-members", poolId] as const,
  people: () => [...successionKeys.all, "people"] as const,
};

/** Busca nomes de perfis em lote, tolerante a falha parcial. */
async function fetchNames(ids: string[]): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return names;
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name")
    .in("id", unique);
  if (error) {
    logger.error("[Succession] Erro ao carregar nomes", error);
    return names;
  }
  (data ?? []).forEach((p) => names.set(p.id, p.full_name));
  return names;
}

async function fetchPlans(): Promise<SuccessionPlan[]> {
  const { data, error } = await supabase
    .from("succession_plans")
    .select(
      "id, position_title, incumbent_id, department, criticality, incumbent_risk, notes",
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const rows = data ?? [];
  const names = await fetchNames(rows.map((r) => r.incumbent_id ?? ""));
  return rows.map((r) => ({
    ...r,
    criticality: r.criticality as Criticality,
    incumbent_risk: r.incumbent_risk as RiskLevel,
    incumbentName: r.incumbent_id ? (names.get(r.incumbent_id) ?? null) : null,
  }));
}

async function fetchCandidates(planId: string): Promise<SuccessionCandidate[]> {
  const { data, error } = await supabase
    .from("succession_candidates")
    .select(
      "id, plan_id, user_id, readiness, risk_of_loss, impact_of_loss, strengths, gaps, position",
    )
    .eq("plan_id", planId)
    .order("position", { ascending: true });
  if (error) throw new Error(error.message);
  const rows = data ?? [];
  const names = await fetchNames(rows.map((r) => r.user_id));
  return rows.map((r) => ({
    ...r,
    readiness: r.readiness as Readiness,
    risk_of_loss: r.risk_of_loss as RiskLevel,
    impact_of_loss: r.impact_of_loss as RiskLevel,
    userName: names.get(r.user_id) ?? "—",
  }));
}

async function fetchPools(): Promise<TalentPool[]> {
  const { data, error } = await supabase
    .from("talent_pools")
    .select("id, name, description, color, criteria, talent_pool_members(count)")
    .order("name", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((p) => {
    const rel = (p as { talent_pool_members?: Array<{ count: number }> })
      .talent_pool_members;
    return {
      id: p.id,
      name: p.name,
      description: p.description,
      color: p.color,
      criteria: p.criteria,
      memberCount: rel?.[0]?.count ?? 0,
    };
  });
}

async function fetchPoolMembers(poolId: string): Promise<TalentPoolMember[]> {
  const { data, error } = await supabase
    .from("talent_pool_members")
    .select("id, pool_id, user_id, notes, joined_at")
    .eq("pool_id", poolId);
  if (error) throw new Error(error.message);
  const rows = data ?? [];
  const names = await fetchNames(rows.map((r) => r.user_id));
  return rows
    .map((r) => ({ ...r, userName: names.get(r.user_id) ?? "—" }))
    .sort((a, b) => a.userName.localeCompare(b.userName, "pt-BR"));
}

async function fetchPeople(): Promise<PersonOption[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name")
    .order("full_name", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

/**
 * Sucessão e Talent Pool.
 * Concentra planos de sucessão, candidatos e grupos de talentos.
 */
export function useSuccession(planId: string | null, poolId: string | null) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const announceSuccess = useAnnounceSuccess();
  const announceError = useAnnounceError();

  const plansQuery = useQuery({
    queryKey: successionKeys.plans(),
    queryFn: fetchPlans,
    enabled: !!user,
    staleTime: 30_000,
  });

  const candidatesQuery = useQuery({
    queryKey: successionKeys.candidates(planId ?? ""),
    queryFn: () => fetchCandidates(planId!),
    enabled: !!user && !!planId,
    staleTime: 15_000,
  });

  const poolsQuery = useQuery({
    queryKey: successionKeys.pools(),
    queryFn: fetchPools,
    enabled: !!user,
    staleTime: 30_000,
  });

  const poolMembersQuery = useQuery({
    queryKey: successionKeys.poolMembers(poolId ?? ""),
    queryFn: () => fetchPoolMembers(poolId!),
    enabled: !!user && !!poolId,
    staleTime: 15_000,
  });

  const peopleQuery = useQuery({
    queryKey: successionKeys.people(),
    queryFn: fetchPeople,
    enabled: !!user,
    staleTime: 300_000,
  });

  const invalidate = useCallback(() => {
    qc.invalidateQueries({ queryKey: successionKeys.all });
  }, [qc]);

  const fail = useCallback(
    (label: string, error: { message: string; code?: string }) => {
      logger.error(`[Succession] ${label}`, error);
      toast.error(`${label}: ${error.message}`);
      announceError(label);
      return false;
    },
    [announceError],
  );

  const succeed = useCallback(
    (message: string) => {
      toast.success(message);
      announceSuccess(message);
    },
    [announceSuccess],
  );

  const upsertPlan = useCallback(
    async (input: SuccessionPlanInput, id?: string) => {
      if (!user) return fail("Erro ao salvar plano", { message: "Sessão expirada. Entre novamente." });
      if (exceedsTextLimit(input.position_title, input.department, input.notes)) {
        return fail("Erro ao salvar plano", { message: `Máximo de ${SUCCESSION_TEXT_MAX} caracteres neste campo.` });
      }
      const payload = id ? input : { ...input, created_by: user.id };
      const { error } = id
        ? await supabase.from("succession_plans").update(payload).eq("id", id)
        : await supabase.from("succession_plans").insert(payload);
      if (error) return fail("Erro ao salvar plano", error);
      succeed(id ? "Plano atualizado!" : "Plano criado!");
      invalidate();
      return true;
    },
    [user, invalidate, fail, succeed],
  );

  const deletePlan = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("succession_plans").delete().eq("id", id);
      if (error) return fail("Erro ao excluir plano", error);
      succeed("Plano excluído.");
      invalidate();
      return true;
    },
    [invalidate, fail, succeed],
  );

  const upsertCandidate = useCallback(
    async (targetPlanId: string, input: SuccessionCandidateInput, id?: string) => {
      if (exceedsTextLimit(input.strengths, input.gaps)) {
        return fail("Erro ao salvar sucessor", { message: `Máximo de ${SUCCESSION_TEXT_MAX} caracteres neste campo.` });
      }
      const payload = { ...input, plan_id: targetPlanId };
      const { error } = id
        ? await supabase.from("succession_candidates").update(payload).eq("id", id)
        : await supabase.from("succession_candidates").insert(payload);
      if (error) {
        if (error.code === "23505") {
          return fail("Erro ao salvar sucessor", { message: "Esta pessoa já é sucessora neste cargo." });
        }
        return fail("Erro ao salvar sucessor", error);
      }
      succeed(id ? "Sucessor atualizado!" : "Sucessor adicionado!");
      invalidate();
      return true;
    },
    [invalidate, fail, succeed],
  );

  const deleteCandidate = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("succession_candidates").delete().eq("id", id);
      if (error) return fail("Erro ao remover sucessor", error);
      succeed("Sucessor removido.");
      invalidate();
      return true;
    },
    [invalidate, fail, succeed],
  );

  const upsertPool = useCallback(
    async (
      input: { name: string; description: string | null; color: string; criteria: string | null },
      id?: string,
    ) => {
      if (!user) return fail("Erro ao salvar grupo", { message: "Sessão expirada. Entre novamente." });
      if (exceedsTextLimit(input.name, input.description, input.criteria)) {
        return fail("Erro ao salvar grupo", { message: `Máximo de ${SUCCESSION_TEXT_MAX} caracteres neste campo.` });
      }
      const payload = id ? input : { ...input, created_by: user.id };
      const { error } = id
        ? await supabase.from("talent_pools").update(payload).eq("id", id)
        : await supabase.from("talent_pools").insert(payload);
      if (error) return fail("Erro ao salvar grupo", error);
      succeed(id ? "Grupo atualizado!" : "Grupo criado!");
      invalidate();
      return true;
    },
    [user, invalidate, fail, succeed],
  );

  const deletePool = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("talent_pools").delete().eq("id", id);
      if (error) return fail("Erro ao excluir grupo", error);
      succeed("Grupo excluído.");
      invalidate();
      return true;
    },
    [invalidate, fail, succeed],
  );

  const addPoolMember = useCallback(
    async (targetPoolId: string, userId: string, notes: string | null) => {
      if (!user) return fail("Erro ao adicionar integrante", { message: "Sessão expirada. Entre novamente." });
      if (exceedsTextLimit(notes)) {
        return fail("Erro ao adicionar integrante", { message: `Máximo de ${SUCCESSION_TEXT_MAX} caracteres neste campo.` });
      }
      // Unicidade (pool_id, user_id) garantida pela constraint UNIQUE da migration 20260726161329.
      const { error } = await supabase
        .from("talent_pool_members")
        .insert({ pool_id: targetPoolId, user_id: userId, notes, added_by: user.id });
      if (error) {
        if (error.code === "23505") {
          return fail("Erro ao adicionar integrante", { message: "Esta pessoa já está neste grupo." });
        }
        return fail("Erro ao adicionar integrante", error);
      }
      succeed("Integrante adicionado!");
      invalidate();
      return true;
    },
    [user, invalidate, fail, succeed],
  );

  const removePoolMember = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("talent_pool_members").delete().eq("id", id);
      if (error) return fail("Erro ao remover integrante", error);
      succeed("Integrante removido.");
      invalidate();
      return true;
    },
    [invalidate, fail, succeed],
  );

  const stats = useMemo(() => {
    const plans = plansQuery.data ?? [];
    return {
      totalPlans: plans.length,
      criticalPlans: plans.filter((p) => p.criticality === "critical").length,
      atRisk: plans.filter((p) => p.incumbent_risk === "high").length,
      pools: (poolsQuery.data ?? []).length,
    };
  }, [plansQuery.data, poolsQuery.data]);

  return {
    plans: plansQuery.data ?? [],
    plansLoading: plansQuery.isLoading,
    plansError: plansQuery.isError,
    candidates: candidatesQuery.data ?? [],
    candidatesLoading: candidatesQuery.isLoading,
    candidatesError: candidatesQuery.isError,
    pools: poolsQuery.data ?? [],
    poolsLoading: poolsQuery.isLoading,
    poolsError: poolsQuery.isError,
    poolMembers: poolMembersQuery.data ?? [],
    poolMembersLoading: poolMembersQuery.isLoading,
    poolMembersError: poolMembersQuery.isError,
    people: peopleQuery.data ?? [],
    peopleError: peopleQuery.isError,
    stats,
    retry: invalidate,
    upsertPlan,
    deletePlan,
    upsertCandidate,
    deleteCandidate,
    upsertPool,
    deletePool,
    addPoolMember,
    removePoolMember,
  };
}
