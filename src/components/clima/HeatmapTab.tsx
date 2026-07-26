import { useMemo, useState } from "react";
import { Flame, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useClimateHeatmap, type Survey } from "@/hooks/useClimate";

interface Props {
  surveys: Survey[];
}

/** Escala 1–5 → token semântico de cor de fundo. */
function scoreClass(score: number | null): string {
  if (score === null) return "bg-muted text-muted-foreground";
  if (score >= 4.5) return "bg-success/30 text-foreground";
  if (score >= 4) return "bg-success/20 text-foreground";
  if (score >= 3.5) return "bg-warning/20 text-foreground";
  if (score >= 3) return "bg-warning/30 text-foreground";
  return "bg-destructive/25 text-foreground";
}

export function HeatmapTab({ surveys }: Props) {
  const eligible = useMemo(() => surveys.filter((s) => s.status !== "draft"), [surveys]);
  const [surveyId, setSurveyId] = useState<string>(() => eligible[0]?.id ?? "");

  const selected = eligible.find((s) => s.id === surveyId) ?? null;
  const { cells, departments, dimensions, loading, error } = useClimateHeatmap(surveyId || null);

  const byKey = useMemo(() => {
    const map = new Map<string, (typeof cells)[number]>();
    cells.forEach((c) => map.set(`${c.department}|${c.dimension}`, c));
    return map;
  }, [cells]);

  if (eligible.length === 0) {
    return (
      <Card className="shadow-card">
        <CardContent className="py-12 text-center text-muted-foreground">
          Nenhuma pesquisa ativa ou encerrada para gerar o mapa de calor.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-primary" aria-hidden="true" />
            Mapa de calor por dimensão
          </CardTitle>
          <CardDescription>
            Médias (escala 1–5) cruzando departamento e dimensão das perguntas.
          </CardDescription>
        </div>
        <NativeSelect
          aria-label="Selecionar pesquisa"
          className="sm:w-72"
          value={surveyId}
          onValueChange={setSurveyId}
          options={eligible.map((s) => ({ value: s.id, label: s.name }))}
        />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
          Grupos com menos de 3 respondentes são suprimidos para preservar o anonimato.
          {selected?.is_anonymous && (
            <Badge variant="outline">Pesquisa anônima — apenas consolidado geral</Badge>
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
            Não foi possível carregar o mapa de calor: {error}
          </p>
        )}

        {!loading && !error && cells.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Ainda não há respostas em perguntas de escala nesta pesquisa.
          </p>
        )}

        {!loading && !error && cells.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-separate border-spacing-1 text-sm">
              <caption className="sr-only">
                Mapa de calor de clima por departamento e dimensão
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="text-left font-medium text-muted-foreground px-2">
                    Departamento
                  </th>
                  {dimensions.map((d) => (
                    <th key={d} scope="col" className="px-2 text-center font-medium text-muted-foreground">
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {departments.map((dept) => (
                  <tr key={dept}>
                    <th scope="row" className="text-left font-medium px-2 whitespace-nowrap">
                      {dept}
                    </th>
                    {dimensions.map((dim) => {
                      const cell = byKey.get(`${dept}|${dim}`);
                      const score = cell?.avg_score ?? null;
                      return (
                        <td key={dim} className="p-0">
                          <div
                            className={cn(
                              "rounded-lg py-2 text-center font-semibold tabular-nums",
                              scoreClass(score),
                            )}
                            title={
                              cell
                                ? `${cell.respondents} respondente(s), ${cell.responses} resposta(s)`
                                : "Sem dados"
                            }
                          >
                            {score !== null ? score.toFixed(2) : "—"}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
