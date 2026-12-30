import { useMemo, useState } from "react";
import { Layers, ShieldCheck, Info } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import type { Survey } from "@/hooks/useClimate";
import { useEngagementScores, type FactorScore } from "@/hooks/useEngagement";
import { FactorsHeatmap } from "./FactorsHeatmap";

interface Props {
  surveys: Survey[];
  /** Deep-link para "Planos de ação" quando o fator está crítico. */
  onCreatePlan?: (surveyId: string, factorId: string) => void;
}

/** Escala normalizada 1–5 → largura percentual da barra. */
function toPercent(score: number): number {
  return Math.max(0, Math.min(100, Math.round(((score - 1) / 4) * 100)));
}

/** Limiares de leitura usados em pesquisas de clima (crítico → forte). */
const BENCHMARK = {
  forte: 4.2,
  saudavel: 3.6,
  atencao: 3.0,
} as const;

/** Faixas de leitura usadas em pesquisas de clima (crítico → forte). */
function toneClass(score: number): string {
  if (score >= BENCHMARK.forte) return "bg-success";
  if (score >= BENCHMARK.saudavel) return "bg-success/70";
  if (score >= BENCHMARK.atencao) return "bg-warning";
  return "bg-destructive";
}

/** Rótulo curto da faixa em que o score caiu — lido pelo leitor de tela e por tooltip. */
function benchmarkLabel(score: number): string {
  if (score >= BENCHMARK.forte) return "Forte";
  if (score >= BENCHMARK.saudavel) return "Saudável";
  if (score >= BENCHMARK.atencao) return "Atenção";
  return "Crítico";
}

