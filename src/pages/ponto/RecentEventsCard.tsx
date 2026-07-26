import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, History } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { EVENT_META, FALLBACK_EVENT_META } from "./constants";
import type { TimeEntry } from "@/hooks/ponto/usePonto";

export interface RecentEventsCardProps {
  entries: TimeEntry[];
  loading: boolean;
  lastEntry: { type: string; time: string } | null;
}

export function RecentEventsCard({ entries, loading, lastEntry }: RecentEventsCardProps) {
  return (
    <Card>
      <CardHeader className="pb-2 border-b">
        <CardTitle className="text-lg flex items-center gap-2">
          <History className="w-5 h-5 text-primary" /> Últimos Eventos
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4 px-0">
        <div className="space-y-0">
          {loading && entries.length === 0 ? (
            <p className="px-6 py-8 text-sm text-muted-foreground text-center">
              Carregando eventos…
            </p>
          ) : entries.length === 0 ? (
            <p className="px-6 py-8 text-sm text-muted-foreground text-center">
              Nenhum evento registrado ainda hoje.
            </p>
          ) : (
            entries.slice(0, 5).map((e) => {
              const meta = EVENT_META[e.type] ?? FALLBACK_EVENT_META;
              const d = new Date(e.entry_at);
              const isToday = d.toDateString() === new Date().toDateString();
              const Icon = meta.icon;
              return (
                <div
                  key={e.id}
                  className="flex items-center gap-4 px-6 py-4 hover:bg-muted/50 transition-colors border-b last:border-0"
                >
                  <div
                    className={cn(
                      "p-2 rounded-lg bg-background border shadow-sm",
                      meta.color,
                    )}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold">{meta.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {isToday ? "Hoje" : d.toLocaleDateString("pt-BR")}
                    </p>
                  </div>
                  <p className="text-sm font-mono font-bold">
                    {d.toLocaleTimeString("pt-BR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              );
            })
          )}
          {lastEntry && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              className="flex items-center gap-4 px-6 py-4 bg-primary/5 border-b last:border-0"
            >
              <div className="p-2 rounded-lg bg-primary text-primary-foreground shadow-sm">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold">{lastEntry.type}</p>
                <p className="text-xs text-muted-foreground">Agora</p>
              </div>
              <p className="text-sm font-mono font-bold text-primary">{lastEntry.time}</p>
            </motion.div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
