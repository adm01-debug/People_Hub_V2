import { useContext } from "react";
import {
  LiveAnnouncerContext,
  type AnnounceFn,
  type AnnounceErrorFn,
  type AnnounceSuccessFn,
} from "@/components/a11y/live-announcer-context";

const noop: AnnounceFn = () => {};
const noopError: AnnounceErrorFn = () => {};
const noopSuccess: AnnounceSuccessFn = () => {};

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

/**
 * useAnnounceSuccess — assertive announcement helper for success callbacks
 * after a mutation. Encapsulates the 120ms delay used to let toast/UI settle
 * before the screen reader emits the announcement.
 * Safe outside <LiveAnnouncer/> (returns a no-op).
 */
export function useAnnounceSuccess(): AnnounceSuccessFn {
  const ctx = useContext(LiveAnnouncerContext);
  return ctx?.announceSuccess ?? noopSuccess;
}
