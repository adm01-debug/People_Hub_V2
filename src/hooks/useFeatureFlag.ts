import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export function useFeatureFlag(key: string): boolean {
  const { user } = useAuth();
  
  const { data: flags } = useQuery({
    queryKey: ["feature-flags"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("feature_flags")
        .select("key, enabled, rollout_percentage");
      if (error) throw error;
      return data;
    },
    staleTime: 1000 * 60 * 10, // 10 minutes
    enabled: !!user,
  });

  if (!flags) return false;

  const flag = flags.find((f) => f.key === key);
  if (!flag || !flag.enabled) return false;

  // Se houver porcentagem de rollout, usamos o ID do usuário para decidir determinísticamente
  if (flag.rollout_percentage < 100 && user) {
    // Hash simples do UUID do usuário para gerar um número entre 0-99
    const hash = user.id.split("-").reduce((acc, part) => acc + parseInt(part, 16), 0);
    const userBucket = hash % 100;
    return userBucket < flag.rollout_percentage;
  }

  return true;
}
