import { useMemo, useState } from "react";
import { Sparkles, Trophy, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import {
  useDefaultPeriod,
  useGenerateInsight,
  useInsightsRefreshToken,
  useLatestStoredByScope,
  useLeadershipScores,
  type InsightPeriod,
  type LeadershipScoreRow,
} from "@/hooks/useEngagementInsights";

const PERIOD_OPTIONS = [
  { value: "30", label: "Últimos 30 dias" },
  { value: "90", label: "Últimos 90 dias" },
  { value: "180", label: "Últimos 180 dias" },
];

function formatScore(value: number | null): string {
  if (value === null) return "—";
  return value.toFixed(1);
}

export function LeadershipScoreTab() {
  const [days, setDays] = useState("90");
  const period = useMemo<InsightPeriod>(() => useDefaultPeriod(Number(days)), [days]);
  useInsightsRefreshToken();

  const { data: rows, isLoading, error } = useLeadershipScores(period);
  const stored = useLatestStoredByScope("leadership_score");
  const { generate, loading: generating, error: generateError, result, reset } = useGenerateInsight();

  const ordered = useMemo(
    () =>
      [...(rows ?? [])].sort((a, b) => (b.scoreLideranca ?? -1) - (a.scoreLideranca ?? -1)),
    [rows],
  );

  const readingsByManager = useMemo(() => {
    const map = new Map<string, { reading: string; nextStep: string }>();
    for (const item of result?.payload.managers ?? []) {
      map.set(item.manager_name, { reading: item.reading, nextStep: item.next_step });
    }
    return map;
  }, [result]);

  async function handleGenerate() {
    reset();
    const outcome = await generate("leadership_score", period);
    if (outcome) toast.success("Leitura de liderança gerada.");
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-muted-foreground" aria-hidden />
            Score de liderança
          </CardTitle>
          <CardDescription>
            Clima do time, 1:1s realizados e feedbacks enviados. O score é calculado no banco; a IA apenas interpreta e
            sugere o próximo passo.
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
            {generating ? "Gerando..." : "Gerar leitura"}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">
            Não foi possível carregar os scores ({error instanceof Error ? error.message : "erro desconhecido"}).
          </p>
        ) : ordered.length === 0 ? (
          <EmptyState
            icon={Users}
            illustration="users"
            title="Nenhuma liderança com dados no período"
            description="O score aparece quando o gestor tiver liderados com clima respondido ou 1:1s registrados."
          />
        ) : (
          <ul className="space-y-3">
            {ordered.map((row: LeadershipScoreRow) => {
              const reading = readingsByManager.get(row.managerName);
              const saved = stored.byManager.get(row.managerId);
              return (
                <li key={row.managerId} className="rounded-lg border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-medium">{row.managerName}</div>
                      <div className="text-xs text-muted-foreground">
                        {row.department ?? "Sem departamento"} · {row.liderados} liderados
                      </div>
                    </div>
                    <span className="text-sm font-semibold tabular-nums">{formatScore(row.scoreLideranca)}</span>
                  </div>
                  <Progress className="mt-2" value={Math.min(Math.max(row.scoreLideranca ?? 0, 0), 100)} />
                  <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground sm:grid-cols-3">
                    <div>
                      <dt className="inline">Clima médio: </dt>
                      <dd className="inline font-medium text-foreground">{formatScore(row.mediaClima)}</dd>
                    </div>
                    <div>
                      <dt className="inline">1:1s realizados: </dt>
                      <dd className="inline font-medium text-foreground">{row.oneOnOnesRealizados}</dd>
                    </div>
                    <div>
                      <dt className="inline">Feedbacks enviados: </dt>
                      <dd className="inline font-medium text-foreground">{row.feedbacksEnviados}</dd>
                    </div>
                  </dl>
                  {reading ? (
                    <div className="mt-2 rounded-md bg-muted/50 p-2 text-sm">
                      <p>{reading.reading}</p>
                      <p className="mt-1 text-muted-foreground">Próximo passo: {reading.nextStep}</p>
                    </div>
                  ) : saved ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Última leitura salva em {new Date(saved.created_at).toLocaleDateString("pt-BR")}.
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
        {result?.payload.nota === "sem_amostra" ? (
          <p className="text-sm text-muted-foreground">Nenhuma liderança com dados no período — nada foi enviado à IA.</p>
        ) : null}
        {generateError ? <p className="text-sm text-destructive">{generateError}</p> : null}
      </CardContent>
    </Card>
  );
}