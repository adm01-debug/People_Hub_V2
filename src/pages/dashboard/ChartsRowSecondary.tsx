import { AlertCircle, Calendar, RefreshCw, Users } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState as SharedEmptyState } from "@/components/ui/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Suspense, lazy } from "react";
import { OneOnOneFrequencyChart } from "@/components/charts";

const PerformanceRadarChart = lazy(() =>
  import("@/components/charts/PerformanceRadarChart").then((m) => ({
    default: m.PerformanceRadarChart,
  })),
);
import type {
  CompetenciesPeriodDays,
  CompetencyAvg,
  OneOnOneFreqPoint,
} from "@/hooks/useDashboard";

/**
 * Segunda linha de gráficos: frequência de 1:1s e radar de competências.
 *
 * O radar de competências tem seu próprio período configurável (30/90/180/365
 * dias ou "all"), estado independente do `loading` global (`competenciesLoading`)
 * e um fallback com botão de retry via `reloadCompetencies`.
 */
export function ChartsRowSecondary(props: {
  loading: boolean;
  oneOnOneFreq: OneOnOneFreqPoint[];
  competencies: CompetencyAvg[];
  competenciesError: string | null;
  competenciesLoading: boolean;
  competenciesPeriod: CompetenciesPeriodDays;
  setCompetenciesPeriod: (period: CompetenciesPeriodDays) => void;
  reloadCompetencies: () => void;
}) {
  const {
    loading,
    oneOnOneFreq,
    competencies,
    competenciesError,
    competenciesLoading,
    competenciesPeriod,
    setCompetenciesPeriod,
    reloadCompetencies,
  } = props;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calendar className="h-5 w-5 text-primary" />
            Frequência de 1:1s
          </CardTitle>
          <CardDescription>Últimas 8 semanas</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-[260px] w-full" />
          ) : (
            <OneOnOneFrequencyChart data={oneOnOneFreq} />
          )}
        </CardContent>
      </Card>

      <Card className="shadow-card">
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Users className="h-5 w-5 text-primary" />
                Competências
              </CardTitle>
              <CardDescription>
                Média das suas avaliações recebidas
                {competenciesPeriod !== "all"
                  ? ` — últimos ${competenciesPeriod} dias`
                  : " — todo o período"}
              </CardDescription>
            </div>
            <div className="w-full sm:w-44">
              <label htmlFor="competencies-period" className="sr-only">
                Filtrar período do radar de competências
              </label>
              <NativeSelect
                id="competencies-period"
                aria-label="Filtrar período do radar de competências"
                value={String(competenciesPeriod)}
                onValueChange={(v) =>
                  setCompetenciesPeriod(
                    v === "all" ? "all" : (Number(v) as 30 | 90 | 180 | 365),
                  )
                }
                options={[
                  { value: "30", label: "Últimos 30 dias" },
                  { value: "90", label: "Últimos 90 dias" },
                  { value: "180", label: "Últimos 180 dias" },
                  { value: "365", label: "Último ano" },
                  { value: "all", label: "Todo o período" },
                ]}
                disabled={loading}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading || competenciesLoading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : competenciesError ? (
            <Alert
              variant="destructive"
              role="alert"
              aria-live="polite"
              className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="flex gap-3">
                <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <div className="space-y-1">
                  <AlertTitle>Não conseguimos carregar suas competências</AlertTitle>
                  <AlertDescription>
                    Tivemos um problema ao buscar as avaliações que alimentam o radar. Verifique sua
                    conexão e tente novamente.
                  </AlertDescription>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => reloadCompetencies()}
                disabled={competenciesLoading}
                className="self-start gap-2 sm:self-center"
                aria-label="Tentar carregar o radar de competências novamente"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${competenciesLoading ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                Tentar novamente
              </Button>
            </Alert>
          ) : competencies.length === 0 ? (
            <SharedEmptyState
              icon={Users}
              title="Análise de Competências"
              description="Aguardando as primeiras avaliações deste ciclo."
              cta="Ver Avaliações"
              link="/avaliacao"
              illustration="users"
            />
          ) : (
            <Suspense fallback={<Skeleton className="h-[300px] w-full" />}>
              <PerformanceRadarChart data={competencies} />
            </Suspense>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
