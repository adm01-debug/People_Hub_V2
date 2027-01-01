import { useMemo, useState } from "react";
import { AlertTriangle, RefreshCw, Sparkles } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import {
  INSIGHT_MIN_N,
  riskLevelLabel,
  riskLevelOrder,
  useDefaultPeriod,
  useEngagementRisk,
  useGenerateInsight,
  useInsightsRefreshToken,
  useLatestStoredByScope,
  type EngagementRiskRow,
  type RiskLevel,
} from "@/hooks/useEngagementInsights";

const PERIOD_OPTIONS = [
  { value: "30", label: "Últimos 30 dias" },
  { value: "90", label: "Últimos 90 dias" },
  { value: "180", label: "Últimos 180 dias" },
  { value: "365", label: "Últimos 12 meses" },
];

/** Critico e alto pedem acao imediata -> mesma cor de alerta. */
function riskBadge(level: RiskLevel) {
  if (level === "critico" || level === "alto") return "destructive" as const;
  if (level === "medio") return "secondary" as const;
  return "outline" as const;
}

function formatScore(value: number | null): string {
  if (value === null) return "—";
  return value.toFixed(1);
}

export function EngagementRiskTab() {
  const [days, setDays] = useState("180");
  const period = useDefaultPeriod(Number(days));
  useInsightsRefreshToken();

  const { data: rows, isLoading, error } = useEngagementRisk(period);
  const stored = useLatestStoredByScope("risk_alert");
  const { generate, loading: generating, error: generateError, result, reset } = useGenerateInsight();

  const ordered = useMemo(
    () =>
      [...(rows ?? [])].sort(
        (a, b) => riskLevelOrder(a.risco) - riskLevelOrder(b.risco) || a.departmentName.localeCompare(b.departmentName),
      ),
    [rows],
  );

  const alertsByTeam = useMemo(() => {
    const map = new Map<string, { explanation: string; suggestedAction: string }>();
    for (const alert of result?.payload.alerts ?? []) {
      map.set(alert.department_name, { explanation: alert.explanation, suggestedAction: alert.suggested_action });
    }
    return map;
  }, [result]);

  async function handleGenerate() {
    reset();
    const outcome = await generate("risk_alert", period);
    if (outcome) toast.success("Análise de risco gerada.");
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-muted-foreground" aria-hidden />
            Risco de engajamento
          </CardTitle>
          <CardDescription>
            Score determinístico por time com 4 sinais: eNPS (clima), queda do eNPS entre as pesquisas do período,
            dias de ausência sem férias e falta de 1:1 recente. Desligamentos não entram no cálculo. A IA só explica
            e prioriza — os números nunca são inventados. Times com menos de {INSIGHT_MIN_N} respondentes ficam ocultos.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <NativeSelect
            aria-label="Período analisado"
            value={days}
            options={PERIOD_OPTIONS}
            onValueChange={setDays}
            triggerClassName="w-[180px]"
          />
          <Button size="sm" onClick={handleGenerate} disabled={generating || ordered.length === 0}>
            <Sparkles className="mr-1 h-4 w-4" aria-hidden />
            {generating ? "Gerando..." : "Gerar análise"}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">
            Não foi possível carregar os scores ({error instanceof Error ? error.message : "erro desconhecido"}).
          </p>
        ) : ordered.length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            illustration="chart"
            title="Nenhum time com amostra suficiente"
            description="Os scores aparecem quando um time tiver respondentes de clima no período escolhido."
          />
        ) : (
          <ul className="space-y-3">
            {ordered.map((row: EngagementRiskRow) => {
              const alert = alertsByTeam.get(row.departmentName);
              const saved = stored.byDepartment.get(row.departmentId);
              return (
                <li key={row.departmentId} className="rounded-lg border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-medium">{row.departmentName}</div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">{row.respondentes} respondentes</span>
                      <Badge variant={riskBadge(row.risco)}>{riskLevelLabel(row.risco)}</Badge>
                      <span className="text-sm font-semibold tabular-nums">{formatScore(row.scoreRisco)}</span>
                    </div>
                  </div>
                  <Progress className="mt-2" value={Math.min(Math.max(row.scoreRisco ?? 0, 0), 100)} />
                  <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground sm:grid-cols-4">
                    <div>
                      <dt className="inline">eNPS atual: </dt>
                      <dd className="inline font-medium text-foreground">{row.enpsAtual ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="inline">Variação: </dt>
                      <dd className="inline font-medium text-foreground">
                        {row.deltaEnps === null ? "—" : `${row.deltaEnps > 0 ? "+" : ""}${row.deltaEnps}`}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline">Dias de ausência: </dt>
                      <dd className="inline font-medium text-foreground">{row.diasAusencia.toFixed(1)}</dd>
                    </div>
                    <div>
                      <dt className="inline">1:1s: </dt>
                      <dd className="inline font-medium text-foreground">{row.oneOnOnes}</dd>
                    </div>
                  </dl>
                  {alert ? (
                    <div className="mt-2 rounded-md bg-muted/50 p-2 text-sm">
                      <p>{alert.explanation}</p>
                      <p className="mt-1 text-muted-foreground">Ação sugerida: {alert.suggestedAction}</p>
                    </div>
                  ) : saved ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Última análise salva em {new Date(saved.created_at).toLocaleDateString("pt-BR")}.
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
        {result?.payload.nota === "sem_amostra" ? (
          <p className="text-sm text-muted-foreground">
            Nenhum time atingiu o mínimo de {INSIGHT_MIN_N} respondentes no período — nada foi enviado à IA.
          </p>
        ) : null}
        {generateError ? (
          <p className="flex items-center gap-1 text-sm text-destructive">
            <RefreshCw className="h-3 w-3" aria-hidden />
            {generateError}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}