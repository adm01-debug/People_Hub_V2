import { useMemo, useState } from "react";
import { Activity, RefreshCw, Repeat } from "lucide-react";
import { formatLocalDateBR } from "@/lib/dates";
import { NativeSelect } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { PulseTrendChart } from "@/components/charts/PulseTrendChart";
import { usePulseTrend } from "@/hooks/usePulseTrend";
import { useEngagementTaxonomy } from "@/hooks/useEngagement";
import type { Survey } from "@/hooks/useClimate";

interface Props {
  surveys: Survey[];
  loading?: boolean;
  onGenerateNext?: (surveyId: string) => Promise<string | null | void>;
}

const RECURRENCE_LABEL: Record<string, string> = {
  weekly: "Semanal",
  biweekly: "Quinzenal",
  monthly: "Mensal",
  none: "Sem recorrência",
};

/** Agrupa as ocorrências por série (raiz = parent_survey_id ?? id). */
function buildSeries(pulses: Survey[]) {
  const map = new Map<string, Survey[]>();
  pulses.forEach((s) => {
    const root = s.parent_survey_id ?? s.id;
    const list = map.get(root) ?? [];
    list.push(s);
    map.set(root, list);
  });
  return [...map.entries()]
    .map(([root, occurrences]) => ({
      root,
      name: occurrences[0]?.name?.replace(/\s*[–-]\s*rodada\s*\d+.*$/i, "") ?? "Pulso",
      occurrences: [...occurrences].sort((a, b) => a.occurrence_number - b.occurrence_number),
    }))
    .sort((a, b) => b.occurrences.length - a.occurrences.length || a.name.localeCompare(b.name, "pt-BR"));
}

export function PulseSurveysTab({ surveys, loading = false, onGenerateNext }: Props) {
  const pulses = useMemo(
    () => surveys.filter((s) => s.survey_kind === "pulse"),
    [surveys],
  );
  const series = useMemo(() => buildSeries(pulses), [pulses]);
  const [selectedRoot, setSelectedRoot] = useState<string>("");
  const [selectedFactor, setSelectedFactor] = useState<string>("");
  const [generating, setGenerating] = useState(false);
  const { factors } = useEngagementTaxonomy();
  const { points, hasData, loading: trendLoading, error } = usePulseTrend(
    12,
    selectedFactor || null,
  );

  const activeRoot = selectedRoot || series[0]?.root || "";
  const active = series.find((s) => s.root === activeRoot);
  const latest = active?.occurrences[active.occurrences.length - 1];

  const chartData = useMemo(
    () =>
      points
        .filter((p) => p.seriesRoot === activeRoot)
        .map((p) => ({
          label: `#${p.occurrenceNumber}`,
          score: p.suppressed ? null : p.score,
        })),
    [points, activeRoot],
  );

  const handleGenerate = async () => {
    if (!latest || !onGenerateNext) return;
    setGenerating(true);
    try {
      await onGenerateNext(latest.id);
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="space-y-3 pt-6">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>
    );
  }

  if (series.length === 0) {
    return (
      <EmptyState
        icon={Activity}
        title="Nenhuma pesquisa de pulso ainda"
        description="Crie uma pesquisa do tipo Pulso para acompanhar a evolução contínua do engajamento em rodadas curtas."
      />
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" aria-hidden="true" />
              Evolução da série de pulso
            </CardTitle>
            <CardDescription>
              Média normalizada (1–5) por rodada. Valores ocultos quando a rodada tem menos de 3
              respostas (k-anonimato).
            </CardDescription>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-64">
            <NativeSelect
              aria-label="Selecionar série de pulso"
              value={activeRoot}
              onValueChange={setSelectedRoot}
              options={series.map((s) => ({
                value: s.root,
                label: `${s.name} (${s.occurrences.length} rodada${s.occurrences.length > 1 ? "s" : ""})`,
              }))}
            />
            {factors.length > 0 && (
              <NativeSelect
                aria-label="Selecionar fator"
                value={selectedFactor}
                onValueChange={setSelectedFactor}
                options={[
                  { value: "", label: "Média geral" },
                  ...factors.map((f) => ({ value: f.id, label: f.name })),
                ]}
              />
            )}
          </div>
        </CardHeader>
        <CardContent>
          {trendLoading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : error ? (
            <p className="text-sm text-muted-foreground">
              Não foi possível carregar a tendência dos pulsos: {error}
            </p>
          ) : (
            <PulseTrendChart data={chartData} />
          )}
        </CardContent>
      </Card>

      {active && (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <CardTitle className="text-base">Rodadas desta série</CardTitle>
              <CardDescription>
                {latest?.auto_recur ? (
                  <span className="inline-flex items-center gap-1">
                    <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                    Gerada automaticamente ·{" "}
                    {RECURRENCE_LABEL[latest.recurrence] ?? latest.recurrence}
                  </span>
                ) : (
                  "Geração manual"
                )}
              </CardDescription>
            </div>
            {onGenerateNext && latest && (
              <Button onClick={handleGenerate} disabled={generating} className="gap-2">
                <RefreshCw
                  className={`h-4 w-4 ${generating ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                Gerar próxima rodada
              </Button>
            )}
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="pb-2 pr-3 font-medium">Rodada</th>
                  <th className="pb-2 pr-3 font-medium">Período</th>
                  <th className="pb-2 pr-3 font-medium">Amostra</th>
                  <th className="pb-2 pr-3 font-medium">Respostas</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {active.occurrences.map((s) => {
                  const point = points.find((p) => p.surveyId === s.id);
                  return (
                    <tr key={s.id} className="border-b last:border-0">
                      <td className="py-2 pr-3 font-medium">#{s.occurrence_number}</td>
                      <td className="py-2 pr-3 text-muted-foreground">
                        {formatLocalDateBR(s.start_date)} – {formatLocalDateBR(s.end_date)}
                      </td>
                      <td className="py-2 pr-3 text-muted-foreground">{s.sample_percent}%</td>
                      <td className="py-2 pr-3 text-muted-foreground">
                        {point?.respondents ?? s.respondent_count ?? 0}
                      </td>
                      <td className="py-2">
                        <Badge variant={s.status === "active" ? "default" : "secondary"}>
                          {s.status === "active"
                            ? "Em andamento"
                            : s.status === "draft"
                              ? "Rascunho"
                              : "Encerrada"}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!hasData && chartData.length > 0 && (
              <p className="mt-3 text-xs text-muted-foreground">
                Ainda sem respostas suficientes para exibir a média desta série.
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
