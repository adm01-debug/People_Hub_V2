/**
 * Marcador "mutação pendente" para o singleton de favoritos.
 *
 * Gravado em `localStorage` sempre que `schedulePush` é chamado e limpo quando
 * o servidor confirma `synced`. Permite que outras abas (ou o próprio reload
 * inicial) detectem que existem mudanças locais ainda não pushed e evitem
 * sobrescrever via fetch inicial.
 *
 * Mantido como chave separada do envelope dos favoritos por dois motivos:
 *  - Evita reescrever a lista inteira só para marcar pendência.
 *  - Sobrevive a falhas de parse do envelope principal (defesa em profundidade).
 */
import { buildStorageKey } from "@/lib/storage-keys";

const KEY = buildStorageKey("pinnedSearchesPending");

export function setPendingMarker(ts: number = Date.now()): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, String(ts));
  } catch {
    // ignore
  }
}

export function clearPendingMarker(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

export function getPendingMarker(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

export const PENDING_MARKER_KEY = KEY;
