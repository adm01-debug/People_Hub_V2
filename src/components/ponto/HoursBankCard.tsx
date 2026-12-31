import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { Wallet, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { computeHoursBank } from "@/lib/ponto/hoursBank";
import type { WorkedMinutesEntry } from "@/lib/ponto/workedMinutes";
import { useHolidays } from "@/hooks/ponto/useHolidays";
import { HolidaysLoadWarning } from "@/components/ponto/HolidaysLoadWarning";
import { useAbsences } from "@/hooks/ponto/useAbsences";
import { useShiftConfig } from "@/hooks/ponto/useShiftConfig";
import { useAuth } from "@/hooks/useAuth";

const DAILY_TARGET_MIN = 480;

function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function fmtSigned(min: number): string {
  const sign = min > 0 ? "+" : min < 0 ? "-" : "";
  const abs = Math.abs(min);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h}h${String(m).padStart(2, "0")}`;
}

function fmtHM(min: number): string {
  const abs = Math.max(0, Math.round(min));
  return `${String(Math.floor(abs / 60)).padStart(2, "0")}h${String(abs % 60).padStart(2, "0")}`;
}

interface Props {
  entries: WorkedMinutesEntry[];
}

/**
 * Card do banco de horas: calcula saldo do período escolhido comparando
 * minutos trabalhados vs. meta diária. Zero side effects — todo o cálculo
 * vive em `computeHoursBank`, testado em `hoursBank.test.ts`.
 */
export function HoursBankCard({ entries }: Props) {
  const [windowDays, setWindowDays] = useState<number>(30);

  const { fromISO, toISO } = useMemo(() => {
    const to = new Date();
    const from = new Date();
    from.setDate(from.getDate() - windowDays);
    return { fromISO: toISODate(from), toISO: toISODate(to) };
  }, [windowDays]);
  const { nonWorkingDates, error: holidaysError, reload: reloadHolidays } = useHolidays(fromISO, toISO);
  const { user } = useAuth();
  const { approvedDates } = useAbsences(user?.id);
  const { config: shiftConfig } = useShiftConfig(user?.id);

  const mergedNonWorking = useMemo(() => {
    const set = new Set<string>(nonWorkingDates);
    approvedDates.forEach((d) => set.add(d));
    return set;
  }, [nonWorkingDates, approvedDates]);

  const summary = useMemo(
    () => computeHoursBank({ entries, targetMinPerDay: shiftConfig?.workMinutesPerDay ?? DAILY_TARGET_MIN, windowDays, nonWorkingDates: mergedNonWorking }),
    [entries, windowDays, mergedNonWorking, shiftConfig?.workMinutesPerDay],
  );

  const isPositive = summary.balanceMin >= 0;
  const attendancePct =
    summary.daysExpected > 0
      ? Math.round((summary.daysWorked / summary.daysExpected) * 100)
      : 0;

  return (
    <Card>
      <CardHeader className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-primary" aria-hidden="true" />
            Banco de horas
          </CardTitle>
          <CardDescription>
            Diferença entre horas trabalhadas e meta diária de{" "}
            {fmtHM(shiftConfig?.workMinutesPerDay ?? DAILY_TARGET_MIN)}. Fim de semana conta como extra.
          </CardDescription>
        </div>
        <NativeSelect
          aria-label="Janela de análise do banco de horas"
          value={String(windowDays)}
          onValueChange={(v) => setWindowDays(Number(v))}
          className="w-44"
          options={[
            { value: "7", label: "Últimos 7 dias" },
            { value: "14", label: "Últimos 14 dias" },
            { value: "30", label: "Últimos 30 dias" },
            { value: "60", label: "Últimos 60 dias" },
          ]}
        />
      </CardHeader>
      <CardContent className="space-y-6">
        <HolidaysLoadWarning error={holidaysError} onRetry={reloadHolidays} />
        {/* Saldo principal */}
        <div
          className={cn(
            "rounded-2xl border-2 p-6 flex items-center justify-between gap-4 transition-colors",
            isPositive
              ? "border-green-500/30 bg-green-500/5"
              : "border-destructive/30 bg-destructive/5",
          )}
        >
          <div>
            <p className="text-xs uppercase tracking-wider font-bold text-muted-foreground">
              Saldo do período
            </p>
            <p
              className={cn(
                "text-4xl font-extrabold tabular-nums mt-1",
                isPositive ? "text-green-600" : "text-destructive",
              )}
              aria-live="polite"
            >
              {fmtSigned(summary.balanceMin)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {isPositive
                ? "Você tem horas a compensar ou receber."
                : "Você está em débito com sua meta."}
            </p>
          </div>
          <div
            className={cn(
              "p-4 rounded-2xl",
              isPositive ? "bg-green-500/10 text-green-600" : "bg-destructive/10 text-destructive",
            )}
          >
            {isPositive ? (
              <TrendingUp className="w-8 h-8" aria-hidden="true" />
            ) : (
              <TrendingDown className="w-8 h-8" aria-hidden="true" />
            )}
          </div>
        </div>

        {/* Detalhes */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Tile label="Horas extras" value={fmtHM(summary.positiveMin)} tone="positive" />
          <Tile label="Horas em débito" value={fmtHM(summary.negativeMin)} tone="negative" />
          <Tile
            label="Assiduidade"
            value={`${attendancePct}%`}
            sub={`${summary.daysWorked}/${summary.daysExpected} dias úteis`}
          />
          <Tile
            label="Total trabalhado"
            value={fmtHM(summary.totalWorkedMin)}
            sub={`Meta: ${fmtHM(summary.totalTargetMin)}`}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function Tile({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "positive" | "negative";
}) {
  return (
    <div className="rounded-xl border bg-muted/20 px-4 py-3">
      <div className="text-overline uppercase tracking-wider text-muted-foreground font-semibold">
        {label}
      </div>
      <div
        className={cn(
          "text-xl font-bold tabular-nums mt-1",
          tone === "positive" && "text-green-600",
          tone === "negative" && "text-destructive",
        )}
      >
        {value}
      </div>
      {sub && <div className="text-overline text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  );
}
