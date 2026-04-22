import { useEffect } from "react";
import { toast } from "sonner";
import { useTheme } from "@/hooks/useTheme";
import { useAnnounce } from "@/hooks/useAnnounce";

function isEditableTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (el.isContentEditable) return true;
  return false;
}

/**
 * useHighContrastShortcut — global Alt+Shift+H shortcut to toggle high contrast.
 * Ignored while typing in editable fields. Announces via LiveAnnouncer + toast.
 */
export function useHighContrastShortcut() {
  const { highContrast, toggleHighContrast } = useTheme();
  const announce = useAnnounce();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === "KeyH") {
        if (isEditableTarget(e.target)) return;
        e.preventDefault();
        toggleHighContrast();
        const next = !highContrast;
        const msg = `Alto contraste ${next ? "ativado" : "desativado"}`;
        // Announce via aria-live (single source of truth for screen readers).
        // The toast is a visual confirmation only — its own aria-live is
        // disabled below to prevent duplicate announcements.
        announce(msg, "assertive");
        toast.success(msg, {
          description: "Atalho: Alt+Shift+H",
          // Silence the toast for assistive tech — LiveAnnouncer already spoke.
          ariaProps: { role: "status", "aria-live": "off" },
        });
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [highContrast, toggleHighContrast, announce]);
}
