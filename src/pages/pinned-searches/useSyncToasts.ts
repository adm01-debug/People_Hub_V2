import { useEffect, useRef } from "react";
import { toast } from "sonner";
import type { useAnnounce } from "@/hooks/useAnnounce";
import type { usePinnedSearchesSyncStatus } from "@/hooks/usePinnedSearches";

type Announce = ReturnType<typeof useAnnounce>;
type SyncState = ReturnType<typeof usePinnedSearchesSyncStatus>;

/**
 * Encapsula a política de toasts + anúncios ARIA para transições de sync.
 * - Suprime o toast inicial (F5 hydrata "syncing"→"synced" sem intervenção do usuário);
 * - Ignora mutações locais e o estado transitório `syncing`;
 * - Throttle de 1 toast/segundo para evitar poluição visual em bursts.
 */
export function useSyncToasts(sync: SyncState, announce: Announce) {
  const hasMountedRef = useRef(false);
  const lastToastAtRef = useRef(0);
  const lastTickRef = useRef(sync.tick);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      lastTickRef.current = sync.tick;
      return;
    }
    if (sync.tick === lastTickRef.current) return;
    lastTickRef.current = sync.tick;

    if (sync.lastSyncSource === "local") return;
    if (sync.status === "syncing") return;

    const now = Date.now();
    if (now - lastToastAtRef.current < 1000) return;
    lastToastAtRef.current = now;

    if (sync.status === "error") {
      toast.error("Erro ao salvar favoritos", {
        description: "Não foi possível persistir localmente.",
        action: { label: "Tentar novamente", onClick: () => sync.retry() },
      });
      announce("Erro ao sincronizar favoritos", "assertive");
      return;
    }

    if (sync.status === "synced") {
      const messages: Record<string, string> = {
        "storage-event": "Favoritos atualizados em outra aba",
        visibility: "Favoritos atualizados",
        poll: "Favoritos sincronizados",
      };
      const msg = messages[sync.lastSyncSource ?? ""] ?? "Favoritos atualizados";
      toast(msg);
      announce(msg);
    }
  }, [sync, announce]);
}
