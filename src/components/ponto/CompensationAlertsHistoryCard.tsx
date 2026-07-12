import { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

interface AlertRow {
  id: string;
  user_id: string;
  balance_min: number;
  over_cap_min: number;
  under_cap_min: number;
  severity: "ok" | "warning" | "critical";
  notified: boolean;
  notes: string | null;
  created_at: string;
  profiles?: { full_name: string | null; email: string | null } | null;
}

function formatHours(min: number): string {
  const sign = min < 0 ? "-" : "";
  const abs = Math.abs(min);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h}h${String(m).padStart(2, "0")}`;
}

export function CompensationAlertsHistoryCard() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [rows, setRows] = useState<AlertRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    const { data, error: qErr } = await supabase
      .from("compensation_alert_log")
      .select("id,user_id,balance_min,over_cap_min,under_cap_min,severity,notified,notes,created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    if (qErr) {
      setError(qErr.message);
      setLoading(false);
      return;
    }
    const userIds = Array.from(new Set((data ?? []).map((r) => r.user_id)));
    let profilesMap = new Map<string, { full_name: string | null; email: string | null }>();
    if (userIds.length > 0) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("id,full_name,email")
        .in("id", userIds);
      profilesMap = new Map((profs ?? []).map((p) => [p.id, { full_name: p.full_name, email: p.email }]));
    }
    setRows(
      (data ?? []).map((r) => ({
        ...(r as AlertRow),
        profiles: profilesMap.get(r.user_id) ?? null,
      })),
    );
    setLoading(false);
  };

  useEffect(() => {
    if (isAdmin) void load();
    else setLoading(false);
  }, [isAdmin]);

  if (!isAdmin) return null;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-warning" />
            Histórico de alertas de compensação
          </CardTitle>
          <CardDescription>
            Últimos 50 disparos automáticos do job diário de banco de horas crítico
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && (
          <div className="flex items-center gap-2 text-sm text-destructive">
            <AlertTriangle className="w-4 h-4" />
            {error}
          </div>
        )}
        {loading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            Nenhum alerta crítico registrado até o momento.
          </p>
        ) : (
          <div className="divide-y rounded-lg border">
            {rows.map((r) => {
              const name = r.profiles?.full_name || r.profiles?.email || r.user_id.slice(0, 8);
              const when = formatDistanceToNow(new Date(r.created_at), {
                addSuffix: true,
                locale: ptBR,
              });
              const badgeVariant =
                r.severity === "critical" ? "destructive" : r.severity === "warning" ? "secondary" : "outline";
              return (
                <div key={r.id} className="p-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-medium truncate">{name}</p>
                    <p className="text-xs text-muted-foreground">{when}</p>
                    <p className="text-xs mt-1">
                      Saldo: <span className="font-mono">{formatHours(r.balance_min)}</span>
                      {r.over_cap_min > 0 && (
                        <span className="ml-2 text-destructive">
                          +{formatHours(r.over_cap_min)} acima do teto
                        </span>
                      )}
                      {r.under_cap_min > 0 && (
                        <span className="ml-2 text-destructive">
                          -{formatHours(r.under_cap_min)} abaixo do teto
                        </span>
                      )}
                    </p>
                    {r.notes && (
                      <p className="text-xs text-muted-foreground mt-1 truncate" title={r.notes}>
                        {r.notes}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <Badge variant={badgeVariant as "destructive" | "secondary" | "outline"}>
                      {r.severity}
                    </Badge>
                    <Badge variant={r.notified ? "default" : "outline"} className="text-[10px]">
                      {r.notified ? "notificado" : "não notificado"}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
