import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Coffee, LogIn, LogOut, Timer } from "lucide-react";
import { LocationCard } from "@/components/ponto/LocationCard";
import { useAuth } from "@/hooks/useAuth";
import { useShiftConfig } from "@/hooks/ponto/useShiftConfig";
import { DAILY_TARGET_MIN } from "./constants";

function fmtTarget(min: number): string {
  const abs = Math.max(0, Math.round(min));
  return `${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}
import type { UseGeolocationResult } from "@/hooks/useGeolocation";
import type { PontoStatus, PontoActionType } from "@/hooks/ponto/usePonto";

export interface PunchCardProps {
  status: PontoStatus;
  geo: UseGeolocationResult;
  onAction: (type: PontoActionType) => void;
}

export function PunchCard({ status, geo, onAction }: PunchCardProps) {
  const { user } = useAuth();
  const { config } = useShiftConfig(user?.id);
  const targetMin = config?.workMinutesPerDay ?? DAILY_TARGET_MIN;

  return (
    <Card className="lg:col-span-2 overflow-hidden border-2 border-primary/10 shadow-xl shadow-primary/5">
      <CardHeader className="border-b bg-muted/30 pb-4">
        <div className="flex justify-between items-center">
          <div>
            <CardTitle className="text-2xl">Bater Ponto</CardTitle>
            <CardDescription>Confirme sua localização para registrar</CardDescription>
          </div>
          <Badge
            variant={status === "working" ? "default" : status === "break" ? "secondary" : "outline"}
            className="px-4 py-1 text-sm font-bold"
          >
            {status === "working"
              ? "EM JORNADA"
              : status === "break"
                ? "EM INTERVALO"
                : "FORA DE TURNO"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-8">
        <div className="flex flex-col items-center justify-center space-y-10">
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 rounded-full blur-3xl scale-150 animate-pulse" />
            <div className="relative w-48 h-48 rounded-full border-8 border-background bg-card flex flex-col items-center justify-center shadow-inner z-10 overflow-hidden">
              <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary via-transparent to-transparent" />
              <Timer className="w-12 h-12 text-primary mb-2 animate-bounce" />
              <span className="text-3xl font-mono font-bold tracking-tight">{fmtTarget(targetMin)}</span>
              <span className="text-overline uppercase font-bold text-muted-foreground">
                Meta Diária
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 w-full max-w-md">
            {status === "outside" ? (
              <Button
                size="lg"
                className="col-span-2 h-24 text-xl font-bold rounded-2xl shadow-lg shadow-primary/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
                onClick={() => onAction("check_in")}
              >
                <LogIn className="w-6 h-6 mr-3" /> Registrar Entrada
              </Button>
            ) : status === "working" ? (
              <>
                <Button
                  variant="secondary"
                  size="lg"
                  className="h-24 text-lg font-bold rounded-2xl border-2 border-primary/10 hover:bg-primary/5 transition-all"
                  onClick={() => onAction("break_start")}
                >
                  <Coffee className="w-6 h-6 mr-3" /> Pausa
                </Button>
                <Button
                  variant="destructive"
                  size="lg"
                  className="h-24 text-lg font-bold rounded-2xl shadow-lg shadow-destructive/20 transition-all hover:scale-[1.02]"
                  onClick={() => onAction("check_out")}
                >
                  <LogOut className="w-6 h-6 mr-3" /> Finalizar
                </Button>
              </>
            ) : (
              <Button
                size="lg"
                className="col-span-2 h-24 text-xl font-bold rounded-2xl shadow-lg shadow-primary/25 transition-all"
                onClick={() => onAction("break_end")}
              >
                <Timer className="w-6 h-6 mr-3" /> Retornar ao Trabalho
              </Button>
            )}
          </div>

          <LocationCard geo={geo} />
        </div>
      </CardContent>
    </Card>
  );
}
