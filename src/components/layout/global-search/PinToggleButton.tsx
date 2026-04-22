import { Pin, PinOff } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PinnableItem } from "./types";

interface PinToggleButtonProps {
  item: PinnableItem;
  pinned: boolean;
  onToggle: (item: PinnableItem) => void;
}

export function PinToggleButton({ item, pinned, onToggle }: PinToggleButtonProps) {
  const Icon = pinned ? PinOff : Pin;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        // Capture caret/selection BEFORE the toggle, so we can restore it after refocus.
        const inputBefore = document.querySelector<HTMLInputElement>("[cmdk-input]");
        const savedStart = inputBefore?.selectionStart ?? null;
        const savedEnd = inputBefore?.selectionEnd ?? null;
        const savedDir = (inputBefore?.selectionDirection ?? "none") as "forward" | "backward" | "none";
        const savedValue = inputBefore?.value ?? null;
        onToggle(item);
        requestAnimationFrame(() => {
          const input = document.querySelector<HTMLInputElement>("[cmdk-input]");
          if (!input) return;
          input.focus();
          // Only restore selection if the value is unchanged (toggle doesn't alter the input).
          if (savedValue !== null && input.value === savedValue && savedStart !== null && savedEnd !== null) {
            try {
              input.setSelectionRange(savedStart, savedEnd, savedDir);
            } catch {
              // Some input types don't support setSelectionRange — safe to ignore.
            }
          }
        });
      }}
      onMouseDown={(e) => e.preventDefault()}
      className={cn(
        "ml-auto inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground/60",
        "hover:bg-muted hover:text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring",
        pinned && "text-primary",
      )}
      aria-label={pinned ? "Desafixar do Cmd+K" : "Fixar no Cmd+K"}
      title={pinned ? "Desafixar do Cmd+K" : "Fixar no Cmd+K"}
      aria-pressed={pinned}
      data-pin-toggle="true"
    >
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}
