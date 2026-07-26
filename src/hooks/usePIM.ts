import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { asArray } from "@/lib/rpc";

/**
 * Hooks para o módulo PIM Expandido (Etapa 2).
 * Cobre: dependentes, contatos de emergência, endereços, documentos,
 * experiência profissional, formação, habilidades e idiomas.
 */

export type PIMTable =
  | "employee_dependents"
  | "employee_emergency_contacts"
  | "employee_addresses"
  | "employee_documents"
  | "employee_work_experience"
  | "employee_education"
  | "employee_skills"
  | "employee_languages";

export interface Dependent {
  id: string;
  user_id: string;
  full_name: string;
  relationship: string;
  birth_date: string | null;
  cpf: string | null;
  notes: string | null;
}

export interface EmergencyContact {
  id: string;
  user_id: string;
  full_name: string;
  relationship: string;
  phone_primary: string;
  phone_secondary: string | null;
  email: string | null;
  address: string | null;
  is_primary: boolean;
}

export interface Address {
  id: string;
  user_id: string;
  address_type: "residential" | "commercial" | "other";
  street: string;
  number: string | null;
  complement: string | null;
  neighborhood: string | null;
  city: string;
  state: string | null;
  postal_code: string | null;
  country: string;
  is_primary: boolean;
}

export interface EmployeeDocument {
  id: string;
  user_id: string;
  doc_type: string;
  doc_number: string;
  issuing_authority: string | null;
  issue_date: string | null;
  expiry_date: string | null;
  file_path: string | null;
  notes: string | null;
}

export interface WorkExperience {
  id: string;
  user_id: string;
  company: string;
  job_title: string;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  description: string | null;
}

export interface Education {
  id: string;
  user_id: string;
  institution: string;
  course: string;
  degree_level: string;
  start_year: number | null;
  end_year: number | null;
  is_completed: boolean;
}

export interface SkillCatalog {
  id: string;
  name: string;
  category: string | null;
  is_active: boolean;
}

export interface EmployeeSkill {
  id: string;
  user_id: string;
  skill_id: string;
  proficiency_level: number;
  years_of_experience: number | null;
  skill?: SkillCatalog | null;
}

export interface LanguageCatalog {
  id: string;
  code: string;
  name: string;
  is_active: boolean;
}

export interface EmployeeLanguage {
  id: string;
  user_id: string;
  language_id: string;
  reading_level: string;
  writing_level: string;
  speaking_level: string;
  is_native: boolean;
  language?: LanguageCatalog | null;
}

const key = (t: PIMTable, uid: string) => ["pim", t, uid] as const;

function useList<T>(table: PIMTable, userId: string | undefined, select = "*") {
  return useQuery({
    queryKey: key(table, userId ?? "none"),
    enabled: !!userId,
    queryFn: async (): Promise<T[]> => {
      const { data, error } = await supabase
        .from(table)
        .select(select)
        .eq("user_id", userId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as T[];
    },
  });
}

export const useDependents = (uid?: string) => useList<Dependent>("employee_dependents", uid);
export const useEmergencyContacts = (uid?: string) =>
  useList<EmergencyContact>("employee_emergency_contacts", uid);
export const useAddresses = (uid?: string) => useList<Address>("employee_addresses", uid);
export const useEmployeeDocuments = (uid?: string) =>
  useList<EmployeeDocument>("employee_documents", uid);
export const useWorkExperience = (uid?: string) =>
  useList<WorkExperience>("employee_work_experience", uid);
export const useEducation = (uid?: string) => useList<Education>("employee_education", uid);

export function useEmployeeSkills(uid?: string) {
  return useQuery({
    queryKey: key("employee_skills", uid ?? "none"),
    enabled: !!uid,
    queryFn: async (): Promise<EmployeeSkill[]> => {
      const { data, error } = await supabase
        .from("employee_skills")
        .select("id,user_id,skill_id,proficiency_level,years_of_experience,skill:skills_catalog(id,name,category,is_active)")
        .eq("user_id", uid!)
        .order("proficiency_level", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as EmployeeSkill[];
    },
  });
}

export function useEmployeeLanguages(uid?: string) {
  return useQuery({
    queryKey: key("employee_languages", uid ?? "none"),
    enabled: !!uid,
    queryFn: async (): Promise<EmployeeLanguage[]> => {
      const { data, error } = await supabase
        .from("employee_languages")
        .select("id,user_id,language_id,reading_level,writing_level,speaking_level,is_native,language:languages_catalog(id,code,name,is_active)")
        .eq("user_id", uid!);
      if (error) throw error;
      return (data ?? []) as unknown as EmployeeLanguage[];
    },
  });
}

export function useSkillsCatalog() {
  return useQuery({
    queryKey: ["pim", "skills_catalog"],
    queryFn: async (): Promise<SkillCatalog[]> => {
      const { data, error } = await supabase
        .from("skills_catalog")
        .select("id,name,category,is_active")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return (data ?? []) as SkillCatalog[];
    },
  });
}

export function useLanguagesCatalog() {
  return useQuery({
    queryKey: ["pim", "languages_catalog"],
    queryFn: async (): Promise<LanguageCatalog[]> => {
      const { data, error } = await supabase
        .from("languages_catalog")
        .select("id,code,name,is_active")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return (data ?? []) as LanguageCatalog[];
    },
  });
}

/**
 * Upsert genérico por tabela PIM.
 * O user_id é sempre enforced no payload — nunca deixe o frontend "burlar".
 */
export function usePIMUpsert(table: PIMTable, userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Record<string, unknown> & { id?: string }) => {
      if (!userId) throw new Error("Usuário não autenticado");
      const { id, ...rest } = payload;
      const withUser = { ...rest, user_id: userId };
      if (id) {
        const { error } = await supabase.from(table).update(withUser as never).eq("id", id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from(table).insert(withUser as never);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: key(table, userId ?? "none") });
      toast.success("Registro salvo");
    },
    onError: (e: Error) => toast.error(`Erro ao salvar: ${e.message}`),
  });
}

export function usePIMDelete(table: PIMTable, userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: key(table, userId ?? "none") });
      toast.success("Registro removido");
    },
    onError: (e: Error) => toast.error(`Erro ao remover: ${e.message}`),
  });
}
