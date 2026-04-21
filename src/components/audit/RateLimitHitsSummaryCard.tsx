import { useMemo, useState } from "react";
import { Crown, Filter, BarChart3, CheckCircle2, XCircle, MinusCircle, FlaskConical } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useRateLimitHitsSummary } from "@/hooks/useRateLimitHitsSummary";

interface RateLimitHitsSummaryCardProps {
  onFilterRecipient: (term: string) => void;
  /** Bumping this value forces the summary to reload (used by the parent's "Atualizar" button). */
  reloadKey?: number;
}

export function RateLimitHitsSummaryCard({ onFilterRecipient, reloadKey }: RateLimitHitsSummaryCardProps) {
  const { topRecipient: realTopRecipient, hourlyBuckets, loading, error, isAdmin, reload } = useRateLimitHitsSummary();
  const [simulateMissingProfile, setSimulateMissingProfile] = useState(false);

  const topRecipient = useMemo(() => {
    if (!simulateMissingProfile || !realTopRecipient) return realTopRecipient;
    return { ...realTopRecipient, recipient_name: null, recipient_email: null };
  }, [simulateMissingProfile, realTopRecipient]);

  // Reload when parent signals (e.g. user clicked "Atualizar")
  useMemo(() => {
    if (reloadKey === undefined) return;
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  const chartData = useMemo(
    () =>
      hourlyBuckets.map((b) => ({
        hour: b.hour,
        hourLabel: format(new Date(b.hour), "HH'h'", { locale: ptBR }),
        count: Number(b.count) || 0,
      })),
    [hourlyBuckets],
  );

  const totalHitsWindow = useMemo(
    () => chartData.reduce((sum, d) => sum + d.count, 0),
    [chartData],
  );

  if (!isAdmin) return null;

  const recipientLabel = topRecipient?.recipient_name ?? topRecipient?.recipient_email ?? null;
  const filterTerm = topRecipient?.recipient_email ?? topRecipient?.recipient_name ?? topRecipient?.recipient_id ?? "";

  return (
    <Card className="shadow-card" aria-label="Resumo de hits das últimas 24 horas">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <BarChart3 className="h-4 w-4" />
          Resumo (últimas 24h)
        </CardTitle>
        <CardDescription>Visão rápida do destinatário mais impactado e do volume horário.</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">Erro ao carregar resumo: {error}</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Top recipient */}
            <div className="rounded-lg border border-border/60 bg-muted/30 p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Crown className="h-4 w-4 text-primary" />
                Top destinatário (24h)
              </div>
              {topRecipient ? (
                <>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-base font-semibold leading-tight">
                      {recipientLabel ?? (
                        <span className="font-mono text-sm text-muted-foreground">
                          {topRecipient.recipient_id?.slice(0, 8) ?? "—"}…
                        </span>
                      )}
                    </span>
                    {topRecipient.recipient_email && recipientLabel !== topRecipient.recipient_email && (
                      <span className="text-xs text-muted-foreground">{topRecipient.recipient_email}</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="font-mono">
                      {topRecipient.total_hits} hit{topRecipient.total_hits === 1 ? "" : "s"}
                    </Badge>
                    <Badge variant="outline">
                      {topRecipient.distinct_types} tipo{topRecipient.distinct_types === 1 ? "" : "s"}
                    </Badge>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="self-start mt-1"
                    onClick={() => onFilterRecipient(filterTerm)}
                    disabled={!filterTerm}
                  >
                    <Filter className="h-3.5 w-3.5 mr-1.5" />
                    Filtrar por este destinatário
                  </Button>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Sem hits nas últimas 24 horas.</p>
              )}
            </div>

            {/* Hourly chart */}
            <div className="rounded-lg border border-border/60 bg-muted/30 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-muted-foreground">Hits por hora</span>
                <span className="text-xs text-muted-foreground font-mono">
                  Total: {totalHitsWindow}
                </span>
              </div>
              <div
                className="h-[160px] w-full"
                role="img"
                aria-label={`Gráfico de hits por hora nas últimas 24 horas. Total de ${totalHitsWindow} hits.`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
                    <XAxis
                      dataKey="hourLabel"
                      tick={{ fontSize: 10 }}
                      interval="preserveStartEnd"
                      stroke="hsl(var(--muted-foreground))"
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 10 }}
                      stroke="hsl(var(--muted-foreground))"
                      width={32}
                    />
                    <Tooltip
                      cursor={{ fill: "hsl(var(--muted))" }}
                      contentStyle={{
                        background: "hsl(var(--popover))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                      labelFormatter={(_, payload) => {
                        const raw = payload?.[0]?.payload?.hour as string | undefined;
                        if (!raw) return "";
                        return format(new Date(raw), "dd/MM HH:00", { locale: ptBR });
                      }}
                      formatter={(value: number) => [`${value} hit${value === 1 ? "" : "s"}`, "Volume"]}
                    />
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
