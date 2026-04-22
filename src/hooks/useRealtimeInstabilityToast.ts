import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { realtimeStatusEmitter, forceReconnectAll, type RealtimeStatus } from "@/lib/realtime";

const TOAST_ID = "realtime-instability";
const THRESHOLD = 3;

/**
 * Mostra um toast quando algum canal realtime acumula mais de THRESHOLD erros
 * consecutivos (modo reconexão "amarelo"), e um toast de sucesso quando todos
 * os canais voltam ao estado conectado.
 *
 * O toast de alerta inclui o nome do canal, a tentativa atual, o motivo
 * (CHANNEL_ERROR ou TIMED_OUT) e um botão "Reconectar agora" que força a
 * reconexão imediata sem reload.
 */
export function useRealtimeInstabilityToast() {
  const errorCounts = useRef<Map<string, number>>(new Map());
  const toastShownRef = useRef<boolean>(false);

  useEffect(() => {
    const showToast = (channel: string, attempt: number, status: RealtimeStatus) => {
      toast.warning("Conexão instável", {
        id: TOAST_ID,
        description:
          `Após ${attempt} tentativas de reconexão (limite p/ alerta: ${THRESHOLD}), ` +
          `o canal "${channel}" continua falhando — último motivo: ${status}.`,
        duration: Infinity,
        action: {
          label: "Reconectar agora",
          onClick: () => {
            const n = forceReconnectAll();
            toast.dismiss(TOAST_ID);
            toastShownRef.current = false;
            errorCounts.current.clear();
            toast.info(
              n > 0
                ? `Reconexão forçada em ${n} canal${n > 1 ? "is" : ""}…`
                : "Nenhum canal ativo para reconectar.",
              { duration: 3000 },
            );
          },
        },
      });
    };

    const unsub = realtimeStatusEmitter.on((name: string, status: RealtimeStatus) => {
      const counts = errorCounts.current;

      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        const next = (counts.get(name) ?? 0) + 1;
        counts.set(name, next);

        if (next > THRESHOLD) {
          toastShownRef.current = true;
          showToast(name, next, status);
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
