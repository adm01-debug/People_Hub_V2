import { Fragment } from "react";
import { Target, MessageSquare, GraduationCap, PinOff, Pin } from "lucide-react";
import {
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from "@/components/ui/command";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SearchIndex } from "@/hooks/useGlobalSearchIndex";
import { usePinnedLimit } from "@/hooks/usePinnedLimit";
import { PinToggleButton } from "./PinToggleButton";
import { commandValues } from "./buildPinnableMap";
import type { PinnableItem } from "./types";

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function pinnedItemClass(pinned: boolean) {
  return pinned ? "bg-primary/5 border-l-2 border-l-primary pl-[6px]" : "";
}

function PinnedBadge() {
  return (
    <span
      aria-hidden="true"
      data-testid="pinned-badge"
      className="ml-2 inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary shrink-0"
    >
      <Pin className="h-2.5 w-2.5" />
      Fixado
    </span>
  );
}

interface ResultsSectionProps {
  data: SearchIndex | null;
  onSelect: (item: PinnableItem) => void;
  onTogglePin: (item: PinnableItem) => void;
  isPinned: (id: string, kind: PinnableItem["kind"]) => boolean;
  hasPrecedingSection: boolean;
  atLimit?: boolean;
  onManagePinned?: () => void;
  onViewPinned?: () => void;
}

