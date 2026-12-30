import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { NativeSelect } from "@/components/ui/native-select";
import { Users, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTeamAttendance } from "@/hooks/ponto/useTeamAttendance";
import { useShiftConfig } from "@/hooks/ponto/useShiftConfig";
import { useAuth } from "@/hooks/useAuth";

const DEFAULT_DAILY_TARGET_MIN = 480; // 8h (fallback enquanto a config carrega)

function fmtHM(min: number): string {
  const m = Math.max(0, Math.round(min));
  return `${String(Math.floor(m / 60)).padStart(2, "0")}h${String(m % 60).padStart(2, "0")}`;
}

/**
 * Calcula a intensidade (0..1) da célula em função do progresso frente à meta
 * diária. Zero = sem marcação; 1 = meta cumprida.
 */
function intensity(workedMin: number, targetMin: number): number {
  if (workedMin <= 0) return 0;
  return Math.min(1, workedMin / Math.max(1, targetMin));
}

function cellColor(workedMin: number, targetMin: number): string {
  const i = intensity(workedMin, targetMin);
  if (i === 0) return "bg-muted/40";
  // Bandas discretas para acessibilidade visual (evita gradiente ilegível).
  if (i < 0.25) return "bg-primary/15";
  if (i < 0.5) return "bg-primary/35";
  if (i < 0.85) return "bg-primary/60";
  return "bg-primary/90";
}

function dayLabel(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

function weekday(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d)
    .toLocaleDateString("pt-BR", { weekday: "short" })
    .replace(".", "")
    .slice(0, 3);
}

export function TeamAttendanceHeatmap() {
  const [windowDays, setWindowDays] = useState<number>(30);
  const { data, isLoading, isError } = useTeamAttendance(windowDays);
  const { user } = useAuth();
  const { config: shiftConfig } = useShiftConfig(user?.id);
  const targetMin = shiftConfig?.workMinutesPerDay ?? DEFAULT_DAILY_TARGET_MIN;
  const legendTargets = useMemo(
    () => [0, 0.2, 0.5, 0.8, 1].map((p) => Math.round(targetMin * p)),
    [targetMin],
  );

  const summary = useMemo(() => {
    const rows = data?.rows ?? [];
    if (rows.length === 0) return { totalHours: 0, avgAttendance: 0, activeMembers: 0 };
    const totalMin = rows.reduce((sum, r) => sum + r.totalMin, 0);
    const activeMembers = rows.filter((r) => r.daysWorked > 0).length;
    const possibleDays = (data?.days.length ?? 0) * rows.length;
    const workedDays = rows.reduce((sum, r) => sum + r.daysWorked, 0);
    const avgAttendance = possibleDays > 0 ? Math.round((workedDays / possibleDays) * 100) : 0;
    return { totalHours: Math.round(totalMin / 60), avgAttendance, activeMembers };
  }, [data]);

  return (
    <Card>
      <CardHeader className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" aria-hidden="true" />
            Assiduidade da equipe
          </CardTitle>
          <CardDescription>
            Heatmap dos últimos {windowDays} dias — quanto mais escuro, mais próximo da meta diária configurada.
          </CardDescription>
        </div>
        <div className="flex items-end gap-3">
          <NativeSelect
            aria-label="Janela de análise"
            value={String(windowDays)}
            onValueChange={(v) => setWindowDays(Number(v))}
            className="w-40"
            options={[
              { value: "7", label: "Últimos 7 dias" },
              { value: "14", label: "Últimos 14 dias" },
              { value: "30", label: "Últimos 30 dias" },
              { value: "60", label: "Últimos 60 dias" },
            ]}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Sumário */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <SummaryTile label="Colaboradores ativos" value={`${summary.activeMembers}`} />
          <SummaryTile
            label="Assiduidade média"
            value={`${summary.avgAttendance}%`}
            icon={<TrendingUp className="w-4 h-4" />}
          />
          <SummaryTile label="Horas totais do período" value={`${summary.totalHours}h`} />
        </div>

        {/* Heatmap */}
        {isLoading ? (
          <div className="space-y-2" aria-busy="true">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        ) : isError ? (
          <p className="text-sm text-destructive">Erro ao carregar dados da equipe.</p>
        ) : (data?.rows.length ?? 0) === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center border border-dashed rounded-xl">
            <Users className="w-10 h-10 text-muted-foreground/30 mb-2" aria-hidden="true" />
            <p className="text-sm font-medium text-muted-foreground">
              Nenhum colaborador vinculado a você foi encontrado.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="min-w-full text-xs">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 bg-card text-left px-2 py-2 font-semibold text-muted-foreground">
                    Colaborador
                  </th>
                  {data!.days.map((d) => (
                    <th key={d} className="px-1 py-1 text-center font-medium text-muted-foreground">
                      <div className="text-overline uppercase">{weekday(d)}</div>
                      <div className="tabular-nums">{dayLabel(d).slice(0, 5)}</div>
                    </th>
                  ))}
                  <th className="px-2 py-2 text-right font-semibold text-muted-foreground">Total</th>
                </tr>
              </thead>
              <tbody>
                {data!.rows.map((r) => (
                  <tr key={r.userId} className="hover:bg-muted/30 transition-colors">
                    <td
                      className="sticky left-0 z-10 bg-card px-2 py-2 font-semibold text-foreground max-w-[220px] truncate"
                      title={`${r.name} · ${r.email}`}
                    >
                      {r.name}
                    </td>
                    {r.days.map((d) => (
                      <td key={d.date} className="px-0.5 py-0.5">
                        <div
                          className={cn(
                            "w-6 h-6 rounded-sm mx-auto border border-border/40",
                            cellColor(d.workedMin, targetMin),
                          )}
                          title={`${dayLabel(d.date)} — ${d.workedMin > 0 ? fmtHM(d.workedMin) : "sem marcação"}`}
                          aria-label={`${r.name} em ${dayLabel(d.date)}: ${d.workedMin > 0 ? fmtHM(d.workedMin) : "sem marcação"}`}
                        />
                      </td>
                    ))}
                    <td className="px-2 py-2 text-right tabular-nums font-bold">
                      {fmtHM(r.totalMin)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Legenda */}
            <div className="flex items-center gap-3 mt-4 text-xs text-muted-foreground">
              <span>Menos</span>
              <div className="flex items-center gap-1">
                {legendTargets.map((v) => (
                  <div
                    key={v}
                    className={cn("w-4 h-4 rounded-sm border border-border/40", cellColor(v, targetMin))}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <span>Mais</span>
              <span className="ml-auto">Meta diária: {fmtHM(targetMin)}</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function SummaryTile({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border bg-muted/20 px-4 py-3">
      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground font-semibold">
        {icon}
        {label}
      </div>
      <div className="text-2xl font-bold tabular-nums mt-1">{value}</div>
    </div>
  );
}
