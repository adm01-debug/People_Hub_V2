import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, RefreshCw, Wifi, WifiOff, AlertTriangle, Clock, Trash2 } from "lucide-react";
import { AppLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
// import { EmptyState } from "@/components/ui/empty-state"; // Temporarily disabled if not exists
import {
  getAllRealtimeChannelStatuses,
  realtimeStatusEmitter,
  type RealtimeChannelStatus,
  type RealtimeStatus,
} from "@/lib/realtime";
import { cn } from "@/lib/utils";
import { RealtimeTestChecklist } from "@/components/status/RealtimeTestChecklist";
import { RealtimeDebugToggle } from "@/components/layout/RealtimeDebugToggle";

interface LogEntry {
  id: number;
  ts: number;
  channel: string;
  status: RealtimeStatus;
}

const MAX_LOGS = 200;

const STATUS_TONE: Record<RealtimeStatus, string> = {
  SUBSCRIBED: "text-success",
  CHANNEL_ERROR: "text-destructive",
  TIMED_OUT: "text-destructive",
  CLOSED: "text-muted-foreground",
};

type StatusKind = "subscribed" | "reconnecting" | "error" | "closed" | "pending";

function classifyStatus(s: RealtimeChannelStatus): StatusKind {
  if (s.disposed || s.lastStatus === "CLOSED") return "closed";
  if (s.lastStatus === "SUBSCRIBED") return "subscribed";
  if (s.reconnectScheduled || s.attempts > 0) return "reconnecting";
  if (s.lastStatus === "CHANNEL_ERROR" || s.lastStatus === "TIMED_OUT") return "error";
  return "pending";
}

const KIND_META: Record<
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

function formatAge(ms: number | null): string {
  if (ms === null) return "—";
  if (ms < 1000) return `${ms} ms`;
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s} s atrás`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min atrás`;
  const h = Math.floor(m / 60);
  return `${h} h atrás`;
}

function formatTimestamp(ts: number | null): string {
  if (ts === null) return "—";
  return new Date(ts).toLocaleTimeString("pt-BR");
}

