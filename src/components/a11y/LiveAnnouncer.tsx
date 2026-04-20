import { ReactNode, forwardRef, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LiveAnnouncerContext, type AnnouncePriority } from "./live-announcer-context";

/**
 * LiveAnnouncer — global aria-live regions for screen reader announcements.
 * Renders two visually-hidden regions (polite + assertive). Messages are
 * cleared after a short delay so that re-announcing the same string works.
 *
 * Wrapped in forwardRef to silence "Function components cannot be given refs"
 * warnings emitted when React wrappers higher in the tree (TooltipProvider,
 * MotionConfig, Radix Slot paths) attempt to forward refs through. The ref
 * itself is discarded — same pattern as recharts-fixes.tsx.
 */
export const LiveAnnouncer = forwardRef<HTMLDivElement, { children: ReactNode }>(
  function LiveAnnouncer({ children }, _ref) {
  const [politeMsg, setPoliteMsg] = useState("");
  const [assertiveMsg, setAssertiveMsg] = useState("");
  const politeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const assertiveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const announce = useCallback((message: string, priority: AnnouncePriority = "polite") => {
    if (!message) return;
    if (priority === "assertive") {
      setAssertiveMsg("");
      if (assertiveTimer.current) clearTimeout(assertiveTimer.current);
      // next tick → toggle empty→text forces SR to speak even if same text
      requestAnimationFrame(() => setAssertiveMsg(message));
      assertiveTimer.current = setTimeout(() => setAssertiveMsg(""), 1000);
    } else {
      setPoliteMsg("");
      if (politeTimer.current) clearTimeout(politeTimer.current);
      requestAnimationFrame(() => setPoliteMsg(message));
      politeTimer.current = setTimeout(() => setPoliteMsg(""), 1000);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (politeTimer.current) clearTimeout(politeTimer.current);
      if (assertiveTimer.current) clearTimeout(assertiveTimer.current);
    };
  }, []);

  const value = useMemo(() => ({ announce }), [announce]);

  return (
    <LiveAnnouncerContext.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {politeMsg}
      </div>
      <div role="alert" aria-live="assertive" aria-atomic="true" className="sr-only">
        {assertiveMsg}
      </div>
    </LiveAnnouncerContext.Provider>
  );
  },
);
LiveAnnouncer.displayName = "LiveAnnouncer";
