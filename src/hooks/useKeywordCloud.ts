import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface KeywordTerm {
  term: string;
  count: number;
}

export function useKeywordCloud(surveyId: string, limit = 20) {
  const [terms, setTerms] = useState<KeywordTerm[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!surveyId) {
      setTerms([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    (async () => {
      const { data, error } = await supabase.rpc("get_survey_keyword_cloud", {
        _survey_id: surveyId,
        _limit: limit,
      });
      if (cancelled) return;
      if (error) {
        toast.error("Erro ao carregar nuvem de palavras: " + error.message);
        setTerms([]);
      } else {
        setTerms(
          ((data ?? []) as { term: string; count: number }[]).map((r) => ({
            term: r.term,
            count: Number(r.count),
          })),
        );
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [surveyId, limit]);

  return { terms, loading };
}
