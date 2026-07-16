import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { STATUS_TONE } from "./constants";
import type { LogEntry } from "./types";

interface EventLogCardProps {
  logs: LogEntry[];
  onClear: () => void;
}

export function EventLogCard({ logs, onClear }: EventLogCardProps) {
  return (
    <Card className="shadow-card overflow-hidden">
      <CardHeader className="bg-muted/10 border-b flex flex-row items-center justify-between gap-2 space-y-0">
        <div>
          <CardTitle className="text-lg">Log de Eventos</CardTitle>
          <CardDescription>Registro histórico da telemetria de conectividade.</CardDescription>
        </div>
        <Button variant="ghost" size="sm" onClick={onClear} disabled={logs.length === 0}>
          <Trash2 className="h-4 w-4 mr-1.5" />
          Limpar
        </Button>
      </CardHeader>
      <CardContent>
        {logs.length === 0 ? (
          <p className="text-sm text-muted-foreground italic">
            Aguardando eventos… interaja com o sistema ou simule offline para gerar logs.
          </p>
        ) : (
          <ScrollArea className="h-72 rounded border bg-muted/30">
            <ul className="divide-y divide-border font-mono text-xs">
              {logs.map((entry) => (
                <li key={entry.id} className="flex items-center gap-3 px-3 py-1.5">
                  <span className="text-muted-foreground tabular-nums shrink-0">
                    {new Date(entry.ts).toLocaleTimeString("pt-BR", { hour12: false })}
                  </span>
                  <span
                    className={cn("font-semibold shrink-0 w-32", STATUS_TONE[entry.status])}
                  >
                    {entry.status}
                  </span>
                  <span className="truncate text-foreground">{entry.channel}</span>
                </li>
              ))}
            </ul>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