export function ResultsSection({
  data,
  onSelect,
  onTogglePin,
  isPinned,
  hasPrecedingSection,
  atLimit = false,
  onManagePinned,
  onViewPinned,
}: ResultsSectionProps) {
  const { limit: pinnedLimit } = usePinnedLimit();
  if (!data) return null;

  const sections: React.ReactNode[] = [];

  if (data.profiles.length > 0) {
    sections.push(
      <CommandGroup key="profiles" heading="Colaboradores">
        {data.profiles.map((p) => {
          const item: PinnableItem = {
            id: p.id,
            kind: "profile",
            label: p.full_name,
            sublabel: p.job_title ?? undefined,
            path: `/feedback?to=${p.id}`,
          };
          const pinned = isPinned(item.id, item.kind);
          return (
            <CommandItem
              key={`profile-${p.id}`}
              value={`colaborador ${p.full_name} ${p.job_title ?? ""} ${p.department ?? ""}`}
              onSelect={() => onSelect(item)}
              className={cn(pinnedItemClass(pinned))}
            >
              <Avatar className="h-6 w-6">
                {p.avatar_url && <AvatarImage src={p.avatar_url} alt={p.full_name} />}
                <AvatarFallback className="text-[10px]">{initials(p.full_name)}</AvatarFallback>
              </Avatar>
              <div className="flex flex-col min-w-0 flex-1">
                <span className="flex items-center min-w-0">
                  <span className="truncate text-sm">{p.full_name}</span>
                  {pinned && <PinnedBadge />}
                </span>
                {p.job_title && (
                  <span className="truncate text-xs text-muted-foreground">{p.job_title}</span>
                )}
              </div>
              <PinToggleButton item={item} pinned={pinned} onToggle={onTogglePin} />
            </CommandItem>
          );
        })}
      </CommandGroup>,
    );
  }

  if (data.objectives.length > 0) {
    sections.push(
      <CommandGroup key="objectives" heading="Objetivos">
        {data.objectives.map((o) => {
          const item: PinnableItem = {
            id: o.id,
            kind: "objective",
            label: o.title,
            sublabel: `${o.period} · ${o.scope}`,
            path: `/metas?highlight=${o.id}`,
          };
          const pinned = isPinned(item.id, item.kind);
          return (
            <CommandItem
              key={`obj-${o.id}`}
              value={`objetivo ${o.title} ${o.period} ${o.scope}`}
              onSelect={() => onSelect(item)}
              className={cn(pinnedItemClass(pinned))}
            >
              <Target className="text-muted-foreground" />
              <div className="flex flex-col min-w-0 flex-1">
                <span className="flex items-center min-w-0">
                  <span className="truncate text-sm">{o.title}</span>
                  {pinned && <PinnedBadge />}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {o.period} · {o.scope}
                </span>
              </div>
              <PinToggleButton item={item} pinned={pinned} onToggle={onTogglePin} />
            </CommandItem>
          );
        })}
      </CommandGroup>,
    );
  }

  if (data.feedbacks.length > 0) {
    sections.push(
      <CommandGroup key="feedbacks" heading="Feedbacks">
        {data.feedbacks.map((f) => {
          const item: PinnableItem = {
            id: f.id,
            kind: "feedback",
            label: f.message,
            sublabel: `${f.from_name ?? "?"} → ${f.to_name ?? "?"} · ${f.type}`,
            path: `/feedback?id=${f.id}`,
          };
          const pinned = isPinned(item.id, item.kind);
          return (
            <CommandItem
              key={`fb-${f.id}`}
              value={`feedback ${f.message} ${f.from_name ?? ""} ${f.to_name ?? ""} ${f.type}`}
              onSelect={() => onSelect(item)}
              className={cn(pinnedItemClass(pinned))}
            >
              <MessageSquare className="text-muted-foreground" />
              <div className="flex flex-col min-w-0 flex-1">
                <span className="flex items-center min-w-0">
                  <span className="truncate text-sm">{f.message}</span>
                  {pinned && <PinnedBadge />}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {f.from_name ?? "?"} → {f.to_name ?? "?"} · {f.type}
                </span>
              </div>
              <PinToggleButton item={item} pinned={pinned} onToggle={onTogglePin} />
            </CommandItem>
          );
        })}
      </CommandGroup>,
    );
  }

  if (data.trainings.length > 0) {
    sections.push(
      <CommandGroup key="trainings" heading="Treinamentos">
        {data.trainings.map((t) => {
          const item: PinnableItem = {
            id: t.id,
            kind: "training",
            label: t.title,
            sublabel: `${t.type}${t.duration_minutes ? ` · ${t.duration_minutes}min` : ""}`,
            path: `/treinamentos?id=${t.id}`,
          };
          const pinned = isPinned(item.id, item.kind);
          return (
            <CommandItem
              key={`tr-${t.id}`}
              value={`treinamento ${t.title} ${t.type}`}
              onSelect={() => onSelect(item)}
              className={cn(pinnedItemClass(pinned))}
            >
              <GraduationCap className="text-muted-foreground" />
              <div className="flex flex-col min-w-0 flex-1">
                <span className="flex items-center min-w-0">
                  <span className="truncate text-sm">{t.title}</span>
                  {pinned && <PinnedBadge />}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {t.type}
                  {t.duration_minutes ? ` · ${t.duration_minutes}min` : ""}
                </span>
              </div>
              <PinToggleButton item={item} pinned={pinned} onToggle={onTogglePin} />
            </CommandItem>
          );
        })}
      </CommandGroup>,
    );
  }

  const hasResults = sections.length > 0;

  return (
    <>
      {atLimit && hasResults && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400"
        >
          <PinOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="flex-1 min-w-0">
            Limite de {pinnedLimit} fixados atingido — desafixe um item para fixar outros.
          </span>
          {onViewPinned && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-6 px-2 text-xs text-amber-700 hover:bg-amber-500/20 dark:text-amber-400"
              onClick={onViewPinned}
              aria-label="Ver itens fixados na busca"
            >
              Ver fixados
            </Button>
          )}
          {onManagePinned && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-6 px-2 text-xs border-amber-500/40 text-amber-700 hover:bg-amber-500/20 dark:text-amber-400"
              onClick={onManagePinned}
              aria-label="Abrir página de favoritos para gerenciar fixados"
            >
              Gerenciar
            </Button>
          )}
        </div>
      )}
      {sections.map((section, idx) => (
        <Fragment key={idx}>
          {(idx > 0 || hasPrecedingSection) && <CommandSeparator />}
          {section}
        </Fragment>
      ))}
    </>
  );
}
