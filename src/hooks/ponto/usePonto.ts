import { useId, useEffect, useCallback, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { createRealtimeChannel } from "@/lib/realtime";

export function usePonto() {
  const { user } = useAuth();
  const channelId = useId();
  const [loading, setLoading] = useState(true);
  const [entries, setEntries] = useState<any[]>([]);
  const [status, setStatus] = useState<"outside" | "working" | "break">("outside");
  const [lastEntry, setLastEntry] = useState<{ type: string; time: string } | null>(null);

  const fetchEntries = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("time_entries")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (!error && data) {
      setEntries(data);
      // Logic to determine current status based on last entries could go here
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  useEffect(() => {
    if (!user) return;
    const channel = createRealtimeChannel(`ponto-rt-${user.id}-${channelId}`, [
      { table: "time_entries", filter: `user_id=eq.${user.id}`, onChange: fetchEntries },
    ]);
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchEntries, channelId]);

  const handleAction = async (type: "check_in" | "break_start" | "break_end" | "check_out") => {
    if (!user) return;
    
    try {
      const { error } = await supabase
        .from("time_entries")
        .insert([{ 
          user_id: user.id, 
          entry_type: type,
          timestamp: new Date().toISOString()
        }]);

      if (error) throw error;

      // Update local status for immediate feedback
      if (type === "check_in" || type === "break_end") setStatus("working");
      else if (type === "break_start") setStatus("break");
      else setStatus("outside");

      setLastEntry({
        type: type === "check_in" ? "Entrada" : type === "break_start" ? "Início Intervalo" : type === "break_end" ? "Fim Intervalo" : "Saída",
        time: new Date().toLocaleTimeString('pt-BR')
      });

      if ('vibrate' in navigator) navigator.vibrate([50, 30, 50]);
      await fetchEntries();
    } catch (error: any) {
      console.error('Error recording point:', error);
    }
  };

  return {
    loading,
    entries,
    status,
    setStatus,
    lastEntry,
    setLastEntry,
    handleAction,
    refresh: fetchEntries,
  };
}
