import { useId, useEffect, useCallback, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { createRealtimeChannel } from "@/lib/realtime";
import type { Database } from "@/integrations/supabase/types";
import { buildPontoInsert } from "@/lib/ponto/buildPontoInsert";
import { toast } from "@/hooks/use-toast";
import { useShiftConfig } from "@/hooks/ponto/useShiftConfig";
import { getErrorMessage } from "@/lib/postgrest-error";

/**
 * Janela mínima (dias) do histórico carregado. Cobre as janelas analíticas
 * dos cards (no máximo 90 dias) e serve de piso quando `compensation_window_days`
 * ainda não chegou da configuração.
 */
const MIN_HISTORY_DAYS = 180;

/** Páginas por consulta: a API deixa de devolver um lote único a partir daqui. */
const HISTORY_PAGE_SIZE = 1000;

export type TimeEntry = Database["public"]["Tables"]["time_entries"]["Row"];
export type PontoStatus = "outside" | "working" | "break";
export type PontoActionType = "check_in" | "break_start" | "break_end" | "check_out";

/**
 * Deriva o status atual do usuário a partir do histórico de marcações.
 * Regra: percorre `entries` do MAIS RECENTE ao mais antigo e retorna o
 * status implicado pelo evento mais recente do dia atual.
 * - `check_in`   ⇒ working
 * - `break_start`⇒ break
 * - `break_end`  ⇒ working
 * - `check_out`  ⇒ outside
 * Sem eventos hoje ⇒ outside (jornada nova).
 */
export function deriveStatusFromEntries(entries: TimeEntry[]): PontoStatus {
  if (!entries.length) return "outside";
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
  const sorted = [...entries].sort(
    (a, b) => new Date(b.entry_at).getTime() - new Date(a.entry_at).getTime(),
  );
  const latestToday = sorted.find((e) => {
    const d = new Date(e.entry_at);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` === todayKey;
  });
  if (!latestToday) return "outside";
  switch (latestToday.type) {
    case "check_in":
    case "break_end":
      return "working";
    case "break_start":
      return "break";
    case "check_out":
    default:
      return "outside";
  }
}

const TYPE_LABELS: Record<PontoActionType, string> = {
  check_in: "Entrada",
  break_start: "Início Intervalo",
  break_end: "Fim Intervalo",
  check_out: "Saída",
};

export function usePonto() {
  const { user } = useAuth();
  const channelId = useId();
  const [loading, setLoading] = useState(true);
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [lastEntry, setLastEntry] = useState<{ type: string; time: string } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // A janela do banco de horas é configurável; a consulta precisa cobri-la,
  // senão saldo e análises do período ficam truncados (AP-020).
  // Consome só o número: `useShiftConfig` devolve um objeto novo a cada render e
  // usá-lo como dependência recriaria `fetchEntries` em loop.
  const { config: shiftConfig } = useShiftConfig(user?.id ?? null);
  const configuredWindowDays = shiftConfig?.compensationWindowDays;
  const windowDays = useMemo(
    () => Math.max(MIN_HISTORY_DAYS, configuredWindowDays ?? MIN_HISTORY_DAYS),
    [configuredWindowDays],
  );

  const fetchEntries = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    // Filtro por período inteiro no lugar do antigo teto fixo de 200 linhas:
    // 200 marcacoes cobriam ~50 dias, muito menos que as janelas da tela (AP-020).
    const since = new Date();
    since.setDate(since.getDate() - windowDays);
    since.setHours(0, 0, 0, 0);
    const sinceISO = since.toISOString();

    try {
      const rows: TimeEntry[] = [];
      for (let from = 0; ; from += HISTORY_PAGE_SIZE) {
        const { data, error } = await supabase
          .from("time_entries")
          .select("*")
          .eq("user_id", user.id)
          .gte("entry_at", sinceISO)
          .order("entry_at", { ascending: false })
          .range(from, from + HISTORY_PAGE_SIZE - 1);

        if (error) throw error;
        const page = (data ?? []) as TimeEntry[];
        rows.push(...page);
        if (page.length < HISTORY_PAGE_SIZE) break;
      }
      setEntries(rows);
      setLoadError(null);
    } catch (err) {
      // `PostgrestError` nao estende `Error`: sem o helper a mensagem real some.
      const msg = getErrorMessage(err);
      setLoadError(msg === "Erro desconhecido" ? "Falha ao carregar o histórico." : msg);
    } finally {
      setLoading(false);
    }
  }, [user, windowDays]);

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

  // Status é DERIVADO das entries — nunca fica dessincronizado após reload.
  const status = useMemo<PontoStatus>(() => deriveStatusFromEntries(entries), [entries]);

  const handleAction = useCallback(
    async (
      type: PontoActionType,
      location?: { latitude: number; longitude: number; accuracy: number } | null,
      perimeter?: {
        status: "inside" | "outside" | "unknown";
        distanceMeters: number | null;
      },
    ) => {
      if (!user) return false;
      try {
        const device: Pick<Navigator, "userAgent" | "platform"> | null =
          typeof navigator !== "undefined" ? navigator : null;
        const payload = buildPontoInsert({
          userId: user.id,
          type,
          now: new Date(),
          location: location ?? null,
          device,
          distanceFromOfficeMeters: perimeter?.distanceMeters ?? null,
          perimeterStatus: perimeter?.status ?? "unknown",
        });
        const { error } = await supabase.from("time_entries").insert(payload);

        if (error) throw error;

        setLastEntry({
          type: TYPE_LABELS[type],
          time: new Date().toLocaleTimeString("pt-BR"),
        });

        if ("vibrate" in navigator) navigator.vibrate([50, 30, 50]);
        await fetchEntries();
        return true;
      } catch (err) {
        console.error("Error recording point:", err);
        toast({
          title: "Batida não registrada",
          description: "Tente de novo.",
          variant: "destructive",
        });
        return false;
      }
    },
    [user, fetchEntries],
  );

  return {
    loading,
    entries,
    status,
    lastEntry,
    setLastEntry,
    handleAction,
    loadError,
    refresh: fetchEntries,
  };
}
