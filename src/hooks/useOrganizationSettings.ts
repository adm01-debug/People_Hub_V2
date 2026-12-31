import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface OrganizationSetting {
  key: string;
  value: string;
  description: string | null;
  updated_at: string;
}

export const ORGANIZATION_SETTING_LABELS: Record<string, string> = {
  company_name: "Nome da Empresa",
  company_trade_name: "Nome Fantasia",
  company_tax_id: "CNPJ",
  company_timezone: "Fuso Horário",
  company_locale: "Idioma / Região",
};

/** Ordem de exibição dos campos editáveis na aba Organização. */
export const ORGANIZATION_SETTING_KEYS = Object.keys(ORGANIZATION_SETTING_LABELS);

export function useOrganizationSettings() {
  return useQuery({
    queryKey: ["org", "settings"],
    queryFn: async (): Promise<Record<string, OrganizationSetting>> => {
      const { data, error } = await supabase
        .from("organization_settings")
        .select("key,value,description,updated_at")
        .order("key");
      if (error) throw error;
      return Object.fromEntries(
        ((data ?? []) as OrganizationSetting[]).map((row) => [row.key, row]),
      );
    },
  });
}

export function useUpdateOrganizationSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: Record<string, string>) => {
      const rows = Object.entries(values).map(([key, value]) => ({
        key,
        value: value ?? "",
      }));
      if (rows.length === 0) return;

      const { error } = await supabase
        .from("organization_settings")
        .upsert(rows, { onConflict: "key" });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["org", "settings"] });
      toast.success("Configurações da organização salvas.");
    },
    onError: (error: Error) => {
      toast.error(`Não foi possível salvar: ${error.message}`);
    },
  });
}