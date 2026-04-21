import { useContext } from "react";
import {
  LiveAnnouncerContext,
  type AnnounceFn,
  type AnnounceErrorFn,
} from "@/components/a11y/live-announcer-context";

const noop: AnnounceFn = () => {};
const noopError: AnnounceErrorFn = () => {};

/**
 * useAnnounce — returns a function to announce messages to screen readers.
 * Safe outside <LiveAnnouncer/> (returns a no-op).
 */
export function useAnnounce(): AnnounceFn {
  const ctx = useContext(LiveAnnouncerContext);
  return ctx?.announce ?? noop;
}

/**
 * useAnnounceError — assertive announcement helper for error callbacks.
 * Defaults priority to "assertive" so error paths can call
 * `announceError("Erro ao salvar")` without repeating the priority arg.
 * Safe outside <LiveAnnouncer/> (returns a no-op).
 */
export function useAnnounceError(): AnnounceErrorFn {
  const ctx = useContext(LiveAnnouncerContext);
  return ctx?.announceError ?? noopError;
}
