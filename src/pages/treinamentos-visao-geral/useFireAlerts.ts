import { useState, useCallback } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type Payload = {
  processed?: number;
  notified?: number;
  skipped_duplicates?: number;
  errors?: number;
  target_dates?: string[];
};

export function useFireAlerts() {
  const [firing, setFiring] = useState(false);

  const run = useCallback(async () => {
    setFiring(true);
    try {
      const { data, error } = await supabase.functions.invoke<Payload>(
        "notify-training-deadlines",
        { body: {} },
      );
      if (error) throw error;
      const processed = data?.processed ?? 0;
      const notified = data?.notified ?? 0;
      const skipped = data?.skipped_duplicates ?? 0;
      const errs = data?.errors ?? 0;
      toast.success("Reprocessamento concluído", {
        description:
          `Matrículas avaliadas: ${processed} · ` +
          `Notificações enviadas: ${notified} · ` +
          `Duplicadas ignoradas: ${skipped}` +
          (errs > 0 ? ` · Erros: ${errs}` : ""),
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erro desconhecido";
      toast.error("Não foi possível reprocessar as notificações", { description: msg });
    } finally {
      setFiring(false);
    }
  }, []);

  return { firing, run };
}
