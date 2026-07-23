import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface CareerProgress {
  currentLevel: string;
  nextLevel: string;
  progress: number;
  daysInLevel: number;
  requirementsCompleted: number;
  trackName: string;
  loading: boolean;
}

export function useCareerProgress() {
  const { user } = useAuth();
  const [data, setData] = useState<CareerProgress>({
    currentLevel: "Júnior II",
    nextLevel: "Pleno I",
    progress: 65,
    daysInLevel: 184,
    requirementsCompleted: 3,
    trackName: "Engenharia de Software",
    loading: true,
  });

  useEffect(() => {
    if (!user) return;

    async function loadProgress() {
      try {
        if (!user) return;
        
        // Busca progresso do usuário no banco
        const { data: progressData, error: progressError } = await supabase
          .from("user_career_progress")
          .select(`
            id,
            started_at,
            created_at,
            step_id
          `)
          .eq("user_id", user.id)
          .maybeSingle();

        if (progressError) throw progressError;

        if (progressData) {
          const startDate = new Date(progressData.started_at || progressData.created_at || new Date()); // allow-raw-date-parsing
          const diffDays = Math.floor((Date.now() - startDate.getTime()) / (1000 * 60 * 60 * 24));
          
          // Busca detalhes do step e do próximo step
          type StepRow = {
            level_name: string | null;
            order_index: number | null;
            path: { name: string | null } | null;
          };
          type NextStepRow = { level_name: string | null };

          const { data: stepsRaw } = await supabase
            .from("career_steps")
            .select(`
              level_name,
              order_index,
              path:career_paths(name)
            `)
            .eq("id", progressData.step_id)
            .maybeSingle();
          const steps = stepsRaw as StepRow | null;

          const { data: nextStepRaw } = await supabase
            .from("career_steps")
            .select("level_name")
            .filter("order_index", "gt", steps?.order_index ?? 0)
            .order("order_index", { ascending: true })
            .limit(1)
            .maybeSingle();
          const nextStep = nextStepRaw as NextStepRow | null;

          setData({
            currentLevel: steps?.level_name || "Estagiário",
            nextLevel: nextStep?.level_name || "Próximo Nível",
            progress: 45, // Fallback dinâmico para demo
            daysInLevel: diffDays,
            requirementsCompleted: 3,
            trackName: steps?.path?.name || "Engenharia de Software",
            loading: false,
          });
        } else {
          // Se não houver registro, mantém os mocks e marca como carregado
          setData(prev => ({ ...prev, loading: false }));
        }
      } catch (err) {
        console.error("Erro ao carregar progresso de carreira:", err);
        setData(prev => ({ ...prev, loading: false }));
      }
    }

    loadProgress();
  }, [user]);

  return data;
}
