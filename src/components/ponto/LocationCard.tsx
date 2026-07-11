import { MapPin, CheckCircle2, AlertCircle, Loader2, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useGeolocation, type UseGeolocationResult } from "@/hooks/useGeolocation";
import { useAuth } from "@/hooks/useAuth";
import { usePerimeterConfig } from "@/hooks/ponto/usePerimeterConfig";
import { evaluatePerimeter } from "@/lib/ponto/perimeter";

interface LocationCardProps {
  /** Estado de geolocalização compartilhado. Se omitido, o card usa seu próprio hook. */
  geo?: UseGeolocationResult;
}

function formatDistance(m: number): string {
  if (m < 1000) return `${Math.round(m)}m`;
  return `${(m / 1000).toFixed(2)}km`;
}

/**
 * Card de localização em tempo real. Mostra coords + precisão + status
 * de geofencing (dentro/fora do perímetro configurado em time_configurations).
 */
export function LocationCard({ geo }: LocationCardProps = {}) {
  const internal = useGeolocation(!geo);
  const { status, position, errorMessage, request } = geo ?? internal;
  const { user } = useAuth();
  const { config } = usePerimeterConfig(user?.id);

  const isReady = status === "granted" && position !== null;
  const isBusy = status === "requesting";

  const perimeter = evaluatePerimeter({
    position: position ?? null,
    office:
      config?.officeLatitude != null && config?.officeLongitude != null
        ? { latitude: config.officeLatitude, longitude: config.officeLongitude }
        : null,
    radiusMeters: config?.radiusMeters ?? null,
  });

  return (
    <div className="w-full bg-muted/40 rounded-xl p-4 border border-border/50 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 shrink-0 rounded-full bg-background flex items-center justify-center border shadow-sm">
          {isBusy ? (
            <Loader2 className="w-5 h-5 text-primary animate-spin" />
          ) : status === "denied" || status === "unavailable" || status === "error" ? (
            <AlertCircle className="w-5 h-5 text-destructive" />
          ) : (
            <MapPin className="w-5 h-5 text-primary" />
          )}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase text-muted-foreground">Localização</p>
          {isReady ? (
            <p
              className="text-sm font-medium tabular-nums truncate"
              title={`Precisão ±${Math.round(position.accuracy)}m`}
            >
              {position.latitude.toFixed(5)}, {position.longitude.toFixed(5)}
              <span className="ml-1 text-xs text-muted-foreground font-normal">
                ±{Math.round(position.accuracy)}m
                {perimeter.distanceMeters !== null && (
                  <> · {formatDistance(perimeter.distanceMeters)} da sede</>
                )}
              </span>
            </p>
          ) : isBusy ? (
            <p className="text-sm font-medium text-muted-foreground">Obtendo localização…</p>
          ) : (
            <p className="text-sm font-medium text-muted-foreground truncate">
              {errorMessage ?? "Localização não autorizada."}
            </p>
          )}
        </div>
      </div>
      {isReady ? (
        perimeter.status === "inside" ? (
          <Badge
            variant="outline"
            className="bg-green-500/10 text-green-600 border-green-500/20 gap-1 shrink-0"
          >
            <CheckCircle2 className="w-3 h-3" /> Em Perímetro
          </Badge>
        ) : perimeter.status === "outside" ? (
          <Badge
            variant="outline"
            className="bg-amber-500/10 text-amber-600 border-amber-500/20 gap-1 shrink-0"
          >
            <ShieldAlert className="w-3 h-3" /> Fora da Sede
          </Badge>
        ) : (
          <Badge
            variant="outline"
            className="bg-green-500/10 text-green-600 border-green-500/20 gap-1 shrink-0"
          >
            <CheckCircle2 className="w-3 h-3" /> Ativa
          </Badge>
        )
      ) : (
        <Button
          size="sm"
          variant="outline"
          onClick={request}
          disabled={isBusy}
          className="shrink-0"
        >
          {isBusy ? "Aguarde…" : "Ativar"}
        </Button>
      )}
    </div>
  );
}
