import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Download, History, RefreshCw, Send, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { NativeSelect } from "@/components/ui/native-select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useViewPreferences } from "@/hooks/useViewPreferences";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CompensationAlertsUserDialog } from "./CompensationAlertsUserDialog";

import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CartesianGrid } from "@/components/charts/recharts-fixes";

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

type SeverityFilter = "all" | "critical" | "warning" | "ok";
type PeriodFilter = "24h" | "7d" | "30d" | "all";

interface FiltersState {
  severity: SeverityFilter;
  period: PeriodFilter;
  selectedDay: string | null;
}

const DEFAULT_FILTERS: FiltersState = {
  severity: "all",
  period: "7d",
  selectedDay: null,
};

const SEVERITIES: readonly SeverityFilter[] = ["all", "critical", "warning", "ok"];
const PERIODS: readonly PeriodFilter[] = ["24h", "7d", "30d", "all"];

function validateFilters(raw: unknown): FiltersState | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<FiltersState>;
  const severity = SEVERITIES.includes(r.severity as SeverityFilter) ? (r.severity as SeverityFilter) : "all";
  const period = PERIODS.includes(r.period as PeriodFilter) ? (r.period as PeriodFilter) : "7d";
  const selectedDay =
    typeof r.selectedDay === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.selectedDay) ? r.selectedDay : null;
  return { severity, period, selectedDay };
}

const PERIOD_HOURS: Record<PeriodFilter, number | null> = {
  "24h": 24,
  "7d": 24 * 7,
  "30d": 24 * 30,
  all: null,
};


