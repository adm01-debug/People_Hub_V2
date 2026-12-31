import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CartesianGrid } from "@/components/charts/recharts-fixes";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { BarChart3 } from "lucide-react";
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

function formatShortDate(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

function minutesToHours(min: number): number {
  return Math.round((min / 60) * 100) / 100;
}

interface Props {
  entries: WorkedMinutesEntry[];
}

/**
 * Painel analítico com gráficos de horas por dia e saldo acumulado.
 * Reutiliza `computeHoursBank` para garantir consistência com o card de banco de horas.
 */
export function AnalyticsCard({ entries }: Props) {
  const [windowDays, setWindowDays] = useState<number>(30);
  const { user } = useAuth();

  const { fromISO, toISO } = useMemo(() => {
    const to = new Date();
    const from = new Date();
    from.setDate(from.getDate() - windowDays);
    return { fromISO: toISODate(from), toISO: toISODate(to) };
  }, [windowDays]);

  const { nonWorkingDates, error: holidaysError, reload: reloadHolidays } = useHolidays(fromISO, toISO);
  const { approvedDates } = useAbsences(user?.id);
  const { config: shiftConfig } = useShiftConfig(user?.id);

  const mergedNonWorking = useMemo(() => {
    const set = new Set<string>(nonWorkingDates);
    approvedDates.forEach((d) => set.add(d));
    return set;
  }, [nonWorkingDates, approvedDates]);

  const summary = useMemo(
    () =>
      computeHoursBank({
        entries,
        targetMinPerDay: shiftConfig?.workMinutesPerDay ?? DAILY_TARGET_MIN,
        windowDays,
        nonWorkingDates: mergedNonWorking,
      }),
    [entries, windowDays, mergedNonWorking, shiftConfig?.workMinutesPerDay],
  );

  const dailyData = useMemo(
    () =>
      summary.days.map((d) => ({
        date: formatShortDate(d.date),
        trabalhadas: minutesToHours(d.workedMin),
        meta: minutesToHours(d.targetMin),
        delta: minutesToHours(d.deltaMin),
      })),
    [summary.days],
  );

  const cumulativeData = useMemo(() => {
    let acc = 0;
    return summary.days.map((d) => {
      acc += d.deltaMin;
      return {
        date: formatShortDate(d.date),
        saldo: minutesToHours(acc),
      };
    });
  }, [summary.days]);

  return (
    <Card>
      <CardHeader className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" aria-hidden="true" />
            Análise de horas
          </CardTitle>
          <CardDescription>
            Comparativo diário entre horas trabalhadas e meta, e evolução do saldo acumulado no período.
          </CardDescription>
        </div>
        <NativeSelect
          aria-label="Janela de análise"
          value={String(windowDays)}
          onValueChange={(v) => setWindowDays(Number(v))}
          className="w-44"
          options={[
            { value: "7", label: "Últimos 7 dias" },
            { value: "14", label: "Últimos 14 dias" },
            { value: "30", label: "Últimos 30 dias" },
            { value: "60", label: "Últimos 60 dias" },
            { value: "90", label: "Últimos 90 dias" },
          ]}
        />
      </CardHeader>
      <CardContent className="space-y-8">
        <HolidaysLoadWarning error={holidaysError} onRetry={reloadHolidays} />
        <section aria-labelledby="chart-daily">
          <h3 id="chart-daily" className="text-sm font-semibold mb-2">
            Horas trabalhadas vs meta (por dia)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  unit="h"
                  width={40}
                />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(v: number, name) => [`${v}h`, name === "trabalhadas" ? "Trabalhadas" : "Meta"]}
                />
                <Bar dataKey="meta" fill="hsl(var(--muted-foreground) / 0.25)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="trabalhadas" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section aria-labelledby="chart-cumulative">
          <h3 id="chart-cumulative" className="text-sm font-semibold mb-2">
            Saldo acumulado (horas)
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={cumulativeData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  unit="h"
                  width={40}
                />
                <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" strokeDasharray="4 4" />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(v: number) => [`${v}h`, "Saldo"]}
                />
                <Line
                  type="monotone"
                  dataKey="saldo"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </CardContent>
    </Card>
  );
}
