import { useMemo, useState } from "react";
import { CalendarRange, Lightbulb, Sparkles, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { INSIGHT_MIN_N, useDefaultPeriod, useGenerateInsight, toIsoDate } from "@/hooks/useEngagementInsights";

const PERIOD_OPTIONS = [
  { value: "30", label: "últimos 30 dias" },
  { value: "60", label: "últimos 60 dias" },
  { value: "90", label: "últimos 90 dias" },
];

function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  if (!year || !month || !day) return iso;
  return `${day}/${month}/${year}`;
}

export interface MonthlySummaryCardProps {
  /** Filtro de periodo no proprio cartao. Desligado quando a pagina ja escolhe o periodo. */
  showPeriodSelect?: boolean;
  className?: string;
}

/**
 * Cartao "Resumo do mês": liga no clique o modo `monthly_summary` da edge
 * `engagement-insights`. Os numeros vem das RPCs (k-anonimato); a IA so redige.
 * Sem persistencia e sem agendamento (D23): nada roda sozinho nem grava em `ai_insights`.
 */
export function MonthlySummaryCard({ showPeriodSelect = true, className }: MonthlySummaryCardProps) {
  const [days, setDays] = useState("30");
  const last30 = useDefaultPeriod(Number(days));
  const monthWindow = useMemo(() => {
    const end = new Date();
    const start = new Date(end.getFullYear(), end.getMonth(), 1);
    return { start: toIsoDate(start), end: toIsoDate(end) };
  }, []);
  const period = showPeriodSelect ? last30 : monthWindow;

  const { generate, loading: generating, error: generateError, result, reset } = useGenerateInsight();

  const sortedRecommendations = useMemo(
    () => [...(result?.payload.recommendations ?? [])].sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0)),
    [result],
  );

  async function handleGenerate() {
    reset();
    const outcome = await generate("monthly_summary", period);
    if (outcome && outcome.payload.nota !== "sem_amostra") toast.success("Resumo do mês gerado.");
  }

  return (
    <Card className={className}>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-muted-foreground" aria-hidden />
            Resumo do mês
          </CardTitle>
          <CardDescription>
            Leitura em linguagem natural do clima por time e das prioridades de ação. O texto só sai quando você pede e usa
            apenas as métricas já calculadas no banco. Times com menos de {INSIGHT_MIN_N} respondentes ficam ocultos.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {showPeriodSelect ? (
            <NativeSelect
              aria-label="Período analisado"
              value={days}
              options={PERIOD_OPTIONS}
              onValueChange={setDays}
              triggerClassName="w-[170px]"
            />
          ) : null}
          <Button size="sm" onClick={handleGenerate} disabled={generating}>
            <Sparkles className="mr-1 h-4 w-4" aria-hidden />
            {generating ? "Gerando..." : "Gerar resumo"}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <CalendarRange className="h-3.5 w-3.5" aria-hidden />
          Período enviado: {formatDate(period.start)} a {formatDate(period.end)}
        </p>

        {generating ? (
          <div className="space-y-2">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : null}

        {!generating && generateError ? (
          <p role="alert" className="text-sm text-destructive">
            {generateError}
          </p>
        ) : null}

        {!generating && !generateError && result && result.payload.nota === "sem_amostra" ? (
          <EmptyState
            icon={Users}
            illustration="chart"
            title="Amostra insuficiente no período"
            description={`Nenhum time atingiu o mínimo de ${INSIGHT_MIN_N} respondentes em ${formatDate(period.start)} a ${formatDate(
              period.end,
            )} — nada foi enviado à IA.`}
          />
        ) : null}

        {!generating && !generateError && result && result.payload.nota !== "sem_amostra" ? (
          <div className="space-y-4">
            {result.payload.headline ? (
              <p className="text-base font-medium leading-snug">{result.payload.headline}</p>
            ) : null}

            {result.payload.teams && result.payload.teams.length > 0 ? (
              <ul className="space-y-2">
                {result.payload.teams.map((team) => (
                  <li key={team.department_name} className="rounded-lg border p-3">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <Users className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                      {team.department_name}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{team.diagnosis}</p>
                  </li>
                ))}
              </ul>
            ) : null}

            {sortedRecommendations.length > 0 ? (
              <div>
                <p className="flex items-center gap-2 text-sm font-medium">
                  <Lightbulb className="h-4 w-4 text-muted-foreground" aria-hidden />
                  Recomendações priorizadas
                </p>
                <ol className="mt-2 space-y-2">
                  {sortedRecommendations.map((item, index) => (
                    <li key={`${item.priority}-${index}`} className="rounded-lg bg-muted/50 p-3 text-sm">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">Prioridade {item.priority}</Badge>
                        <span className="font-medium">{item.action}</span>
                      </div>
                      <p className="mt-1 text-muted-foreground">{item.rationale}</p>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}

            <p className="text-xs text-muted-foreground">
              Texto gerado por IA a partir das métricas do período{result.model ? ` (modelo ${result.model})` : ""}.
            </p>
          </div>
        ) : null}

        {!generating && !generateError && !result ? (
          <p className="text-sm text-muted-foreground">
            Nenhum resumo gerado ainda. Clique em &quot;Gerar resumo&quot; para ver a leitura do
            período.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
