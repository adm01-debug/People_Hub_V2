import { fmtDuration, type DateWindow, type PreviousTotals, type Totals } from "@/lib/ponto/history";

/**
 * Delta badge — compara valor atual vs período anterior de mesmo tamanho.
 * `invert=true` para métricas em que "menos é melhor" (fora da sede, pendentes).
 */
function DeltaBadge({
  curr,
  prev,
  formatDiff,
  invert = false,
}: {
  curr: number;
  prev: number | undefined;
  formatDiff: (diff: number) => string;
  invert?: boolean;
}) {
  if (prev === undefined) return null;
  const diff = curr - prev;
  if (diff === 0 && prev === 0) {
    return <div className="mt-0.5 text-overline text-muted-foreground">vs anterior: —</div>;
  }
  const pct = prev === 0 ? null : Math.round((diff / prev) * 100);
  const goodDirection = invert ? diff < 0 : diff > 0;
  const badDirection = invert ? diff > 0 : diff < 0;
  const color =
    diff === 0
      ? "text-muted-foreground"
      : goodDirection
        ? "text-green-600 dark:text-green-400"
        : badDirection
          ? "text-destructive"
          : "text-muted-foreground";
  const arrow = diff === 0 ? "→" : diff > 0 ? "▲" : "▼";
  const pctLabel = pct === null ? "novo" : `${Math.abs(pct)}%`;
  return (
    <div
      className={`mt-0.5 text-overline tabular-nums ${color}`}
      title={`Período anterior: ${formatDiff(prev)}`}
    >
      {arrow} {formatDiff(diff)} ({pctLabel})
    </div>
  );
}

interface Props {
  totals: Totals;
  previousTotals: PreviousTotals | null;
  dateWindow: DateWindow | null;
}

export function PontoHistoryTotals({ totals, previousTotals, dateWindow }: Props) {
  return (
    <div
      className="grid grid-cols-2 md:grid-cols-5 gap-2"
      role="group"
      aria-label={
        previousTotals
          ? `Totais do período filtrado, com comparação aos ${dateWindow?.days ?? 0} dias anteriores`
          : "Totais do período filtrado"
      }
    >
      <div className="rounded-lg border bg-card px-3 py-2">
        <div className="text-overline uppercase tracking-wider text-muted-foreground">Horas totais</div>
        <div className="text-sm font-semibold tabular-nums">{fmtDuration(totals.totalMinutes)}</div>
        <DeltaBadge
          curr={totals.totalMinutes}
          prev={previousTotals?.totalMinutes}
          formatDiff={(d) => fmtDuration(Math.abs(d))}
        />
      </div>
      <div className="rounded-lg border bg-card px-3 py-2">
        <div className="text-overline uppercase tracking-wider text-muted-foreground">Média/dia</div>
        <div className="text-sm font-semibold tabular-nums">{fmtDuration(totals.avgMinutes)}</div>
        <DeltaBadge
          curr={totals.avgMinutes}
          prev={previousTotals?.avgMinutes}
          formatDiff={(d) => fmtDuration(Math.abs(d))}
        />
      </div>
      <div className="rounded-lg border bg-card px-3 py-2">
        <div className="text-overline uppercase tracking-wider text-muted-foreground">Dias trabalhados</div>
        <div className="text-sm font-semibold tabular-nums">{totals.daysWithWork}</div>
        <DeltaBadge
          curr={totals.daysWithWork}
          prev={previousTotals?.daysWithWork}
          formatDiff={(d) => `${Math.abs(d)}d`}
        />
      </div>
      <div className="rounded-lg border bg-card px-3 py-2">
        <div className="text-overline uppercase tracking-wider text-muted-foreground">Dias fora da sede</div>
        <div
          className={`text-sm font-semibold tabular-nums ${totals.daysOutside > 0 ? "text-destructive" : ""}`}
        >
          {totals.daysOutside}
        </div>
        <DeltaBadge
          curr={totals.daysOutside}
          prev={previousTotals?.daysOutside}
          formatDiff={(d) => `${Math.abs(d)}d`}
          invert
        />
      </div>
      <div className="rounded-lg border bg-card px-3 py-2">
        <div className="text-overline uppercase tracking-wider text-muted-foreground">Ajustes pendentes</div>
        <div
          className={`text-sm font-semibold tabular-nums ${totals.pendingAdjustments > 0 ? "text-amber-600 dark:text-amber-400" : ""}`}
        >
          {totals.pendingAdjustments}
        </div>
        <DeltaBadge
          curr={totals.pendingAdjustments}
          prev={previousTotals?.pendingAdjustments}
          formatDiff={(d) => `${Math.abs(d)}`}
          invert
        />
      </div>
    </div>
  );
}
