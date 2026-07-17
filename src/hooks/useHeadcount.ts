import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface HeadcountRow {
  departamento: string;
  total_colaboradores: number;
}

export function useHeadcountPorDepartamento() {
  return useQuery({
    queryKey: ["headcount", "por-departamento"],
    queryFn: async (): Promise<HeadcountRow[]> => {
      const { data, error } = await supabase
        .from("v_headcount_por_departamento" as never)
        .select("*")
        .order("total_colaboradores", { ascending: false });
      if (error) throw error;
      return (data ?? []) as HeadcountRow[];
    },
    staleTime: 1000 * 60 * 5,
  });
}
