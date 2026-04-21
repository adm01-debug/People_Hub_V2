import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface CronJobStatus {
  jobid: number;
  jobname: string | null;
  schedule: string;
  active: boolean;
  command: string | null;
  last_status: string | null;
  last_start_time: string | null;
  last_duration_s: number | null;
  last_message: string | null;
}

export function useCronJobs() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [jobs, setJobs] = useState<CronJobStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isAdmin) {
      setJobs([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.rpc("get_cron_jobs_status");
    if (error) {
      console.warn("useCronJobs error:", error.message);
      setError(error.message);
    } else {
      setError(null);
      setJobs((data ?? []) as CronJobStatus[]);
    }
    setLoading(false);
  }, [isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  return { jobs, loading, error, isAdmin, reload: load };
}
