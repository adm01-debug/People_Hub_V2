import { useCallback, useMemo } from "react";
import { toast } from "@/hooks/use-toast";
import { evaluatePerimeter } from "@/lib/ponto/perimeter";
import { evaluatePontoGuard } from "@/lib/ponto/pontoGuard";
import type { PerimeterConfig } from "@/hooks/ponto/usePerimeterConfig";
import type { UseGeolocationResult } from "@/hooks/useGeolocation";
import type { PontoActionType } from "@/hooks/ponto/usePonto";

export interface GeoPayload {
  latitude: number;
  longitude: number;
  accuracy: number;
}

export interface UseGuardedPontoActionArgs {
  perimeterConfig: PerimeterConfig | null;
  geo: UseGeolocationResult;
  handleAction: (
    type: PontoActionType,
    location?: GeoPayload | null,
    perimeter?: { status: "inside" | "outside" | "unknown"; distanceMeters: number | null },
  ) => Promise<boolean>;
}

export interface UseGuardedPontoActionResult {
  guardedHandleAction: (type: PontoActionType) => Promise<boolean>;
}

/**
 * Encapsula a lógica de guarda de perímetro para bater ponto:
 * calcula perímetro, valida via `evaluatePontoGuard` e emite toast
 * de bloqueio quando aplicável.
 */
export function useGuardedPontoAction({
  perimeterConfig,
  geo,
  handleAction,
}: UseGuardedPontoActionArgs): UseGuardedPontoActionResult {
  const geoPayload: GeoPayload | null = useMemo(
    () =>
      geo.status === "granted" && geo.position
        ? {
            latitude: geo.position.latitude,
            longitude: geo.position.longitude,
            accuracy: geo.position.accuracy,
          }
        : null,
    [geo.status, geo.position],
  );

  const perimeter = evaluatePerimeter({
    position: geo.position ?? null,
    office:
      perimeterConfig?.officeLatitude != null && perimeterConfig?.officeLongitude != null
        ? {
            latitude: perimeterConfig.officeLatitude,
            longitude: perimeterConfig.officeLongitude,
          }
        : null,
    radiusMeters: perimeterConfig?.radiusMeters ?? null,
  });

  const guardedHandleAction = useCallback(
    async (type: PontoActionType) => {
      const guard = evaluatePontoGuard({
        requireLocation: perimeterConfig?.requireLocation ?? false,
        hasGpsSignal: geoPayload !== null,
        perimeter: perimeter.status,
        distanceMeters: perimeter.distanceMeters,
      });
      if (!guard.ok) {
        toast({
          title:
            guard.reason === "missing_location"
              ? "Localização obrigatória"
              : "Fora do perímetro da sede",
          description: guard.message,
          variant: "destructive",
        });
        return false;
      }
      return handleAction(type, geoPayload, {
        status: perimeter.status,
        distanceMeters: perimeter.distanceMeters,
      });
    },
    [perimeterConfig, geoPayload, perimeter.status, perimeter.distanceMeters, handleAction],
  );

  return { guardedHandleAction };
}
