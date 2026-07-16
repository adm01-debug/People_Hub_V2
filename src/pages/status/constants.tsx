import { AlertTriangle, Clock, RefreshCw, Wifi, WifiOff } from "lucide-react";
import type { RealtimeStatus } from "@/lib/realtime";
import type { StatusKind } from "./types";

export const STATUS_TONE: Record<RealtimeStatus, string> = {
  SUBSCRIBED: "text-success",
  CHANNEL_ERROR: "text-destructive",
  TIMED_OUT: "text-destructive",
  CLOSED: "text-muted-foreground",
};

export const KIND_META: Record<
  StatusKind,
  { label: string; tone: string; iconClass: string; Icon: typeof Wifi }
> = {
  subscribed: {
    label: "Conectado",
    tone: "bg-success/15 text-success border-success/30",
    iconClass: "text-success",
    Icon: Wifi,
  },
  reconnecting: {
    label: "Reconectando",
    tone: "bg-warning/15 text-warning border-warning/30",
    iconClass: "text-warning animate-spin",
    Icon: RefreshCw,
  },
  error: {
    label: "Erro",
    tone: "bg-destructive/15 text-destructive border-destructive/30",
    iconClass: "text-destructive",
    Icon: AlertTriangle,
  },
  closed: {
    label: "Fechado",
    tone: "bg-muted text-muted-foreground border-border",
    iconClass: "text-muted-foreground",
    Icon: WifiOff,
  },
  pending: {
    label: "Aguardando",
    tone: "bg-muted text-muted-foreground border-border",
    iconClass: "text-muted-foreground",
    Icon: Clock,
  },
};
