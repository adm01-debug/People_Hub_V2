import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

// ============================================================
// Tipos base — refletem colunas da Etapa 1 (Estrutura Organizacional)
// ============================================================
export interface Location {
  id: string;
  name: string;
  city: string | null;
  state: string | null;
  country: string;
  address: string | null;
  phone: string | null;
  is_active: boolean;
}

export interface Department {
  id: string;
  name: string;
  description: string | null;
  parent_id: string | null;
  manager_id: string | null;
  is_active: boolean;
}

export interface JobTitle {
  id: string;
  name: string;
  description: string | null;
  seniority_level: number | null;
  is_active: boolean;
}

export interface PayGrade {
  id: string;
  name: string;
  min_salary: number;
  max_salary: number;
  currency: string;
  is_active: boolean;
}

export interface EmploymentStatus {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
}

// ============================================================
// Queries
// ============================================================
export function useLocations() {
  return useQuery({
    queryKey: ["org", "locations"],
    queryFn: async (): Promise<Location[]> => {
      const { data, error } = await supabase
        .from("locations")
        .select("id,name,city,state,country,address,phone,is_active")
        .order("name");
      if (error) throw error;
      return (data ?? []) as Location[];
    },
  });
}

export function useDepartments() {
  return useQuery({
    queryKey: ["org", "departments"],
    queryFn: async (): Promise<Department[]> => {
      const { data, error } = await supabase
        .from("departments")
        .select("id,name,description,parent_id,manager_id,is_active")
        .order("name");
      if (error) throw error;
      return (data ?? []) as Department[];
    },
  });
}

export function useJobTitles() {
  return useQuery({
    queryKey: ["org", "job_titles"],
    queryFn: async (): Promise<JobTitle[]> => {
      const { data, error } = await supabase
        .from("job_titles")
        .select("id,name,description,seniority_level,is_active")
        .order("seniority_level", { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data ?? []) as JobTitle[];
    },
  });
}

export function usePayGrades() {
  return useQuery({
    queryKey: ["org", "pay_grades"],
    queryFn: async (): Promise<PayGrade[]> => {
      const { data, error } = await supabase
        .from("pay_grades")
        .select("id,name,min_salary,max_salary,currency,is_active")
        .order("min_salary");
      if (error) throw error;
      return (data ?? []) as PayGrade[];
    },
  });
}

export function useEmploymentStatuses() {
  return useQuery({
    queryKey: ["org", "employment_statuses"],
    queryFn: async (): Promise<EmploymentStatus[]> => {
      const { data, error } = await supabase
        .from("employment_statuses")
        .select("id,name,description,is_active")
        .order("name");
      if (error) throw error;
      return (data ?? []) as EmploymentStatus[];
    },
  });
}

// ============================================================
// Mutations genéricas por tabela
// ============================================================
type OrgTable =
  | "locations"
  | "departments"
  | "job_titles"
  | "pay_grades"
  | "employment_statuses";

const queryKeyByTable: Record<OrgTable, string[]> = {
  locations: ["org", "locations"],
  departments: ["org", "departments"],
  job_titles: ["org", "job_titles"],
  pay_grades: ["org", "pay_grades"],
  employment_statuses: ["org", "employment_statuses"],
};

export function useOrgUpsert(table: OrgTable) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Record<string, unknown> & { id?: string }) => {
      const { id, ...rest } = payload;
      if (id) {
        const { error } = await supabase
          .from(table)
          .update(rest as never)
          .eq("id", id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from(table).insert(rest as never);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeyByTable[table] });
      toast.success("Registro salvo com sucesso");
    },
    onError: (e: Error) => toast.error(`Erro ao salvar: ${e.message}`),
  });
}

export function useOrgDelete(table: OrgTable) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeyByTable[table] });
      toast.success("Registro removido");
    },
    onError: (e: Error) => toast.error(`Erro ao remover: ${e.message}`),
  });
}
