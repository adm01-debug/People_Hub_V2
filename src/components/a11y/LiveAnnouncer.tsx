import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LiveAnnouncerContext, type AnnouncePriority } from "./live-announcer-context";

/**
 * LiveAnnouncer — global aria-live regions for screen-reader announcements.
 *
 * Renders two portaled live regions on `document.body` so they live outside
 * any local status/skeleton trees that could compete for the same channel:
 *
 *   - <div role="status" aria-live="polite">     ← non-urgent messages
 *   - <div role="alert"  aria-live="assertive">  ← errors and confirmations
 *
 * Messages stay mounted for ~3s to give slower readers (NVDA/JAWS) time to
 * finish processing before the node is cleared.
 *
 * ── Public contract (consumed via hooks in `@/hooks/useAnnounce`) ──────────
 *
 *   announce(msg, priority?)        // priority defaults to "polite"
 *   announceError(msg)              // assertive, NO delay
 *   announceSuccess(msg, delayMs?)  // assertive, delayMs defaults to 120
 *
 * ── Why the 120ms delay on success? ────────────────────────────────────────
 *
 * Mutation handlers usually fire a Sonner toast in the same React commit as
 * the announce call. Some screen readers (NVDA) collapse rapid DOM mutations
 * into the same node and skip the live-region update. The 120ms gap plus the
 * internal `requestAnimationFrame` inside `announce()` guarantees the
 * assistive tech sees a fresh event.
 *
 * Pass `delayMs: 0` to opt out (tests, non-mutation flows, or when no toast
 * follows the success).
 *
 * ── Delay rules per event type (project convention) ────────────────────────
 *
 *   Error / failed action ............ 0ms   (announceError)
 *   Mutation success ................. 120ms (announceSuccess default)
 *   Generic polite info .............. 0ms   (announce, "polite")
 *   Generic assertive info ........... 0ms   (announce, "assertive")
 *   Heavy UI commit before announce .. >120ms via `announceSuccess(msg, N)`
 *
 * See `docs/a11y-assertive-announces.md` for the full mutation pattern.
 */
export function LiveAnnouncer({ children }: { children: ReactNode }) {
  const [politeMsg, setPoliteMsg] = useState("");
  const [assertiveMsg, setAssertiveMsg] = useState("");
  const politeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const assertiveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const successTimers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  const announce = useCallback((message: string, priority: AnnouncePriority = "polite") => {
    if (!message) return;
    if (priority === "assertive") {
      setAssertiveMsg("");
      if (assertiveTimer.current) clearTimeout(assertiveTimer.current);
      requestAnimationFrame(() => setAssertiveMsg(message));
      assertiveTimer.current = setTimeout(() => setAssertiveMsg(""), 3000);
    } else {
      setPoliteMsg("");
      if (politeTimer.current) clearTimeout(politeTimer.current);
      requestAnimationFrame(() => setPoliteMsg(message));
      politeTimer.current = setTimeout(() => setPoliteMsg(""), 3000);
    }
  }, []);

  useEffect(() => {
    const pending = successTimers.current;
    return () => {
      if (politeTimer.current) clearTimeout(politeTimer.current);
      if (assertiveTimer.current) clearTimeout(assertiveTimer.current);
      pending.forEach((timer) => clearTimeout(timer));
      pending.clear();
    };
  }, []);

  const announceError = useCallback(
    (message: string, priority: AnnouncePriority = "assertive") => {
      announce(message, priority);
    },
    [announce],
  );

  const announceSuccess = useCallback(
    (message: string, delayMs: number = 120) => {
      const ms = Math.max(0, delayMs);
      if (ms === 0) {
        announce(message, "assertive");
        return;
      }
      const timer = setTimeout(() => {
        successTimers.current.delete(timer);
        announce(message, "assertive");
      }, ms);
      successTimers.current.add(timer);
    },
    [announce],
  );

  const value = useMemo(
    () => ({ announce, announceError, announceSuccess }),
    [announce, announceError, announceSuccess],
  );

  return (
    <LiveAnnouncerContext.Provider value={value}>
      {children}
      {typeof document !== "undefined" &&
        createPortal(
          <>
            <div
              role="status"
              aria-live="polite"
              aria-atomic="true"
              aria-relevant="additions text"
              className="sr-only"
            >
              {politeMsg}
            </div>
            <div
              role="alert"
              aria-live="assertive"
              aria-atomic="true"
              aria-relevant="additions text"
              className="sr-only"
            >
              {assertiveMsg}
            </div>
          </>,
          document.body,
        )}
    </LiveAnnouncerContext.Provider>
  );
}
