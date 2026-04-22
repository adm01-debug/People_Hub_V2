import { cn } from "@/lib/utils";
import { AgendaItem } from "./AgendaItem";
import type { AgendaItem as AgendaItemType } from "@/hooks/useAgenda";

interface AgendaGroupProps {
  label: string;
  sublabel?: string;
  items: AgendaItemType[];
  /** Visual emphasis for the overdue bucket. */
  tone?: "default" | "destructive";
}

export function AgendaGroup({ label, sublabel, items, tone = "default" }: AgendaGroupProps) {
  if (items.length === 0) return null;
  return (
    <section className="space-y-2" aria-label={label}>
      <header className="flex items-baseline gap-2">
        <h3
          className={cn(
            "text-xs font-semibold uppercase tracking-wider",
            tone === "destructive" ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {label}
        </h3>
        {sublabel && (
          <span className="text-xs text-muted-foreground">{sublabel}</span>
        )}
        <span className="text-xs text-muted-foreground ml-auto">
          {items.length} {items.length === 1 ? "item" : "itens"}
        </span>
      </header>
      <div className="space-y-2">
        {items.map((item) => (
          <AgendaItem key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
