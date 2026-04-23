/**
 * Hook admin-only que carrega `start_date` / `end_date` brutos das pesquisas
 * de clima (formato YYYY-MM-DD do Postgres) e calcula o round-trip
 * `parseLocalDate → toLocalDateString` para detectar drift de fuso.
 *
 * Não modifica nada — apenas leitura para a tela de diagnóstico em
 * Configurações → Auditoria.
 */
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { validateSavedSurveyDates, type SurveyDateDiff } from "@/lib/surveyDates";
import { logger } from "@/lib/logger";

export interface SurveyDateRow {
  id: string;
  name: string;
  status: string;
  start_date: string;
  end_date: string;
  created_at: string;
  /** True se o round-trip preserva exatamente as strings salvas. */
  ok: boolean;
  /** Diferenças detectadas (vazio quando ok=true). */
  diffs: SurveyDateDiff[];
}

export function useSurveyDateDiagnostics() {
  const [rows, setRows] = useState<SurveyDateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from("climate_surveys")
      .select("id, name, status, start_date, end_date, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (err) {
      logger.warn("[clima:diagnostics] failed to load surveys", { error: err.message });
      setError(err.message);
      setRows([]);
      setLoading(false);
      return;
    }
    const enriched: SurveyDateRow[] = (data ?? []).map((s) => {
      const v = validateSavedSurveyDates({
        start_date: s.start_date,
        end_date: s.end_date,
      });
      return { ...s, ok: v.ok, diffs: v.diffs };
    });
    setRows(enriched);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const driftCount = rows.filter((r) => !r.ok).length;

  return { rows, loading, error, driftCount, reload: load };
}
