import { useEffect, useMemo, useState } from "react";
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
  useEffect(() => {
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

        {!loading && !error && (
          <ValidationChecklist
            topRecipient={topRecipient}
            simulateMissingProfile={simulateMissingProfile}
            onToggleSimulate={() => setSimulateMissingProfile((v) => !v)}
            hasRealRecipient={!!realTopRecipient}
          />
        )}
      </CardContent>
    </Card>
  );
}

type CheckStatus = "ok" | "fail" | "na";
type CheckItem = { id: string; label: string; status: CheckStatus; detail: string };

function computeChecks(topRecipient: ReturnType<typeof useRateLimitHitsSummary>["topRecipient"]): CheckItem[] {
  if (!topRecipient) {
    return [
      { id: "recipient-id", label: "Recipient ID presente", status: "na", detail: "sem topRecipient" },
      { id: "profile-join", label: "Join com profiles encontrou registro", status: "na", detail: "sem topRecipient" },
      { id: "friendly-name", label: "Nome amigável disponível", status: "na", detail: "sem topRecipient" },
      { id: "uuid-fallback", label: "Fallback de UUID truncado em uso", status: "na", detail: "sem topRecipient" },
    ];
  }
  const hasId = !!topRecipient.recipient_id;
  const hasJoin = !!(topRecipient.recipient_name || topRecipient.recipient_email);
  const hasName = !!topRecipient.recipient_name;
  const fallbackActive = hasId && !topRecipient.recipient_name && !topRecipient.recipient_email;
  return [
    {
      id: "recipient-id",
      label: "Recipient ID presente",
      status: hasId ? "ok" : "fail",
      detail: hasId ? `${topRecipient.recipient_id!.slice(0, 8)}…` : "ausente",
    },
    {
      id: "profile-join",
      label: "Join com profiles encontrou registro",
      status: hasJoin ? "ok" : "fail",
      detail: hasJoin ? topRecipient.recipient_email ?? topRecipient.recipient_name ?? "—" : "sem registro em profiles",
    },
    {
      id: "friendly-name",
      label: "Nome amigável disponível",
      status: hasName ? "ok" : "fail",
      detail: hasName ? topRecipient.recipient_name! : "—",
    },
    {
      id: "uuid-fallback",
      label: "Fallback de UUID truncado em uso",
      status: fallbackActive ? "ok" : "na",
      detail: fallbackActive
        ? `${topRecipient.recipient_id!.slice(0, 8)}…`
        : "fallback não exercido",
    },
  ];
}

function StatusIcon({ status }: { status: CheckStatus }) {
  if (status === "ok") return <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />;
  if (status === "fail") return <XCircle className="h-4 w-4 text-destructive" aria-hidden="true" />;
  return <MinusCircle className="h-4 w-4 text-muted-foreground" aria-hidden="true" />;
}

function statusLabel(status: CheckStatus) {
  if (status === "ok") return "ok";
  if (status === "fail") return "falhou";
  return "não aplicável";
}

function ValidationChecklist({
  topRecipient,
  simulateMissingProfile,
  onToggleSimulate,
  hasRealRecipient,
}: {
  topRecipient: ReturnType<typeof useRateLimitHitsSummary>["topRecipient"];
  simulateMissingProfile: boolean;
  onToggleSimulate: () => void;
  hasRealRecipient: boolean;
}) {
  const checks = useMemo(() => computeChecks(topRecipient), [topRecipient]);
  const okCount = checks.filter((c) => c.status === "ok").length;

  return (
    <details className="mt-4 rounded-lg border border-border/60 bg-muted/20 px-3 py-2">
      <summary className="cursor-pointer text-sm font-medium text-muted-foreground select-none flex items-center justify-between gap-2">
        <span>Diagnóstico do join com profiles</span>
        <span className="text-xs font-mono">
          ({okCount}/{checks.length} ok){simulateMissingProfile ? " · simulação ativa" : ""}
        </span>
      </summary>
      <div className="mt-3 space-y-3">
        <ul role="list" className="space-y-1.5">
          {checks.map((c) => (
            <li
              key={c.id}
              className="flex items-start gap-2 text-sm"
              aria-label={`${c.label}: ${statusLabel(c.status)}. ${c.detail}`}
            >
              <span className="mt-0.5 shrink-0">
                <StatusIcon status={c.status} />
              </span>
              <span className="flex-1">
                <span className="text-foreground">{c.label}</span>
                <span className="text-muted-foreground"> — {c.detail}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="pt-1 border-t border-border/60 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            {simulateMissingProfile
              ? "Mostrando o top destinatário sem nome/email para validar o fallback."
              : "Force o cenário em que o perfil não existe para validar o fallback de UUID."}
          </span>
          <Button
            variant={simulateMissingProfile ? "default" : "outline"}
            size="sm"
            onClick={onToggleSimulate}
            disabled={!hasRealRecipient}
            aria-pressed={simulateMissingProfile}
          >
            <FlaskConical className="h-3.5 w-3.5 mr-1.5" />
            {simulateMissingProfile ? "Restaurar perfil real" : "Simular perfil inexistente"}
          </Button>
        </div>
      </div>
    </details>
  );
}
