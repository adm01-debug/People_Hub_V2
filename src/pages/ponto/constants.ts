import { Clock, Coffee, LogIn, LogOut, Timer } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface EventMetaEntry {
  label: string;
  icon: LucideIcon;
  color: string;
}

export const EVENT_META: Record<string, EventMetaEntry> = {
  check_in: { label: "Entrada", icon: LogIn, color: "text-green-500" },
  break_start: { label: "Início Intervalo", icon: Coffee, color: "text-orange-500" },
  break_end: { label: "Fim Intervalo", icon: Timer, color: "text-blue-500" },
  check_out: { label: "Saída", icon: LogOut, color: "text-red-500" },
};

export const FALLBACK_EVENT_META: EventMetaEntry = {
  label: "Evento",
  icon: Clock,
  color: "text-muted-foreground",
};

export const DAILY_TARGET_MIN = 480; // 8h

export function fmtHM(min: number): string {
  const m = Math.max(0, Math.round(min));
  return `${String(Math.floor(m / 60)).padStart(2, "0")}h ${String(m % 60).padStart(2, "0")}m`;
}
