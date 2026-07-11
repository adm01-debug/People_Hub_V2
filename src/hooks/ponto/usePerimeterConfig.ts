import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface PerimeterConfig {
  officeLatitude: number | null;
  officeLongitude: number | null;
  radiusMeters: number | null;
  requireLocation: boolean;
}

/**
 * Carrega a configuração de geofencing do usuário atual, com fallback
 * para a configuração global (user_id NULL). Não bloqueia a UI — em caso
 * de erro ou ausência, retorna config vazia e `evaluatePerimeter` devolve
 * `unknown`, o que já é tratado pelo `LocationCard`.
 */
export function usePerimeterConfig(userId: string | null | undefined): {
  config: PerimeterConfig | null;
  loading: boolean;
} {
  const [config, setConfig] = useState<PerimeterConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      // Preferência: config do próprio usuário → depois config global.
      const { data } = await supabase
        .from("time_configurations")
        .select(
          "user_id, office_latitude, office_longitude, geo_fencing_radius_meters, require_location",
        )
        .or(userId ? `user_id.eq.${userId},user_id.is.null` : "user_id.is.null")
        .limit(2);

      if (cancelled) return;

      const rows = data ?? [];
      // Prioriza a linha específica do usuário; se não houver, usa a global.
      const chosen =
        rows.find((r) => r.user_id === userId) ??
        rows.find((r) => r.user_id === null) ??
        null;

      setConfig(
        chosen
          ? {
              officeLatitude: chosen.office_latitude,
              officeLongitude: chosen.office_longitude,
              radiusMeters: chosen.geo_fencing_radius_meters,
              requireLocation: chosen.require_location ?? true,
            }
          : null,
      );
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return { config, loading };
}
