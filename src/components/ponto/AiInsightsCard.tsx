import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles, AlertTriangle, CheckCircle2, Info, AlertCircle, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { computeHoursBank } from "@/lib/ponto/hoursBank";
import type { WorkedMinutesEntry } from "@/lib/ponto/workedMinutes";
import { useHolidays } from "@/hooks/ponto/useHolidays";
import { HolidaysLoadWarning } from "@/components/ponto/HolidaysLoadWarning";
import { useAbsences } from "@/hooks/ponto/useAbsences";
import { useShiftConfig } from "@/hooks/ponto/useShiftConfig";
import { useAuth } from "@/hooks/useAuth";

const DAILY_TARGET_MIN = 480;
const WINDOW_DAYS = 30;

type Severity = "info" | "positivo" | "atencao" | "critico";
type Overall = "positivo" | "neutro" | "atencao" | "critico";

interface Insight {
  title: string;
  detail: string;
  severity: Severity;
}

interface InsightsResponse {
  overall: Overall;
  summary_line: string;
  insights: Insight[];
  recommendations: string[];
}

const OVERALL_META: Record<Overall, { label: string; className: string }> = {
  positivo: { label: "Situação positiva", className: "border-green-500/40 bg-green-500/5" },
  neutro: { label: "Estável", className: "border-border bg-muted/20" },
  atencao: { label: "Atenção", className: "border-amber-500/40 bg-amber-500/5" },
  critico: { label: "Crítico", className: "border-destructive/40 bg-destructive/5" },
};

const SEVERITY_META: Record<Severity, { icon: typeof Info; className: string }> = {
  info: { icon: Info, className: "text-primary" },
  positivo: { icon: CheckCircle2, className: "text-green-600" },
  atencao: { icon: AlertTriangle, className: "text-amber-600" },
  critico: { icon: AlertCircle, className: "text-destructive" },
};

interface Props {
  entries: WorkedMinutesEntry[];
}

export function pontoAiInsightsKey(userId: string | null | undefined) {
  return ["ponto-ai-insights", userId ?? "anon"] as const;
}

/**
 * Card de insights de IA sobre o banco de horas.
 * Executa sob demanda (botão) para economizar créditos e proteger o usuário
 * de chamadas automáticas caras. Reutiliza `computeHoursBank`.
 */
export function AiInsightsCard({ entries }: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const cacheKey = pontoAiInsightsKey(user?.id);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<InsightsResponse | null>(
    () => queryClient.getQueryData<InsightsResponse>(cacheKey) ?? null,
  );

  const fromISO = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - WINDOW_DAYS);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }, []);
  const toISO = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }, []);

  const { nonWorkingDates, error: holidaysError, reload: reloadHolidays } = useHolidays(fromISO, toISO);
  const { approvedDates } = useAbsences(user?.id);
  const { config: shiftConfig } = useShiftConfig(user?.id);

  const mergedNonWorking = useMemo(() => {
    const set = new Set<string>(nonWorkingDates);
    approvedDates.forEach((d) => set.add(d));
    return set;
  }, [nonWorkingDates, approvedDates]);

  const summary = useMemo(
    () =>
      computeHoursBank({
        entries,
        targetMinPerDay: shiftConfig?.workMinutesPerDay ?? DAILY_TARGET_MIN,
        windowDays: WINDOW_DAYS,
        nonWorkingDates: mergedNonWorking,
      }),
    [entries, mergedNonWorking, shiftConfig?.workMinutesPerDay],
  );

  const handleGenerate = async () => {
    setLoading(true);
    setData(null);
    try {
      const payload = {
        windowDays: WINDOW_DAYS,
        totalWorkedMin: summary.totalWorkedMin,
        totalTargetMin: summary.totalTargetMin,
        balanceMin: summary.balanceMin,
        positiveMin: summary.positiveMin,
        negativeMin: summary.negativeMin,
        daysWorked: summary.daysWorked,
        daysExpected: summary.daysExpected,
        days: summary.days,
      };
      const { data: res, error } = await supabase.functions.invoke("ponto-insights", {
        body: payload,
      });
      if (error) throw error;
      if (res?.error) throw new Error(res.error);
      const insight = res as InsightsResponse;
      queryClient.setQueryData(cacheKey, insight);
      setData(insight);
    } catch (err) {
      toast({
        title: "Não foi possível gerar insights",
        description: err instanceof Error ? err.message : "Tente novamente em instantes.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const overallMeta = data ? OVERALL_META[data.overall] : null;

  return (
    <Card>
      <CardHeader className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" aria-hidden="true" />
            Insights com IA
          </CardTitle>
          <CardDescription>
            Análise inteligente do seu banco de horas dos últimos {WINDOW_DAYS} dias com padrões,
            riscos e sugestões de compensação.
          </CardDescription>
        </div>
        <Button onClick={handleGenerate} disabled={loading || entries.length === 0}>
          <Sparkles className="w-4 h-4 mr-2" aria-hidden="true" />
          {loading ? "Analisando..." : data ? "Analisar novamente" : "Gerar insights"}
        </Button>
      </CardHeader>
      <CardContent>
        <div className="mb-4">
          <HolidaysLoadWarning error={holidaysError} onRetry={reloadHolidays} />
        </div>
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </div>
        ) : !data ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            Clique em <strong>Gerar insights</strong> para receber uma análise personalizada do seu banco de horas.
          </p>
        ) : (
          <div className="space-y-5">
            {overallMeta && (
              <div className={cn("rounded-xl border-2 p-4", overallMeta.className)}>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="outline" className="uppercase text-overline">
                    {overallMeta.label}
                  </Badge>
                </div>
                <p className="text-sm font-medium">{data.summary_line}</p>
              </div>
            )}

            <ul className="space-y-3" aria-label="Insights">
              {data.insights.map((ins, idx) => {
                const meta = SEVERITY_META[ins.severity];
                const Icon = meta.icon;
                return (
                  <li key={idx} className="rounded-lg border p-3 flex gap-3 bg-card">
                    <Icon className={cn("w-5 h-5 shrink-0 mt-0.5", meta.className)} aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-sm">{ins.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">{ins.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ul>

            {data.recommendations.length > 0 && (
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
                <p className="text-xs uppercase font-bold text-primary mb-2 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4" aria-hidden="true" /> Recomendações
                </p>
                <ul className="space-y-1.5 text-sm list-disc pl-5">
                  {data.recommendations.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-overline text-muted-foreground italic">
              Geração automática por IA. Revise as sugestões antes de tomar decisões.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
