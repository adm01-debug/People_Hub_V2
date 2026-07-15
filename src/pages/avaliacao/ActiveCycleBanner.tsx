import { Calendar, Play } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatLocalDateBR } from "@/lib/dates";
import { daysUntil } from "./helpers";

interface Props {
  cycle: { name: string; start_date: string; end_date: string };
}

export function ActiveCycleBanner({ cycle }: Props) {
  return (
    <Card className="shadow-card border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
      <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-lg bg-primary/10">
            <Play className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Ciclo ativo</p>
            <h3 className="font-semibold text-lg">{cycle.name}</h3>
            <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
              <Calendar className="h-3 w-3" />
              {formatLocalDateBR(cycle.start_date)} — {formatLocalDateBR(cycle.end_date)}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold text-primary">
            {Math.max(0, daysUntil(cycle.end_date))}
          </p>
          <p className="text-xs text-muted-foreground">dias restantes</p>
        </div>
      </CardContent>
    </Card>
  );
}
