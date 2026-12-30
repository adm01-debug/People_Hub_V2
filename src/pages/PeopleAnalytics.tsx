import { useState } from "react";
import {
  Download,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Grid3X3,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CartesianGrid } from "@/components/charts/recharts-fixes";
import { AppLayout } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { usePeopleAnalytics } from "@/hooks/usePeopleAnalytics";
import { exportPeopleAnalyticsCsv } from "@/pages/people-analytics/exportAnalytics";

const PERIOD_OPTIONS = [
  { value: "30", label: "Últimos 30 dias" },
  { value: "90", label: "Últimos 90 dias" },
  { value: "180", label: "Últimos 180 dias" },
  { value: "365", label: "Último ano" },
];

interface KpiCardProps {
  icon: typeof Target;
  label: string;
  value: string;
  hint?: string;
}

function KpiCard({ icon: Icon, label, value, hint }: KpiCardProps) {
  return (
    <Card className="shadow-card">
      <CardContent className="flex items-center gap-3 p-4">
        <div className="rounded-lg bg-primary/10 p-2">
          <Icon className="h-5 w-5 text-primary" aria-hidden />
        </div>
        <div className="min-w-0">
          <p className="text-2xl font-bold text-foreground">{value}</p>
          <p className="truncate text-xs text-muted-foreground">{label}</p>
          {hint && <p className="truncate text-overline text-muted-foreground">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

/** People Analytics: painel consolidado de indicadores de pessoas. */
export default function PeopleAnalytics() {
  const [period, setPeriod] = useState("90");
  const { data, loading, error, allowed } = usePeopleAnalytics(Number(period));

  const totalHeadcount = (data?.headcount ?? []).reduce((acc, h) => acc + (h.total ?? 0), 0);
  const nineBoxMap = new Map(
    (data?.nine_box ?? []).map((n) => [`${n.perf_box}-${n.pot_box}`, n.total]),
  );
  const maxNineBox = Math.max(1, ...(data?.nine_box ?? []).map((n) => n.total));

  if (!allowed) {
    return (
      <AppLayout>
        <EmptyState
          icon={BarChart3}
          title="Acesso restrito"
          description="O painel de People Analytics está disponível para administradores e gestores."
        />
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">People Analytics</h1>
            <p className="text-sm text-muted-foreground">
              Indicadores consolidados de pessoas, desempenho e desenvolvimento.
            </p>
          </div>
          <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!data || loading}
            onClick={() => data && exportPeopleAnalyticsCsv(data, Number(period))}
          >
            <Download className="mr-2 h-4 w-4" aria-hidden /> Exportar CSV
          </Button>
          <NativeSelect
            aria-label="Período de análise"
            className="w-48"
            options={PERIOD_OPTIONS}
            value={period}
            onValueChange={setPeriod}
          />
          </div>
        </header>

        {error && (
          <Card className="border-destructive/40 bg-destructive/5">
            <CardContent className="p-4 text-sm text-destructive">{error}</CardContent>
          </Card>
        )}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        ) : (
          <>
            <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <KpiCard
                icon={Building2}
                label="Colaboradores ativos"
                value={String(totalHeadcount)}
                hint={`${data?.headcount.length ?? 0} departamentos`}
              />
              <KpiCard
                icon={Target}
                label="Progresso médio de OKRs"
                value={`${Number(data?.okrs?.progresso_medio ?? 0).toFixed(0)}%`}
                hint={`${data?.okrs?.total ?? 0} objetivos`}
              />
              <KpiCard
                icon={TrendingUp}
                label="Progresso médio de PDIs"
                value={`${Number(data?.pdi?.progresso_medio ?? 0).toFixed(0)}%`}
                hint={`${data?.pdi?.acoes_atrasadas ?? 0} ações atrasadas`}
              />
              <KpiCard
                icon={Award}
                label="Reconhecimentos no período"
                value={String(data?.reconhecimentos?.total_periodo ?? 0)}
                hint={`${data?.reconhecimentos?.colaboradores_reconhecidos ?? 0} pessoas reconhecidas`}
              />
            </section>

            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="shadow-card">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Building2 className="h-4 w-4 text-primary" aria-hidden /> Headcount por
                    departamento
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {(data?.headcount ?? []).length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      Sem dados de headcount.
                    </p>
                  ) : (
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={data?.headcount ?? []}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                        <XAxis dataKey="departamento" fontSize={11} interval={0} angle={-20} height={50} textAnchor="end" />
                        <YAxis allowDecimals={false} fontSize={11} />
                        <Tooltip />
                        <Bar dataKey="total" radius={[4, 4, 0, 0]} className="fill-primary" />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <BookOpen className="h-4 w-4 text-primary" aria-hidden /> Conclusão de
                    treinamentos por área
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(data?.treinamentos ?? []).length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      Sem matrículas registradas.
                    </p>
                  ) : (
                    (data?.treinamentos ?? []).slice(0, 8).map((t) => (
                      <div key={t.departamento ?? "sem-area"} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="truncate text-foreground">
                            {t.departamento ?? "Sem departamento"}
                          </span>
                          <span className="text-muted-foreground">
                            {Number(t.taxa_conclusao_pct ?? 0).toFixed(0)}% ({t.concluidos}/
                            {t.matriculas})
                          </span>
                        </div>
                        <Progress value={Number(t.taxa_conclusao_pct ?? 0)} />
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <BarChart3 className="h-4 w-4 text-primary" aria-hidden /> Ciclos de avaliação
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(data?.avaliacoes ?? []).length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      Nenhum ciclo cadastrado.
                    </p>
                  ) : (
                    (data?.avaliacoes ?? []).slice(0, 6).map((a) => (
                      <div key={a.ciclo ?? "ciclo"} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="truncate text-foreground">{a.ciclo}</span>
                          <div className="flex items-center gap-2">
                            {a.score_medio != null && (
                              <Badge variant="secondary">
                                nota {Number(a.score_medio).toFixed(1)}
                              </Badge>
                            )}
                            <span className="text-muted-foreground">
                              {Number(a.conclusao_pct ?? 0).toFixed(0)}%
                            </span>
                          </div>
                        </div>
                        <Progress value={Number(a.conclusao_pct ?? 0)} />
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Grid3X3 className="h-4 w-4 text-primary" aria-hidden /> Distribuição Nine Box
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {(data?.nine_box ?? []).length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      Nenhum posicionamento registrado.
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 gap-1.5">
                      {[3, 2, 1].map((pot) =>
                        [1, 2, 3].map((perf) => {
                          const total = nineBoxMap.get(`${perf}-${pot}`) ?? 0;
                          return (
                            <div
                              key={`${perf}-${pot}`}
                              className={cn(
                                "flex h-16 flex-col items-center justify-center rounded-md border text-sm",
                                total > 0 ? "border-primary/40 bg-primary/10" : "bg-muted/40",
                              )}
                              style={
                                total > 0
                                  ? { opacity: 0.45 + (0.55 * total) / maxNineBox }
                                  : undefined
                              }
                            >
                              <span className="font-bold text-foreground">{total}</span>
                              <span className="text-overline text-muted-foreground">
                                D{perf} · P{pot}
                              </span>
                            </div>
                          );
                        }),
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card className="shadow-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Pesquisas de clima</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {(data?.clima ?? []).length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Nenhuma pesquisa registrada.
                  </p>
                ) : (
                  (data?.clima ?? []).slice(0, 6).map((c) => (
                    <div
                      key={c.pesquisa ?? "pesquisa"}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3"
                    >
                      <span className="text-sm text-foreground">{c.pesquisa}</span>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>participação {Number(c.participacao_pct ?? 0).toFixed(0)}%</span>
                        {c.media != null && (
                          <Badge variant="secondary">média {Number(c.media).toFixed(2)}</Badge>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  );
}
