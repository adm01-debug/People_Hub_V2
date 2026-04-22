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
        // LiveAnnouncer is the single source of truth for screen readers
        // (assertive). The toast is a *visual* confirmation only — we delay
        // it slightly so SR finishes the live-region announcement first and
        // does not read the toast text on top of it.
        announce(msg, "assertive");
        setTimeout(() => {
          toast.success(msg, { description: "Atalho: Alt+Shift+H" });
        }, 250);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [highContrast, toggleHighContrast, announce]);
}
