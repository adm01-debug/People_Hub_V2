import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Linha efetiva de `time_configurations` para um usuário.
 *
 * Motivação (performance): antes desta consolidação, três consumidores
 * distintos (`useShiftConfig`, `usePerimeterConfig` e `CompensationRulesCard`)
 * disparavam a mesma consulta em todo mount, gerando milhares de sequential
 * scans na tabela. Agora existe UMA única query cacheada por `userId`,
 * compartilhada via TanStack Query.
 */
export interface TimeConfigurationRow {
  id: string;
  user_id: string | null;
  start_time: string | null;
  end_time: string | null;
  work_hours_per_day: string | null;
  break_duration: string | null;
  allow_overtime: boolean | null;
  require_photo: boolean | null;
  require_location: boolean | null;
  office_latitude: number | null;
  office_longitude: number | null;
  geo_fencing_radius_meters: number | null;
  compensation_window_days: number | null;
  max_positive_balance_hours: number | null;
  max_negative_balance_hours: number | null;
}

const COLUMNS =
  "id, user_id, start_time, end_time, work_hours_per_day, break_duration, allow_overtime, require_photo, require_location, office_latitude, office_longitude, geo_fencing_radius_meters, compensation_window_days, max_positive_balance_hours, max_negative_balance_hours";

export const timeConfigurationQueryKey = (userId: string | null | undefined) =>
  ["time-configuration", userId ?? null] as const;

/**
 * Busca a configuração efetiva: prioriza a linha específica do usuário e,
 * na ausência, cai para a configuração global (`user_id IS NULL`).
 */
async function fetchTimeConfiguration(
  userId: string | null | undefined,
): Promise<TimeConfigurationRow | null> {
  const { data, error } = await supabase
    .from("time_configurations")
    .select(COLUMNS)
    .or(userId ? `user_id.eq.${userId},user_id.is.null` : "user_id.is.null")
    .limit(2);

  // Falha de rede/RLS não pode ser confundida com "não existe configuração"
  // (HK-024): relança para que o TanStack marque `isError` e cada consumidor
  // aplique a regra mais restritiva, jamais o padrão permissivo.
  if (error) throw error;

  const rows = (data ?? []) as TimeConfigurationRow[];
  return (
    rows.find((r) => r.user_id === userId) ?? rows.find((r) => r.user_id === null) ?? null
  );
}

export function useTimeConfiguration(userId: string | null | undefined) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: timeConfigurationQueryKey(userId),
    queryFn: () => fetchTimeConfiguration(userId),
    // Configuração muda raramente; evita refetch em cada navegação/mount.
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey: timeConfigurationQueryKey(userId) }),
    [queryClient, userId],
  );

  return {
    row: query.data ?? null,
    loading: query.isPending,
    // `error` distingue "não há configuração" (row null, sem erro) de
    // "não foi possível ler" (erro) — HK-024.
    error: query.error,
    refetch: query.refetch,
    invalidate,
  };
}
