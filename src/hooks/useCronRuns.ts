import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface CronRunEntry {
  runid: number;
  jobid: number;
  jobname: string | null;
  status: string;
  start_time: string;
  end_time: string | null;
  duration_s: number | null;
  return_message: string | null;
}

export function useCronRuns(options?: { minutes?: number }) {
  const minutes = options?.minutes ?? 60;
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [entries, setEntries] = useState<CronRunEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isAdmin) {
      setEntries([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.rpc("get_cron_run_details", { _minutes: minutes });
    if (error) {
      console.warn("useCronRuns error:", error.message);
      setError(error.message);
    } else {
      setError(null);
      setEntries((data ?? []) as CronRunEntry[]);
    }
    setLoading(false);
  }, [isAdmin, minutes]);

  useEffect(() => {
    load();
  }, [load]);

  return { entries, loading, error, isAdmin, reload: load };
}
