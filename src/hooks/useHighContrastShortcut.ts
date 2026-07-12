import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useTheme } from "@/hooks/useThemeContext";
import { useAnnounce } from "@/hooks/useAnnounce";

/**
 * Element type guards
 * ─────────────────────────────────────────────────────────────────────────────
 */
function isEditableTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (el.isContentEditable) return true;
  // ARIA-based editable surfaces (e.g. rich-text editors that render a div)
  const role = el.getAttribute("role");
  if (role === "textbox" || role === "searchbox" || role === "combobox") return true;
  return false;
}

/**
 * Detects inputs/elements that have their own keyboard handlers and should
 * keep ownership of the keystroke even if Alt+Shift is pressed. These are
 * editor-like surfaces or elements explicitly opting out via data attribute.
 *
 * Opt-out via `data-shortcut-passthrough="false"` on any element in the
 * focused chain.
 */
function targetOwnsKeystroke(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const closest = el.closest<HTMLElement>(
    '[data-shortcut-passthrough="false"], [contenteditable="true"], [role="textbox"], [role="searchbox"], [role="combobox"], [role="dialog"][aria-modal="true"]',
  );
  return !!closest;
}

/**
 * useHighContrastShortcut — global Alt+Shift+H shortcut to toggle high contrast.
 *
 * Ignored when:
 *  - target is an editable field (input/textarea/select/contenteditable/ARIA textbox)
 *  - the user is mid-IME composition (Chinese/Japanese/Korean input, dead keys)
 *  - the focused element opts out via `data-shortcut-passthrough="false"`
 *  - focus is inside a modal dialog (`role="dialog" aria-modal="true"`)
 *  - the event was already handled (`defaultPrevented`) by another handler
 *  - the keystroke was synthesized by an IME (`isComposing` / keyCode 229)
 *
 * Announces via LiveAnnouncer (assertive) + visual toast.
 */
export function useHighContrastShortcut() {
  const { highContrast, toggleHighContrast } = useTheme();
  const announce = useAnnounce();

  // Track IME composition globally — composition events fire on the active
  // editable element, but the user may release Alt+Shift+H while composition
  // is still active on a sibling field. A ref avoids stale closures.
  const composingRef = useRef(false);

  useEffect(() => {
    const onCompositionStart = () => {
      composingRef.current = true;
    };
    const onCompositionEnd = () => {
      composingRef.current = false;
    };
    window.addEventListener("compositionstart", onCompositionStart, true);
    window.addEventListener("compositionend", onCompositionEnd, true);
    return () => {
      window.removeEventListener("compositionstart", onCompositionStart, true);
      window.removeEventListener("compositionend", onCompositionEnd, true);
    };
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Modifier guard: must be exactly Alt+Shift+H (no Ctrl/Meta).
      if (!(e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === "KeyH")) {
        return;
      }

      // Another handler already consumed this event — respect it.
      if (e.defaultPrevented) return;

      // IME composition guards:
      //  - `isComposing` is the standard signal (Chrome/Firefox/Safari)
      //  - `keyCode === 229` is the legacy fallback for IME-emitted keys
      //  - composingRef catches the window between compositionstart/end
      if (e.isComposing || e.keyCode === 229 || composingRef.current) return;

      // Editable surfaces and elements that own the keystroke.
      if (isEditableTarget(e.target)) return;
      if (targetOwnsKeystroke(e.target)) return;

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
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [highContrast, toggleHighContrast, announce]);
}
