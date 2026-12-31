import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { asArray, asNumber } from "@/lib/rpc";

export interface PulseTrendPoint {
  surveyId: string;
  surveyName: string;
  seriesRoot: string;
  occurrenceNumber: number;
  startDate: string;
  endDate: string;
  respondents: number;
  /** Média normalizada 1–5; `null` quando suprimida por k-anonimato. */
  score: number | null;
  suppressed: boolean;
}

interface TrendRow {
  survey_id: string;
  survey_name: string;
  series_root: string;
  occurrence_number: number;
  start_date: string;
  end_date: string;
  respondents: number | string;
  score: number | string | null;
  suppressed: boolean;
}

/**
 * Ocorrências de pulso do mais antigo ao mais novo.
 * Sem `factorId`, devolve a média geral; com `factorId`, apenas aquele fator.
 */
export function usePulseTrend(months = 12, factorId: string | null = null) {
  const [points, setPoints] = useState<PulseTrendPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      const { data, error: rpcError } = await supabase.rpc("get_pulse_trend", {
        _factor_id: factorId,
        _months: months,
      });
      if (cancelled) return;
      if (rpcError) {
        setError(rpcError.message);
        setPoints([]);
      } else {
        setError(null);
        setPoints(
          asArray<TrendRow>(data).map((r) => ({
            surveyId: r.survey_id,
            surveyName: r.survey_name ?? "",
            seriesRoot: r.series_root ?? r.survey_id,
            occurrenceNumber: asNumber(r.occurrence_number, 1),
            startDate: r.start_date,
            endDate: r.end_date,
            respondents: asNumber(Number(r.respondents), 0),
            score: r.score === null ? null : Number(r.score),
            suppressed: !!r.suppressed,
          })),
        );
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [months, factorId]);

  const hasData = useMemo(() => points.some((p) => p.score !== null), [points]);

  return { points, hasData, loading, error };
}
