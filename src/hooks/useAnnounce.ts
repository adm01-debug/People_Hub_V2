import { useContext } from "react";
import { LiveAnnouncerContext, type AnnounceFn } from "@/components/a11y/live-announcer-context";

const noop: AnnounceFn = () => {};

/**
 * useAnnounce — returns a function to announce messages to screen readers.
 * Safe outside <LiveAnnouncer/> (returns a no-op).
 */
export function useAnnounce(): AnnounceFn {
  const ctx = useContext(LiveAnnouncerContext);
  return ctx?.announce ?? noop;
}
