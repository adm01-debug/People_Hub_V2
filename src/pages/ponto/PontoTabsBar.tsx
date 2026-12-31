import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { GeoStatus } from "@/hooks/useGeolocation";
import { cn } from "@/lib/utils";
import { AlertCircle, Clock, History, Settings as SettingsIcon, ShieldCheck } from "lucide-react";

export interface PontoTabsBarProps {
  canReview: boolean;
  geoStatus: GeoStatus;
}

function geoBadge(geoStatus: GeoStatus): { label: string; dot: string } {
  if (geoStatus === "granted") {
    return { label: "Geolocalização ativa", dot: "bg-success animate-pulse" };
  }
  if (geoStatus === "idle" || geoStatus === "requesting") {
    return { label: "Verificando localização", dot: "bg-warning animate-pulse" };
  }
  return { label: "Localização indisponível", dot: "bg-destructive" };
}

export function PontoTabsBar({ canReview, geoStatus }: PontoTabsBarProps) {
  const badge = geoBadge(geoStatus);
  return (
    <div className="flex items-center justify-between mb-6 overflow-x-auto pb-2 scrollbar-none">
      <TabsList className="bg-muted/50 p-1">
        <TabsTrigger value="register" className="gap-2">
          <Clock className="w-4 h-4" /> Registrar
        </TabsTrigger>
        <TabsTrigger value="history" className="gap-2">
          <History className="w-4 h-4" /> Histórico
        </TabsTrigger>
        <TabsTrigger value="adjustments" className="gap-2">
          <AlertCircle className="w-4 h-4" /> Ajustes
        </TabsTrigger>
        {canReview && (
          <TabsTrigger value="manager" className="gap-2">
            <ShieldCheck className="w-4 h-4" /> Aprovações
          </TabsTrigger>
        )}
        <TabsTrigger value="settings" className="gap-2">
          <SettingsIcon className="w-4 h-4" /> Configurações
        </TabsTrigger>
      </TabsList>

      <div className="hidden md:flex items-center gap-4 text-sm font-medium">
        <div className="flex items-center gap-2">
          <div className={cn("w-2 h-2 rounded-full", badge.dot)} />
          <span>{badge.label}</span>
        </div>
      </div>
    </div>
  );
}
