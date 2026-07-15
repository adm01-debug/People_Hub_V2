import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export interface PontoHeaderProps {
  currentTime: Date;
}

export function PontoHeader({ currentTime }: PontoHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
      <div className="space-y-2">
        <div className="flex items-center gap-2 mb-2">
          <Badge
            variant="outline"
            className="px-2 py-0.5 border-primary/20 bg-primary/5 text-primary animate-pulse"
          >
            Sistema de Ponto em Tempo Real
          </Badge>
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-foreground lg:text-5xl">
          Ponto <span className="text-primary">Eletrônico</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl">
          Registre sua jornada com geolocalização e inteligência, garantindo transparência e
          precisão em cada segundo.
        </p>
      </div>

      <div className="bg-card/50 backdrop-blur-sm border rounded-2xl p-6 shadow-sm min-w-[240px] flex flex-col items-center justify-center">
        <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-1">
          Hora Atual
        </span>
        <span className="text-4xl font-mono font-bold text-primary tabular-nums">
          {format(currentTime, "HH:mm:ss")}
        </span>
        <span className="text-xs text-muted-foreground mt-1 font-medium">
          {format(currentTime, "EEEE, dd 'de' MMMM", { locale: ptBR })}
        </span>
      </div>
    </div>
  );
}
