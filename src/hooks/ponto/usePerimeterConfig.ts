import { useTimeConfiguration } from "./useTimeConfiguration";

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
 *
 * Fonte de dados: `useTimeConfiguration` (query única cacheada).
 */
export function usePerimeterConfig(userId: string | null | undefined): {
  config: PerimeterConfig | null;
  loading: boolean;
  error: unknown;
  refetch: () => void;
} {
  const { row, loading, error, refetch } = useTimeConfiguration(userId);

  const config: PerimeterConfig | null = row
    ? {
        officeLatitude: row.office_latitude,
        officeLongitude: row.office_longitude,
        radiusMeters: row.geo_fencing_radius_meters,
        requireLocation: row.require_location ?? true,
      }
    : null;

  // HK-024: sem leitura confiável não dá para atestar que o colaborador está
  // na área autorizada — a regra mais restritiva é exigir a localização.
  if (error && !config) {
    return {
      config: {
        officeLatitude: null,
        officeLongitude: null,
        radiusMeters: null,
        requireLocation: true,
      },
      loading,
      error,
      refetch: () => {
        void refetch();
      },
    };
  }

  return {
    config,
    loading,
    error,
    refetch: () => {
      void refetch();
    },
  };
}