export function PillarsTab({ surveys, onCreatePlan }: Props) {
  const eligible = useMemo(() => surveys.filter((s) => s.status !== "draft"), [surveys]);
  const [surveyId, setSurveyId] = useState<string>(() => eligible[0]?.id ?? "");
  const { scores, loading, error } = useEngagementScores(surveyId || null);

  /** Fatores agrupados por pilar, preservando a ordem já dada pelo servidor. */
  const factorsByPillar = useMemo(() => {
    const map = new Map<string, FactorScore[]>();
    scores.factors.forEach((f) => {
      const list = map.get(f.pillar_id) ?? [];
      list.push(f);
      map.set(f.pillar_id, list);
    });
    return map;
  }, [scores.factors]);

  if (eligible.length === 0) {
    return (
      <Card className="shadow-card">
        <CardContent className="py-12 text-center text-muted-foreground">
          Nenhuma pesquisa ativa ou encerrada para calcular pilares de engajamento.
        </CardContent>
      </Card>
    );
  }

  const hasData = scores.pillars.length > 0;

  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" aria-hidden="true" />
            Pilares de engajamento
          </CardTitle>
          <CardDescription>
            Médias por pilar e fator, normalizadas para a escala 1–5 (eNPS convertido).
          </CardDescription>
        </div>
        <NativeSelect
          aria-label="Selecionar pesquisa"
          className="sm:w-64"
          value={surveyId}
          onValueChange={setSurveyId}
          options={eligible.map((s) => ({ value: s.id, label: s.name }))}
        />
      </CardHeader>

      <CardContent className="space-y-6">
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Resultados com menos de {scores.minN} respostas ficam ocultos para preservar o anonimato.
        </p>

        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-overline text-muted-foreground">
          <li className="font-medium text-foreground">Faixas de referência:</li>
          <li className="flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-success" aria-hidden="true" />
            Forte ≥ {BENCHMARK.forte.toFixed(1)}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-success/70" aria-hidden="true" />
            Saudável ≥ {BENCHMARK.saudavel.toFixed(1)}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-warning" aria-hidden="true" />
            Atenção ≥ {BENCHMARK.atencao.toFixed(1)}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-destructive" aria-hidden="true" />
            Crítico &lt; {BENCHMARK.atencao.toFixed(1)}
          </li>
        </ul>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            Não foi possível carregar os pilares: {error}
          </p>
        )}

        {loading && (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        )}

        {!loading && !error && !hasData && (
          <div className="flex flex-col items-center gap-2 py-10 text-center text-muted-foreground">
            <Info className="h-5 w-5" aria-hidden="true" />
            <p className="text-sm">
              Nenhuma pergunta desta pesquisa está vinculada a um fator de engajamento.
            </p>
            <p className="text-xs">
              Edite as perguntas e associe cada uma a um fator para habilitar esta análise.
            </p>
          </div>
        )}

        {!loading &&
          !error &&
          scores.pillars.map((p, idx) => {
            const factors = factorsByPillar.get(p.pillar_id) ?? [];
            return (
              <motion.section
                key={p.pillar_id}
                className="rounded-lg border p-4 space-y-3"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.05, 0.3) }}
                aria-label={`Pilar ${p.pillar_name}`}
              >
                <header className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full border"
                      style={p.color ? { backgroundColor: p.color } : undefined}
                      aria-hidden="true"
                    />
                    <h3 className="text-sm font-semibold">{p.pillar_name}</h3>
                    <Badge variant="outline" className="text-overline">
                      {p.n} resposta{p.n === 1 ? "" : "s"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    {!p.suppressed && p.score !== null && (
                      <Badge variant="outline" className="text-overline font-normal">
                        {benchmarkLabel(p.score)}
                      </Badge>
                    )}
                    <span className="text-sm font-bold tabular-nums">
                      {p.suppressed || p.score === null ? "—" : p.score.toFixed(2)}
                    </span>
                  </div>
                </header>

                {p.suppressed || p.score === null ? (
                  <p className="text-xs text-muted-foreground italic">
                    Amostra insuficiente para exibir a média.
                  </p>
                ) : (
                  <div
                    className="relative h-2 w-full overflow-hidden rounded-full bg-muted"
                    role="img"
                    aria-label={`${p.pillar_name}: ${p.score.toFixed(2)} de 5 — faixa ${benchmarkLabel(p.score)}`}
                    title={`Faixa ${benchmarkLabel(p.score)}`}
                  >
                    <div
                      className={cn("h-full rounded-full transition-all", toneClass(p.score))}
                      style={{ width: `${toPercent(p.score)}%` }}
                    />
                    {/* Marcas das faixas de referência: 3,0 · 3,6 · 4,2 em escala 1–5. */}
                    {[BENCHMARK.atencao, BENCHMARK.saudavel, BENCHMARK.forte].map((m) => (
                      <span
                        key={m}
                        className="absolute top-0 h-full w-px bg-background/80"
                        style={{ left: `${toPercent(m)}%` }}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                )}

                {factors.length > 0 && (
                  <ul className="space-y-2 pt-1">
                    {factors.map((f) => (
                      <li key={f.factor_id} className="flex items-center gap-3">
                        <span className="w-44 shrink-0 truncate text-xs text-muted-foreground">
                          {f.factor_name}
                        </span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                          {f.score !== null && !f.suppressed && (
                            <div
                              className={cn("h-full rounded-full", toneClass(f.score))}
                              style={{ width: `${toPercent(f.score)}%` }}
                            />
                          )}
                        </div>
                        <span className="w-10 shrink-0 text-right text-xs tabular-nums">
                          {f.suppressed || f.score === null ? "—" : f.score.toFixed(1)}
                        </span>
                        {onCreatePlan && f.score !== null && !f.suppressed && f.score < 3 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 px-2 text-overline text-destructive hover:text-destructive"
                            onClick={() => onCreatePlan(surveyId, f.factor_id)}
                            title="Criar plano de ação para este fator"
                          >
                            Criar plano
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </motion.section>
            );
          })}
      </CardContent>
      {hasData && (
        <div className="px-6 pb-6">
          <FactorsHeatmap scores={scores} />
        </div>
      )}
    </Card>
  );
}
