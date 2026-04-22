import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LiveAnnouncerContext, type AnnouncePriority } from "./live-announcer-context";

/**
 * LiveAnnouncer — global aria-live regions for screen reader announcements.
 * Regions are portaled to document.body so they live outside any local
 * status/skeleton trees that could compete for the same live channel.
 * Messages stay in the DOM for ~3s to give slower readers (NVDA/JAWS) time
 * to finish processing before the node is cleared.
 */
export function LiveAnnouncer({ children }: { children: ReactNode }) {
  const [politeMsg, setPoliteMsg] = useState("");
  const [assertiveMsg, setAssertiveMsg] = useState("");
  const politeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const assertiveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    return () => {
      if (politeTimer.current) clearTimeout(politeTimer.current);
      if (assertiveTimer.current) clearTimeout(assertiveTimer.current);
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
      setTimeout(() => announce(message, "assertive"), ms);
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
