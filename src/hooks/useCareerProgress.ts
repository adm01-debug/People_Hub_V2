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
        // Busca progresso do usuário no banco
        const { data: progressData, error: progressError } = await supabase
          .from("user_career_progress")
          .select(`
            *,
            current_step:career_steps!user_career_progress_current_step_id_fkey(level_name, order_index, requirements),
            next_step:career_steps!user_career_progress_next_step_id_fkey(level_name),
            path:career_paths(name)
          `)
          .eq("user_id", user.id)
          .maybeSingle();

        if (progressError) throw progressError;

        if (progressData) {
          const startDate = new Date(progressData.started_at || progressData.created_at);
          const diffDays = Math.floor((Date.now() - startDate.getTime()) / (1000 * 60 * 60 * 24));
          
          // Conta requisitos concluídos (exemplo simplificado: comparando com PDI ou campo dedicado)
          // Por ora, usamos o valor do banco se existir
          
          setData({
            currentLevel: (progressData.current_step as any)?.level_name || "Estagiário",
            nextLevel: (progressData.next_step as any)?.level_name || "Júnior I",
            progress: Number(progressData.progress || 0),
            daysInLevel: diffDays,
            requirementsCompleted: 3, // Fallback estático para demo
            trackName: (progressData.path as any)?.name || "Engenharia de Software",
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
