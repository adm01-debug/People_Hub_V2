import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DAILY_GOAL_HOURS, GOAL_TOLERANCE_HOURS, type ChartDatum } from "@/lib/ponto/history";

interface Props {
  data: ChartDatum[];
}

export function PontoHistoryChart({ data }: Props) {
  return (
    <div className="rounded-xl border bg-card p-3" aria-label="Gráfico de horas trabalhadas por dia">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Horas por dia
        </span>
        <span className="text-overline text-muted-foreground tabular-nums">{data.length} dias</span>
      </div>
      <div className="h-32 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              interval="preserveStartEnd"
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              axisLine={false}
              tickLine={false}
              width={28}
            />
            <Tooltip
              cursor={{ fill: "hsl(var(--muted) / 0.4)" }}
              contentStyle={{
                background: "hsl(var(--popover))",
                border: "1px solid hsl(var(--border))",
                borderRadius: 8,
                fontSize: 12,
              }}
              formatter={(v: number) => {
                const delta = v - DAILY_GOAL_HOURS;
                const sign = delta >= 0 ? "+" : "";
                const label =
                  Math.abs(delta) <= GOAL_TOLERANCE_HOURS
                    ? "na meta"
                    : delta > 0
                      ? "acima da meta"
                      : "abaixo da meta";
                return [`${v.toFixed(2)}h (${sign}${delta.toFixed(2)}h · ${label})`, "Horas"];
              }}
              labelFormatter={(l) => `Dia ${l}`}
            />
            <ReferenceLine
              y={DAILY_GOAL_HOURS}
              stroke="hsl(var(--muted-foreground))"
              strokeDasharray="3 3"
              strokeOpacity={0.6}
              label={{
                value: `Meta ${DAILY_GOAL_HOURS}h`,
                position: "insideTopRight",
                fill: "hsl(var(--muted-foreground))",
                fontSize: 10,
              }}
            />
            <Bar dataKey="hours" radius={[4, 4, 0, 0]}>
              {data.map((d) => {
                const delta = d.hours - DAILY_GOAL_HOURS;
                const color =
                  d.hours === 0
                    ? "hsl(var(--muted))"
                    : Math.abs(delta) <= GOAL_TOLERANCE_HOURS
                      ? "hsl(var(--primary))"
                      : delta > 0
                        ? "hsl(142 71% 45%)"
                        : "hsl(var(--destructive))";
                return <Cell key={d.dateKey} fill={color} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
