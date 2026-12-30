import { useMemo, useState } from "react";
import { Download, ShieldCheck, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { buildCsv, downloadCsv } from "@/lib/csv";
import {
  GROUP_DIMENSION_LABELS,
  GROUP_DIMENSIONS,
  useSurveyGroupComparison,
  type GroupDimension,
  type Survey,
} from "@/hooks/useClimate";

interface Props {
  surveys: Survey[];
}

/** Desvio da media do grupo em relacao a media da empresa -> token semantico. */
function deviationClass(deviation: number | null): string {
  if (deviation === null) return "text-muted-foreground";
  if (deviation > 0.25) return "text-success";
  if (deviation < -0.25) return "text-destructive";
  return "text-warning";
}

function formatDeviation(deviation: number | null): string {
  if (deviation === null) return "—";
  const sign = deviation > 0 ? "+" : "";
  return `${sign}${deviation.toFixed(2)}`;
}

export function GroupComparisonTab({ surveys }: Props) {
  const eligible = useMemo(() => surveys.filter((s) => s.status !== "draft"), [surveys]);
  const [surveyId, setSurveyId] = useState<string>(() => eligible[0]?.id ?? "");
  const [dimension, setDimension] = useState<GroupDimension>("department");

  const selected = eligible.find((s) => s.id === surveyId) ?? null;
  const { rows, loading, error } = useSurveyGroupComparison(surveyId || null, dimension);

  const companyAvg = useMemo(() => {
    const withCompany = rows.find((r) => r.company_avg !== null);
    return withCompany ? withCompany.company_avg : null;
  }, [rows]);

  const handleExport = () => {
    if (!selected || rows.length === 0) return;
    const csv = buildCsv(rows, [
      { header: GROUP_DIMENSION_LABELS[dimension], value: (r) => r.group },
      { header: "Media do grupo", value: (r) => (r.avg_score === null ? "" : r.avg_score.toFixed(2)) },
      { header: "Media da empresa", value: (r) => (r.company_avg === null ? "" : r.company_avg.toFixed(2)) },
      { header: "Respondentes", value: (r) => r.respondents },
      { header: "Respostas", value: (r) => r.responses },
      { header: "Suprimido", value: (r) => (r.suppressed ? "sim" : "nao") },
    ]);
    downloadCsv(`clima-${selected.name}-${dimension}`, csv);
  };

  if (eligible.length === 0) {
    return (
      <Card className="shadow-card">
        <CardContent className="py-12 text-center text-muted-foreground">
          Nenhuma pesquisa ativa ou encerrada para comparar grupos.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" aria-hidden="true" />
            Comparacao de grupos
          </CardTitle>
          <CardDescription>
            Media (escala 1–5) de cada grupo contra a media da empresa.
          </CardDescription>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <NativeSelect
            aria-label="Selecionar pesquisa"
            className="sm:w-56"
            value={surveyId}
            onValueChange={setSurveyId}
            options={eligible.map((s) => ({ value: s.id, label: s.name }))}
          />
          <NativeSelect
            aria-label="Selecionar dimensao"
            className="sm:w-48"
            value={dimension}
            onValueChange={(v) => setDimension(v as GroupDimension)}
            options={GROUP_DIMENSIONS.map((d) => ({ value: d, label: GROUP_DIMENSION_LABELS[d] }))}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExport}
            disabled={loading || rows.length === 0}
          >
            <Download className="mr-2 h-4 w-4" aria-hidden="true" />
            Exportar CSV
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
          Grupos com menos de 3 respondentes sao suprimidos para preservar o anonimato.
          {companyAvg !== null && (
            <Badge variant="outline">Media da empresa: {companyAvg.toFixed(2)}</Badge>
          )}
          {selected?.is_anonymous && (
            <Badge variant="outline">Pesquisa anonima — apenas consolidado geral</Badge>
          )}
        </div>

        {loading && (
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        )}

        {!loading && error && (
          <p role="alert" className="text-sm text-destructive">
            Nao foi possivel carregar a comparacao: {error}
          </p>
        )}

        {!loading && !error && rows.length === 0 && (
          <EmptyState
            icon={Users}
            illustration="chart"
            title="Sem respostas para comparar"
            description="Ainda nao ha respostas em perguntas de escala nesta pesquisa."
          />
        )}

        {!loading && !error && rows.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <caption className="sr-only">
                Comparacao da media de cada grupo com a media da empresa
              </caption>
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="px-2 py-2 font-medium">
                    {GROUP_DIMENSION_LABELS[dimension]}
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">
                    Media
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">
                    Desvio
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">
                    Respondentes
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">
                    Respostas
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const deviation =
                    r.avg_score !== null && r.company_avg !== null ? r.avg_score - r.company_avg : null;
                  return (
                    <tr key={r.group} className="border-b last:border-0">
                      <th scope="row" className="px-2 py-2 text-left font-medium">
                        {r.group}
                        {r.suppressed && (
                          <Badge variant="outline" className="ml-2 text-xs">
                            suprimido
                          </Badge>
                        )}
                      </th>
                      <td className="px-2 py-2 text-right font-semibold tabular-nums">
                        {r.avg_score !== null ? r.avg_score.toFixed(2) : "—"}
                      </td>
                      <td
                        className={`px-2 py-2 text-right tabular-nums ${deviationClass(deviation)}`}
                      >
                        {formatDeviation(deviation)}
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums">{r.respondents}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{r.responses}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