export function Status() {
  const [channels, setChannels] = useState<RealtimeChannelStatus[]>(() =>
    getAllRealtimeChannelStatuses(),
  );
  const [tick, setTick] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const logIdRef = useRef(0);

  // Refresh on every realtime status emission + every 2s para atualizar `ageMs`,
  // e captura cada evento como linha de log.
  useEffect(() => {
    const refresh = () => setChannels(getAllRealtimeChannelStatuses());
    const off = realtimeStatusEmitter.on((channel, status) => {
      refresh();
      setLogs((prev) => {
        const entry: LogEntry = {
          id: ++logIdRef.current,
          ts: Date.now(),
          channel,
          status,
        };
        const next = [entry, ...prev];
        return next.length > MAX_LOGS ? next.slice(0, MAX_LOGS) : next;
      });
    });
    const interval = setInterval(() => {
      refresh();
      setTick((t) => t + 1);
    }, 2000);
    refresh();
    return () => {
      off();
      clearInterval(interval);
    };
  }, []);

  const summary = useMemo(() => {
    const counts: Record<StatusKind, number> = {
      subscribed: 0,
      reconnecting: 0,
      error: 0,
      closed: 0,
      pending: 0,
    };
    for (const c of channels) counts[classifyStatus(c)]++;
    return counts;
  }, [channels]);

  const sorted = useMemo(() => {
    const order: Record<StatusKind, number> = {
      error: 0,
      reconnecting: 1,
      pending: 2,
      subscribed: 3,
      closed: 4,
    };
    return [...channels].sort((a, b) => {
      const da = order[classifyStatus(a)];
      const db = order[classifyStatus(b)];
      if (da !== db) return da - db;
      return a.name.localeCompare(b.name);
    });
  }, [channels]);

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-card p-6 rounded-2xl border shadow-sm relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative z-10">
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3 text-foreground">
              <div className="p-2 rounded-xl bg-primary/10 shadow-inner">
                <Activity className="h-8 w-8 text-primary" />
              </div>
              Monitor de Conectividade
            </h1>
            <p className="text-sm text-muted-foreground mt-2 max-w-2xl">
              Diagnóstico em tempo real da infraestrutura de dados. Esta página monitora a saúde das conexões bi-direcionais e a latência da rede.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 relative z-10">
            <RealtimeDebugToggle />
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if ('vibrate' in navigator) navigator.vibrate(5);
                setChannels(getAllRealtimeChannelStatuses());
              }}
              className="hover:bg-primary/5 hover:text-primary transition-colors"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Atualizar agora
            </Button>
          </div>
        </header>

        <RealtimeTestChecklist />

        {/* Summary cards */}
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
          {(Object.keys(KIND_META) as StatusKind[]).map((kind) => {
            const meta = KIND_META[kind];
            return (
              <Card key={kind} className="shadow-card hover:shadow-md transition-all hover:-translate-y-0.5 border-l-4 border-l-transparent group">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      {meta.label}
                    </span>
                    <div className={cn("p-1.5 rounded-lg bg-muted/50 group-hover:bg-background transition-colors", meta.iconClass)}>
                      <meta.Icon className="h-4 w-4" aria-hidden />
                    </div>
                  </div>
                  <p className="text-3xl font-bold tracking-tight tabular-nums">{summary[kind]}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Channels list */}
        <Card className="shadow-card overflow-hidden">
          <CardHeader className="bg-muted/10 border-b">
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg">Canais Ativos</CardTitle>
              <Badge variant="outline" className="font-mono text-[10px] py-0">{channels.length}</Badge>
            </div>
            <CardDescription>
              Monitoramento individual das conexões por módulo.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            {channels.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <WifiOff className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <h3 className="text-lg font-medium">Sem canais ativos</h3>
                <p className="text-sm text-muted-foreground">Abra outras páginas do sistema para que os canais realtime sejam abertos e apareçam aqui.</p>
              </div>
            ) : (
              <ul className="space-y-2" data-tick={tick}>
                {sorted.map((ch) => {
                  const kind = classifyStatus(ch);
                  const meta = KIND_META[kind];
                  return (
                    <li
                      key={ch.name}
                      className={cn(
                        "flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between transition-all hover:shadow-sm",
                        meta.tone,
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <meta.Icon
                          className={cn(
                            "h-5 w-5 shrink-0",
                            kind === "reconnecting" && "animate-spin",
                          )}
                          aria-hidden
                        />
                        <div className="min-w-0">
                          <p className="font-mono text-sm font-medium truncate">
                            {ch.name}
                          </p>
                          <p className="text-xs opacity-80">
                            Último status: <span className="font-medium">{ch.lastStatus}</span>{" "}
                            · {formatAge(ch.ageMs)}{" "}
                            {ch.lastStatusAt !== null && (
                              <span className="opacity-70">
                                ({formatTimestamp(ch.lastStatusAt)})
                              </span>
                            )}
                          </p>
                          {ch.lastError && (
                            <p className="text-xs mt-1 font-mono opacity-90">
                              ⚠ {ch.lastError}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant="outline" className="bg-background/60">
                          {meta.label}
                        </Badge>
                        {ch.attempts > 0 && (
                          <Badge variant="outline" className="bg-background/60">
                            tentativa {ch.attempts}/{ch.maxAttempts}
                          </Badge>
                        )}
                        {ch.suppressedWarns > 0 && (
                          <Badge variant="outline" className="bg-background/60">
                            +{ch.suppressedWarns} avisos suprimidos
                          </Badge>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Live event log */}
        <Card className="shadow-card overflow-hidden">
          <CardHeader className="bg-muted/10 border-b flex flex-row items-center justify-between gap-2 space-y-0">
            <div>
              <CardTitle className="text-lg">Log de Eventos</CardTitle>
              <CardDescription>
                Registro histórico da telemetria de conectividade.
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLogs([])}
              disabled={logs.length === 0}
            >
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
                        className={cn(
                          "font-semibold shrink-0 w-32",
                          STATUS_TONE[entry.status],
                        )}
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

        <p className="text-xs text-muted-foreground">
          Dica: inspecione via DevTools com{" "}
          <code className="font-mono px-1 py-0.5 rounded bg-muted">__realtimeStatusAll()</code>{" "}
          ou{" "}
          <code className="font-mono px-1 py-0.5 rounded bg-muted">
            console.table(__realtimeDebug())
          </code>{" "}
          para ver attempts e warns suprimidos por canal.
        </p>
      </div>
    </AppLayout>
  );
}
