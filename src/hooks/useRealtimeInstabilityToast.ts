import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { realtimeStatusEmitter, forceReconnectAll, type RealtimeStatus } from "@/lib/realtime";

const TOAST_ID = "realtime-instability";
const THRESHOLD = 3;
/** Janela mínima entre toasts de instabilidade (10 minutos). */
const MIN_TOAST_INTERVAL_MS = 10 * 60 * 1000;

/**
 * Mostra um toast quando algum canal realtime acumula mais de THRESHOLD erros
 * consecutivos (modo reconexão "amarelo"), e um toast de sucesso quando todos
 * os canais voltam ao estado conectado.
 *
 * Throttling: para evitar spam, no máximo 1 toast inicial a cada
 * {@link MIN_TOAST_INTERVAL_MS} (10 minutos). Atualizações in-place do toast
 * já visível continuam permitidas (mesmo `id`); apenas a primeira exibição
 * respeita a janela. Um SUBSCRIBED com sucesso ou clique em "Reconectar agora"
 * reseta a janela imediatamente.
 *
 * O toast de alerta inclui o nome do canal, a tentativa atual, o motivo
 * (CHANNEL_ERROR ou TIMED_OUT) e um botão "Reconectar agora" que força a
 * reconexão imediata sem reload.
 */
export function useRealtimeInstabilityToast() {
  const errorCounts = useRef<Map<string, number>>(new Map());
  const toastShownRef = useRef<boolean>(false);
  /** Timestamp do último toast inicial mostrado (para throttle de 10min). */
  const lastToastAtRef = useRef<number>(0);
  /** Quantos alertas foram suprimidos pelo throttle desde o último toast. */
  const suppressedRef = useRef<number>(0);

  useEffect(() => {
    const showToast = (
      channel: string,
      attempt: number,
      status: RealtimeStatus,
      isUpdate: boolean,
    ) => {
      const suppressedNote =
        suppressedRef.current > 0 && !isUpdate
          ? ` (${suppressedRef.current} alerta${suppressedRef.current > 1 ? "s" : ""} suprimido${suppressedRef.current > 1 ? "s" : ""} nos últimos 10 min)`
          : "";

      toast.warning("Conexão instável", {
        id: TOAST_ID,
        description:
          `Após ${attempt} tentativas de reconexão (limite p/ alerta: ${THRESHOLD}), ` +
          `o canal "${channel}" continua falhando — último motivo: ${status}.${suppressedNote} ` +
          `Como resolver: /ajuda/realtime`,
        duration: Infinity,
        cancel: {
          label: "Ajuda",
          onClick: () => {
            toast.dismiss(TOAST_ID);
            toastShownRef.current = false;
            // Navegação simples sem acoplar react-router ao hook.
            window.location.assign("/ajuda/realtime");
          },
        },
        action: {
          label: "Reconectar agora",
          onClick: () => {
            const n = forceReconnectAll();
            toast.dismiss(TOAST_ID);
            toastShownRef.current = false;
            errorCounts.current.clear();
            // Reset da janela: usuário interagiu, próximo incidente pode alertar.
            lastToastAtRef.current = 0;
            suppressedRef.current = 0;
            toast.info(
              n > 0
                ? `Reconexão forçada em ${n} canal${n > 1 ? "is" : ""}…`
                : "Nenhum canal ativo para reconectar.",
              { duration: 3000 },
            );
          },
        },
      });

      if (!isUpdate) {
        lastToastAtRef.current = Date.now();
        suppressedRef.current = 0;
      }
    };

    const unsub = realtimeStatusEmitter.on((name: string, status: RealtimeStatus) => {
      const counts = errorCounts.current;

      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        const next = (counts.get(name) ?? 0) + 1;
        counts.set(name, next);

        if (next > THRESHOLD) {
          const now = Date.now();
          const sinceLast = now - lastToastAtRef.current;
          if (toastShownRef.current) {
            // Toast já visível: atualiza in-place (sempre permitido).
            showToast(name, next, status, /* isUpdate */ true);
          } else if (sinceLast >= MIN_TOAST_INTERVAL_MS) {
            // Janela respeitada: mostra novo toast inicial.
            toastShownRef.current = true;
            showToast(name, next, status, /* isUpdate */ false);
          } else {
            // Throttle ativo: silencia mas registra para citar depois.
            suppressedRef.current += 1;
          }
        }
      } else if (status === "SUBSCRIBED") {
        counts.set(name, 0);
        const stillUnstable = Array.from(counts.values()).some((c) => c > THRESHOLD);
        if (!stillUnstable && toastShownRef.current) {
          toastShownRef.current = false;
          toast.dismiss(TOAST_ID);
          toast.success("Conexão restabelecida", {
            description: `Canal "${name}" reconectado com sucesso.`,
            duration: 3000,
          });
          // Reset da janela: voltou ao normal, próximo incidente pode alertar.
          lastToastAtRef.current = 0;
          suppressedRef.current = 0;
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
