import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { realtimeStatusEmitter, type RealtimeStatus } from "@/lib/realtime";

const TOAST_ID = "realtime-instability";
const THRESHOLD = 3;

/**
 * Mostra um toast quando algum canal realtime acumula mais de THRESHOLD erros
 * consecutivos (modo reconexão "amarelo"), e um toast de sucesso quando todos
 * os canais voltam ao estado conectado.
 *
 * O toast de alerta inclui o nome do canal, a tentativa atual e o motivo
 * (CHANNEL_ERROR ou TIMED_OUT).
 */
export function useRealtimeInstabilityToast() {
  const errorCounts = useRef<Map<string, number>>(new Map());
  const toastShownRef = useRef<boolean>(false);

  useEffect(() => {
    const unsub = realtimeStatusEmitter.on((name: string, status: RealtimeStatus) => {
      const counts = errorCounts.current;

      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        const next = (counts.get(name) ?? 0) + 1;
        counts.set(name, next);

        if (next > THRESHOLD && !toastShownRef.current) {
          toastShownRef.current = true;
          toast.warning("Conexão instável", {
            id: TOAST_ID,
            description: `Reconectando ao canal "${name}" (tentativa ${next}, motivo: ${status}).`,
            duration: Infinity,
          });
        } else if (next > THRESHOLD && toastShownRef.current) {
          // Atualiza descrição com a tentativa mais recente
          toast.warning("Conexão instável", {
            id: TOAST_ID,
            description: `Reconectando ao canal "${name}" (tentativa ${next}, motivo: ${status}).`,
            duration: Infinity,
          });
        }
      } else if (status === "SUBSCRIBED") {
        counts.set(name, 0);
        // Se nenhum canal está mais com erros acumulados, dispensa o alerta
        const stillUnstable = Array.from(counts.values()).some((c) => c > THRESHOLD);
        if (!stillUnstable && toastShownRef.current) {
          toastShownRef.current = false;
          toast.dismiss(TOAST_ID);
          toast.success("Conexão restabelecida", {
            description: `Canal "${name}" reconectado com sucesso.`,
            duration: 3000,
          });
        }
      } else if (status === "CLOSED") {
        counts.delete(name);
      }
    });

    return () => {
      unsub();
    };
  }, []);
}
