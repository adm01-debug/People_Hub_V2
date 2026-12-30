import { useMemo } from "react";
import { Grid3x3, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { EngagementScores } from "@/hooks/useEngagement";

interface Props {
  scores: EngagementScores | null;
  loading?: boolean;
}

/**
 * Escala 1–5 → token semântico de fundo. Reaproveita a mesma régua do mapa de
 * calor por dimensão para que as duas leituras tenham o mesmo significado de cor.
 */
function scoreClass(score: number | null): string {
  if (score === null) return "bg-muted text-muted-foreground";
  if (score >= 4.5) return "bg-success/30 text-foreground";
  if (score >= 4) return "bg-success/20 text-foreground";
  if (score >= 3.5) return "bg-warning/20 text-foreground";
  if (score >= 3) return "bg-warning/30 text-foreground";
  return "bg-destructive/25 text-foreground";
}

/**
 * Mapa de calor dos fatores de engajamento agrupados por pilar. Uma linha por
 * pilar, uma coluna por fator — assim fica visível qual fator puxa o pilar
 * para baixo, o que a barra agregada do pilar não mostra.
 */
export function FactorsHeatmap({ scores, loading = false }: Props) {
  const rows = useMemo(() => {
    if (!scores) return [];
    const byPillar = new Map<string, { name: string; factors: typeof scores.factors }>();
    scores.factors.forEach((f) => {
      const entry = byPillar.get(f.pillar_id) ?? {
        name: f.pillar_name,
        factors: [] as typeof scores.factors,
      };
      entry.factors.push(f);
      byPillar.set(f.pillar_id, entry);
    });
    return Array.from(byPillar.entries()).map(([pillarId, entry]) => ({
      pillarId,
      name: entry.name,
      factors: [...entry.factors].sort((a, b) => a.factor_name.localeCompare(b.factor_name)),
    }));
  }, [scores]);

  const columnCount = useMemo(
    () => rows.reduce((max, row) => Math.max(max, row.factors.length), 0),
    [rows],
  );

  if (loading) {
    return (
      <Card className="shadow-card">
        <CardContent className="space-y-2 py-6">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Grid3x3 className="h-5 w-5 text-primary" aria-hidden="true" />
          Mapa de calor de fatores
        </CardTitle>
        <CardDescription>
          Médias (escala 1–5) de cada fator de engajamento, agrupadas por pilar.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
          Fatores com menos de {scores?.minN ?? 3} respondentes aparecem suprimidos para preservar o
          anonimato.
        </div>

        {rows.length === 0 || columnCount === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Ainda não há respostas suficientes para calcular os fatores desta pesquisa.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-separate border-spacing-1 text-sm">
              <caption className="sr-only">
                Mapa de calor de fatores de engajamento por pilar
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="text-left font-medium text-muted-foreground px-2">
                    Pilar
                  </th>
                  {Array.from({ length: columnCount }, (_, i) => (
                    <th key={i} scope="col" className="px-2 text-center font-medium text-muted-foreground">
                      Fator {i + 1}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.pillarId}>
                    <th scope="row" className="text-left font-medium px-2 whitespace-nowrap">
                      {row.name}
                    </th>
                    {Array.from({ length: columnCount }, (_, i) => {
                      const factor = row.factors[i];
                      if (!factor) {
                        return <td key={i} className="p-0" aria-hidden="true" />;
                      }
                      return (
                        <td key={factor.factor_id} className="p-0">
                          <div
                            className={cn(
                              "rounded-lg px-2 py-2 text-center font-semibold tabular-nums",
                              scoreClass(factor.score),
                            )}
                            title={
                              factor.suppressed
                                ? `${factor.factor_name}: suprimido (${factor.n} respondente(s))`
                                : `${factor.factor_name}: ${factor.n} respondente(s)`
                            }
                          >
                            <span className="block text-overline font-medium leading-tight opacity-80">
                              {factor.factor_name}
                            </span>
                            <span>{factor.score !== null ? factor.score.toFixed(2) : "—"}</span>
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
