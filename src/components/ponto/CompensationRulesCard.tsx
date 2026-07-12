import { useMemo, useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Scale, TrendingUp, TrendingDown, CalendarClock } from "lucide-react";
import { computeHoursBank } from "@/lib/ponto/hoursBank";
import { evaluateCompensation, type CompensationRules } from "@/lib/ponto/compensation";
import { useAuth } from "@/hooks/useAuth";
import { useHolidays } from "@/hooks/ponto/useHolidays";
import { useAbsences } from "@/hooks/ponto/useAbsences";
import { useShiftConfig } from "@/hooks/ponto/useShiftConfig";
import { supabase } from "@/integrations/supabase/client";
import type { TimeEntry } from "@/hooks/ponto/usePonto";

interface Props {
  entries: TimeEntry[];
}

function fmtHM(min: number): string {
  const sign = min < 0 ? "-" : "";
  const abs = Math.abs(Math.round(min));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h}h${String(m).padStart(2, "0")}`;
}

export function CompensationRulesCard({ entries }: Props) {
  const { user } = useAuth();
  const { config } = useShiftConfig(user?.id);
  const today = new Date();
  const fromISO = new Date(today.getFullYear(), today.getMonth() - 6, 1).toISOString().slice(0, 10);
  const toISO = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().slice(0, 10);
  const { nonWorkingDates: holidayNonWorking } = useHolidays(fromISO, toISO);
  const { approvedDates } = useAbsences(user?.id);
  const [rules, setRules] = useState<CompensationRules>({
    windowDays: 180,
    maxPositiveHours: 40,
    maxNegativeHours: 20,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!user) return;
      const { data } = await supabase
        .from("time_configurations")
        .select(
          "user_id, compensation_window_days, max_positive_balance_hours, max_negative_balance_hours",
        )
        .or(`user_id.eq.${user.id},user_id.is.null`)
        .limit(2);
      const chosen =
        (data ?? []).find((r) => r.user_id === user.id) ??
        (data ?? []).find((r) => r.user_id === null);
      if (cancelled || !chosen) return;
      setRules({
        windowDays: chosen.compensation_window_days ?? 180,
        maxPositiveHours: chosen.max_positive_balance_hours ?? 40,
        maxNegativeHours: chosen.max_negative_balance_hours ?? 20,
      });
    })();
    return () => { cancelled = true; };
  }, [user]);

  const evaluation = useMemo(() => {
    const nonWorkingDates = new Set<string>();
    for (const h of holidays) if (!h.is_working_day) nonWorkingDates.add(h.date);
    for (const a of absences) {
      if (a.status !== "aprovada") continue;
      // enumera datas da ausência
      const start = new Date(a.start_date + "T00:00:00");
      const end = new Date(a.end_date + "T00:00:00");
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        nonWorkingDates.add(
          `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
        );
      }
    }
    const summary = computeHoursBank({
      entries: entries.map((e) => ({ entry_at: e.entry_at, type: e.type })),
      targetMinPerDay: config?.workMinutesPerDay ?? 480,
      windowDays: rules.windowDays,
      nonWorkingDates,
    });
    return evaluateCompensation(summary, rules);
  }, [entries, holidays, absences, config, rules]);

  const utilizationAbs = Math.min(100, Math.abs(evaluation.utilizationPct));
  const balancePositive = evaluation.balanceMin >= 0;

  const severityBadge =
    evaluation.severity === "critical" ? "destructive" :
    evaluation.severity === "warning" ? "secondary" : "default";
  const severityLabel =
    evaluation.severity === "critical" ? "Ação necessária" :
    evaluation.severity === "warning" ? "Atenção" : "Dentro dos limites";

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-primary" aria-hidden="true" />
              Regras de Compensação
            </CardTitle>
            <CardDescription>
              Janela de {rules.windowDays} dias · Teto positivo {rules.maxPositiveHours}h ·
              Teto negativo {rules.maxNegativeHours}h
            </CardDescription>
          </div>
          <Badge variant={severityBadge} className="w-fit">{severityLabel}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Saldo atual</p>
            <p className={`text-lg font-bold ${balancePositive ? "text-primary" : "text-destructive"}`}>
              {balancePositive ? <TrendingUp className="inline w-4 h-4 mr-1" aria-hidden="true" /> : <TrendingDown className="inline w-4 h-4 mr-1" aria-hidden="true" />}
              {fmtHM(evaluation.balanceMin)}
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Extras acumuladas</p>
            <p className="text-lg font-bold">{fmtHM(evaluation.positiveMin)}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Débito acumulado</p>
            <p className="text-lg font-bold">{fmtHM(evaluation.negativeMin)}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" /> Compensar até
            </p>
            <p className="text-lg font-bold">
              {evaluation.deadline.toLocaleDateString("pt-BR")}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              Utilização do teto {balancePositive ? "positivo" : "negativo"}
            </span>
            <span className="font-mono font-semibold">{utilizationAbs.toFixed(0)}%</span>
          </div>
          <Progress
            value={utilizationAbs}
            aria-label={`Utilização ${utilizationAbs.toFixed(0)}% do teto`}
            className={
              evaluation.severity === "critical"
                ? "[&>div]:bg-destructive"
                : evaluation.severity === "warning"
                ? "[&>div]:bg-orange-500"
                : ""
            }
          />
        </div>

        <ul className="space-y-1 text-sm">
          {evaluation.messages.map((m, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary shrink-0" aria-hidden="true" />
              <span>{m}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