function formatHours(min: number): string {
  const sign = min < 0 ? "-" : "";
  const abs = Math.abs(min);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h}h${String(m).padStart(2, "0")}`;
}

function csvEscape(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function CompensationAlertsHistoryCard() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [rows, setRows] = useState<AlertRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [drillUser, setDrillUser] = useState<{ id: string; name: string | null } | null>(null);
  const { values: filters, setValues: setFilters } = useViewPreferences<FiltersState>(
    "compensation-alerts:filters",
    DEFAULT_FILTERS,
    validateFilters,
  );
  const { severity, period, selectedDay } = filters;
  const setSeverity = useCallback(
    (next: SeverityFilter) => setFilters((prev) => ({ ...prev, severity: next, selectedDay: null })),
    [setFilters],
  );
  const setPeriod = useCallback(
    (next: PeriodFilter) => setFilters((prev) => ({ ...prev, period: next, selectedDay: null })),
    [setFilters],
  );
  const setSelectedDay = useCallback(
    (updater: string | null | ((prev: string | null) => string | null)) =>
      setFilters((prev) => ({
        ...prev,
        selectedDay: typeof updater === "function" ? updater(prev.selectedDay) : updater,
      })),
    [setFilters],
  );




  const load = async () => {
    setLoading(true);
    setError(null);
    let q = supabase
      .from("compensation_alert_log")
      .select("id,user_id,balance_min,over_cap_min,under_cap_min,severity,notified,notes,created_at")
      .order("created_at", { ascending: false })
      .limit(200);

    const hours = PERIOD_HOURS[period];
    if (hours !== null) {
      const since = new Date(Date.now() - hours * 3600 * 1000).toISOString();
      q = q.gte("created_at", since);
    }
    if (severity !== "all") q = q.eq("severity", severity);

    const { data, error: qErr } = await q;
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

  const resend = async (id: string) => {
    setResendingId(id);
    try {
      const { data, error: rErr } = await supabase.rpc("resend_compensation_alert", { _alert_id: id });
      if (rErr) {
        toast.error("Falha ao reenviar: " + rErr.message);
        return;
      }
      const res = data as { ok: boolean; error?: string } | null;
      if (res?.ok) {
        toast.success("Notificação reenviada");
        setRows((prev) => prev.map((r) => (r.id === id ? { ...r, notified: true } : r)));
      } else {
        toast.warning("Não enviado: " + (res?.error ?? "desconhecido"));
      }
    } finally {
      setResendingId(null);
    }
  };

  useEffect(() => {
    if (isAdmin) void load();
    else setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, severity, period]);

  const exportCsv = () => {
    const headers = [
      "created_at",
      "user_id",
      "name",
      "email",
      "severity",
      "notified",
      "balance_min",
      "over_cap_min",
      "under_cap_min",
      "notes",
    ];
    const lines = [headers.join(",")];
    for (const r of selectedDay ? rows.filter((x) => x.created_at.slice(0, 10) === selectedDay) : rows) {
      lines.push(
        [
          r.created_at,
          r.user_id,
          r.profiles?.full_name ?? "",
          r.profiles?.email ?? "",
          r.severity,
          r.notified,
          r.balance_min,
          r.over_cap_min,
          r.under_cap_min,
          r.notes ?? "",
        ]
          .map(csvEscape)
          .join(","),
      );
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `alertas-compensacao-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const counts = useMemo(() => {
    const c = { critical: 0, warning: 0, ok: 0 };
    for (const r of rows) c[r.severity]++;
    return c;
  }, [rows]);

  const trend = useMemo(() => {
    const byDay = new Map<string, { critical: number; warning: number; ok: number; fullDay: string }>();
    for (const r of rows) {
      const day = r.created_at.slice(0, 10);
      const cur = byDay.get(day) ?? { critical: 0, warning: 0, ok: 0, fullDay: day };
      cur[r.severity]++;
      byDay.set(day, cur);
    }
    return Array.from(byDay.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, v]) => ({
        day: day.slice(5),
        fullDay: v.fullDay,
        critical: v.critical,
        warning: v.warning,
        ok: v.ok,
      }));
  }, [rows]);

  const visibleRows = useMemo(
    () => (selectedDay ? rows.filter((r) => r.created_at.slice(0, 10) === selectedDay) : rows),
    [rows, selectedDay],
  );

  if (!isAdmin) return null;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between space-y-0 gap-4 flex-wrap">
        <div>
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-warning" />
            Histórico de alertas de compensação
          </CardTitle>
          <CardDescription>
            {rows.length} registros — críticos: {counts.critical} · atenção: {counts.warning} · ok: {counts.ok}
          </CardDescription>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <NativeSelect
            value={period}
            onValueChange={(v) => setPeriod(v as PeriodFilter)}
            className="h-9 w-36"
            options={[
              { value: "24h", label: "Últimas 24h" },
              { value: "7d", label: "Últimos 7 dias" },
              { value: "30d", label: "Últimos 30 dias" },
              { value: "all", label: "Tudo" },
            ]}
          />
          <NativeSelect
            value={severity}
            onValueChange={(v) => setSeverity(v as SeverityFilter)}
            className="h-9 w-40"
            options={[
              { value: "all", label: "Todas severidades" },
              { value: "critical", label: "Crítico" },
              { value: "warning", label: "Atenção" },
              { value: "ok", label: "OK" },
            ]}
          />
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={visibleRows.length === 0}>
            <Download className="w-4 h-4 mr-2" />
            CSV
          </Button>
        </div>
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
            Nenhum alerta registrado para o filtro selecionado.
          </p>
        ) : (
          <>
            {trend.length > 1 && (
              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={trend}
                    margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                    onClick={(state) => {
                      const payload = (state as { activePayload?: Array<{ payload?: { fullDay?: string } }> } | null)
                        ?.activePayload?.[0]?.payload;
                      if (!payload?.fullDay) return;
                      setSelectedDay((prev) => (prev === payload.fullDay ? null : payload.fullDay ?? null));
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="critical" stackId="s" fill="hsl(var(--destructive))" name="Crítico" cursor="pointer" />
                    <Bar dataKey="warning" stackId="s" fill="hsl(var(--warning))" name="Atenção" cursor="pointer" />
                    <Bar dataKey="ok" stackId="s" fill="hsl(var(--muted-foreground))" name="OK" cursor="pointer" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            {selectedDay && (
              <div className="flex items-center justify-between rounded-md border bg-muted/40 px-3 py-2 text-xs">
                <span>
                  Filtrando por <span className="font-mono font-semibold">{selectedDay}</span> ({visibleRows.length} registros)
                </span>
                <Button variant="ghost" size="sm" className="h-7" onClick={() => setSelectedDay(null)}>
                  Limpar
                </Button>
              </div>
            )}
            <div className="divide-y rounded-lg border max-h-[520px] overflow-auto">
              {visibleRows.map((r) => {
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
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 mt-1"
                        onClick={() => setDrillUser({ id: r.user_id, name: r.profiles?.full_name ?? r.profiles?.email ?? null })}
                      >
                        <History className="w-3 h-3 mr-1" />
                        Histórico
                      </Button>
                      {!r.notified && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 mt-1"
                          disabled={resendingId === r.id}
                          onClick={() => resend(r.id)}
                        >
                          <Send className={`w-3 h-3 mr-1 ${resendingId === r.id ? "animate-pulse" : ""}`} />
                          Reenviar
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </CardContent>
      <CompensationAlertsUserDialog
        open={drillUser !== null}
        onOpenChange={(v) => { if (!v) setDrillUser(null); }}
        userId={drillUser?.id ?? null}
        userName={drillUser?.name ?? null}
      />
    </Card>
  );
}

