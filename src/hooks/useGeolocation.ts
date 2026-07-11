import { useCallback, useEffect, useRef, useState } from "react";

export type GeoStatus = "idle" | "requesting" | "granted" | "denied" | "unavailable" | "error";

export interface GeoPosition {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

export interface UseGeolocationResult {
  status: GeoStatus;
  position: GeoPosition | null;
  errorMessage: string | null;
  request: () => void;
}

/**
 * Hook para geolocalização do navegador com estados semânticos e reidratação.
 * Não solicita permissão automaticamente — chama `request()` ou `auto=true`.
 */
export function useGeolocation(auto = true): UseGeolocationResult {
  const [status, setStatus] = useState<GeoStatus>("idle");
  const [position, setPosition] = useState<GeoPosition | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const request = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setStatus("unavailable");
      setErrorMessage("Geolocalização não é suportada por este navegador.");
      return;
    }
    setStatus("requesting");
    setErrorMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          timestamp: pos.timestamp,
        });
        setStatus("granted");
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setStatus("denied");
          setErrorMessage("Permissão de localização negada.");
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setStatus("unavailable");
          setErrorMessage("Localização indisponível no momento.");
        } else {
          setStatus("error");
          setErrorMessage(err.message || "Falha ao obter localização.");
        }
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }, []);

  useEffect(() => {
    if (!auto) return;
    request();
    return () => {
      if (watchIdRef.current !== null && typeof navigator !== "undefined") {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [auto, request]);

  return { status, position, errorMessage, request };
}
