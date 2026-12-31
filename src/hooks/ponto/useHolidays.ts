import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getErrorMessage } from "@/lib/postgrest-error";

export interface Holiday {
  id: string;
  date: string; // yyyy-mm-dd
  name: string;
  scope: "nacional" | "estadual" | "municipal" | "empresa";
  isWorkingDay: boolean;
}

/**
 * Carrega feriados dentro de um intervalo de datas (inclusive).
 * Retorna também um `Set<string>` com as datas não-úteis (feriado com
 * `is_working_day = false`) para lookup O(1) em cálculos de banco de horas.
 */
export function useHolidays(fromISO: string, toISO: string) {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const reload = useCallback(() => setReloadToken((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const { data, error: loadError } = await supabase
        .from("holidays")
        .select("id, date, name, scope, is_working_day")
        .gte("date", fromISO)
        .lte("date", toISO)
        .order("date", { ascending: true });
      if (cancelled) return;
      if (loadError) {
        // Sem feriados o banco de horas superestima o saldo: nunca engolir a falha.
        setError(getErrorMessage(loadError));
        setHolidays([]);
      } else {
        setError(null);
        setHolidays(
          (data ?? []).map((r) => ({
            id: r.id,
            date: r.date,
            name: r.name,
            scope: r.scope as Holiday["scope"],
            isWorkingDay: r.is_working_day,
          })),
        );
      }
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [fromISO, toISO, reloadToken]);

  const nonWorkingDates = new Set(
    holidays.filter((h) => !h.isWorkingDay).map((h) => h.date),
  );

  return { holidays, nonWorkingDates, loading, error, reload };
}

/**
 * Cria um novo feriado (somente admins conseguem via RLS).
 */
export async function createHoliday(input: {
  date: string;
  name: string;
  scope?: Holiday["scope"];
  isWorkingDay?: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from("holidays").insert({
    date: input.date,
    name: input.name,
    scope: input.scope ?? "nacional",
    is_working_day: input.isWorkingDay ?? false,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function deleteHoliday(id: string): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from("holidays").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
