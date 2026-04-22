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
        onToggle(item);
        requestAnimationFrame(() => {
          const input = document.querySelector<HTMLInputElement>("[cmdk-input]");
          input?.focus();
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
    >
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}
