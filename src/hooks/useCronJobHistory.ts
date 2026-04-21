import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface CronJobHistoryEntry {
  runid: number;
  jobid: number;
  jobname: string | null;
  status: string;
  start_time: string;
  end_time: string | null;
  duration_s: number | null;
  return_message: string | null;
}

export function useCronJobHistory(options: { jobid: number | null; minutes?: number }) {
  const { jobid, minutes = 1440 } = options;
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [entries, setEntries] = useState<CronJobHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isAdmin || jobid == null) {
      setEntries([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    // Fetch double the window so the component can split current vs previous period for comparison.
    const { data, error } = await supabase.rpc("get_cron_job_history", { _jobid: jobid, _minutes: minutes * 2 });
    if (error) {
      console.warn("useCronJobHistory error:", error.message);
      setError(error.message);
    } else {
      setError(null);
      setEntries((data ?? []) as CronJobHistoryEntry[]);
    }
    setLoading(false);
  }, [isAdmin, jobid, minutes]);

  useEffect(() => {
    load();
  }, [load]);

  return { entries, loading, error, isAdmin, reload: load };
}
