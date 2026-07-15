import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertCircle, Clock, History, Settings as SettingsIcon, ShieldCheck } from "lucide-react";

export interface PontoTabsBarProps {
  canReview: boolean;
}

export function PontoTabsBar({ canReview }: PontoTabsBarProps) {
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
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span>Geolocalização Ativa</span>
        </div>
      </div>
    </div>
  );
}
