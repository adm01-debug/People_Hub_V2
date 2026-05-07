import { Clock, Trash2 } from "lucide-react";
import { CommandGroup, CommandItem } from "@/components/ui/command";
import type { RecentItem } from "@/hooks/useRecentSearches";
import { recentIconFor } from "./icons";
import { commandValues } from "./buildPinnableMap";
import { PinToggleButton } from "./PinToggleButton";
import type { PinnableItem } from "./types";

interface RecentsSectionProps {
  items: RecentItem[];
  onSelect: (path: string) => void;
  onTogglePin: (item: PinnableItem) => void;
  isPinned: (id: string, kind: PinnableItem["kind"]) => boolean;
  onClear: () => void;
}

export function RecentsSection({ items, onSelect, onTogglePin, isPinned, onClear }: RecentsSectionProps) {
  if (items.length === 0) return null;
  return (
    <CommandGroup heading="Recentes">
      {items.map((it) => {
        const Icon = recentIconFor(it.kind);
        const item: PinnableItem = {
          id: it.id,
          kind: it.kind,
          label: it.label,
          sublabel: it.sublabel,
          path: it.path,
        };
        return (
          <CommandItem
            key={`recent-${it.kind}-${it.id}`}
            value={commandValues.recent(it.label, it.sublabel)}
            onSelect={() => onSelect(it.path)}
          >
            <Icon className="text-muted-foreground" />
            <div className="flex flex-col min-w-0">
              <span className="truncate text-sm">{it.label}</span>
              {it.sublabel && (
                <span className="truncate text-xs text-muted-foreground">{it.sublabel}</span>
              )}
            </div>
            <Clock className="ml-auto h-3 w-3 text-muted-foreground/60" />
            <PinToggleButton item={item} pinned={isPinned(item.id, item.kind)} onToggle={onTogglePin} />
          </CommandItem>
        );
      })}
      <CommandItem
        value="limpar histórico recentes clear"
        onSelect={() => onClear()}
        className="text-muted-foreground"
      >
        <Trash2 className="text-muted-foreground" />
        <span className="text-xs">Limpar histórico</span>
      </CommandItem>
    </CommandGroup>
  );
}
