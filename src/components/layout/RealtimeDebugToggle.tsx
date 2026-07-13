import { useState } from "react";
import { WifiOff, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { supabase } from "@/integrations/supabase/client";
import { useAnnounce } from "@/hooks/useAnnounce";
import { logger } from "@/lib/logger";

/**
 * Dev-only toggle that simulates an offline scenario by disconnecting the
 * Supabase realtime socket. Triggers `CHANNEL_ERROR` on every active channel,
 * which exercises the reconnect/backoff path in `createRealtimeChannel`.
 *
 * Visible only in development (`import.meta.env.DEV`).
 */
export function RealtimeDebugToggle() {
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const announce = useAnnounce();

  if (!import.meta.env.DEV) return null;

  const handleToggle = () => {
    const rt = (supabase as unknown as { realtime?: { disconnect?: () => void; connect?: () => void } }).realtime;

    if (!simulatedOffline) {
      try {
        rt?.disconnect?.();
      } catch (e) {
        logger.warn("[realtime-debug] disconnect failed", e);
      }
      setSimulatedOffline(true);
      announce("Realtime desconectado (simulação)");
      logger.info("[realtime-debug] socket disconnected — channels should error and retry");
    } else {
      try {
        rt?.connect?.();
      } catch (e) {
        logger.warn("[realtime-debug] connect failed", e);
      }
      setSimulatedOffline(false);
      announce("Realtime reconectando");
      logger.info("[realtime-debug] socket reconnect requested");
    }
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleToggle}
          aria-pressed={simulatedOffline}
          aria-label={
            simulatedOffline
              ? "Realtime: offline simulado. Reconectar"
              : "Realtime: online. Simular offline"
          }
        >
          {simulatedOffline ? (
            <WifiOff className="h-5 w-5 text-warning" />
          ) : (
            <Wifi className="h-5 w-5" />
          )}
          <span className="sr-only">
            {simulatedOffline ? "Reconectar realtime" : "Simular offline (dev)"}
          </span>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        <p className="font-medium">
          {simulatedOffline ? "Reconectar realtime" : "Simular offline (dev)"}
        </p>
        <p className="text-xs text-muted-foreground">
          Desconecta o socket para testar o indicador de status
        </p>
      </TooltipContent>
    </Tooltip>
  );
}
