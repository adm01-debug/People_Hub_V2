import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandInput,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { useGlobalSearchIndex } from "@/hooks/useGlobalSearchIndex";
import { useRecentSearches, type RecentItem } from "@/hooks/useRecentSearches";
import { usePinnedSearches } from "@/hooks/usePinnedSearches";
import { PinnedSection } from "./global-search/PinnedSection";
import { RecentsSection } from "./global-search/RecentsSection";
import { QuickCommandsList } from "./global-search/QuickCommandsList";
import { ResultsSection } from "./global-search/ResultsSection";
import type { PinnableItem } from "./global-search/types";

function getShortcutLabel() {
  if (typeof navigator === "undefined") return "Ctrl K";
  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform);
  return isMac ? "⌘K" : "Ctrl K";
}

function getShortcutDLabel() {
  if (typeof navigator === "undefined") return "Ctrl D";
  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform);
  return isMac ? "⌘D" : "Ctrl D";
}

function getShortcutPLabel() {
  if (typeof navigator === "undefined") return "Alt P";
  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform);
  return isMac ? "⌥P" : "Alt P";
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { data, loading } = useGlobalSearchIndex(open);
  const { items: recentItems, add: addRecent, clear: clearRecent } = useRecentSearches();
  const { items: pinnedItems, pin, unpin, isPinned, reorder } = usePinnedSearches();
  const shortcut = useMemo(getShortcutLabel, []);
  const shortcutD = useMemo(getShortcutDLabel, []);
  const shortcutP = useMemo(getShortcutPLabel, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<{ query?: string }>).detail;
      if (detail?.query) setQuery(detail.query);
      setOpen(true);
    };
    window.addEventListener("hr:open-global-search", onOpen);
    return () => window.removeEventListener("hr:open-global-search", onOpen);
  }, []);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const go = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  const recordAndGo = (item: PinnableItem) => {
    addRecent(item);
    go(item.path);
  };

  const togglePinItem = (item: PinnableItem) => {
    if (isPinned(item.id, item.kind)) {
      unpin(item.id, item.kind);
    } else {
      pin(item);
    }
  };

  const pinnableMap = useMemo(() => {
    const map = new Map<string, PinnableItem>();
    const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
    const add = (value: string, item: PinnableItem) => {
      map.set(normalize(value), item);
    };
    pinnedItems.forEach((it) =>
      add(`fixado ${it.label} ${it.sublabel ?? ""}`, {
        id: it.id,
        kind: it.kind,
        label: it.label,
        sublabel: it.sublabel,
        path: it.path,
      }),
    );
    if (data) {
      data.profiles.forEach((p) =>
        add(`colaborador ${p.full_name} ${p.job_title ?? ""} ${p.department ?? ""}`, {
          id: p.id,
          kind: "profile",
          label: p.full_name,
          sublabel: p.job_title ?? undefined,
          path: `/feedback?to=${p.id}`,
        }),
      );
      data.objectives.forEach((o) =>
        add(`objetivo ${o.title} ${o.period} ${o.scope}`, {
          id: o.id,
          kind: "objective",
          label: o.title,
          sublabel: `${o.period} · ${o.scope}`,
          path: `/metas?highlight=${o.id}`,
        }),
      );
      data.feedbacks.forEach((f) =>
        add(`feedback ${f.message} ${f.from_name ?? ""} ${f.to_name ?? ""} ${f.type}`, {
          id: f.id,
          kind: "feedback",
          label: f.message,
          sublabel: `${f.from_name ?? "?"} → ${f.to_name ?? "?"} · ${f.type}`,
          path: `/feedback?id=${f.id}`,
        }),
      );
      data.trainings.forEach((t) =>
        add(`treinamento ${t.title} ${t.type}`, {
          id: t.id,
          kind: "training",
          label: t.title,
          sublabel: `${t.type}${t.duration_minutes ? ` · ${t.duration_minutes}min` : ""}`,
          path: `/treinamentos?id=${t.id}`,
        }),
      );
    }
    return map;
  }, [pinnedItems, data]);

  // Cmd/Ctrl+D toggles pin on the currently selected cmdk item
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const isCmdD = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d";
      const isAltP = e.altKey && e.key.toLowerCase() === "p";
      if (!isCmdD && !isAltP) return;
      const selected = document.querySelector<HTMLElement>('[cmdk-item][data-selected="true"]');
      if (!selected) return;
      const value = selected.getAttribute("data-value");
      if (!value) return;
      const normalized = value.toLowerCase().replace(/\s+/g, " ").trim();
      const item = pinnableMap.get(normalized);
      if (!item) return;
      e.preventDefault();
      togglePinItem(item);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pinnableMap]);

  const trimmed = query.trimStart();
  const isCommandMode = trimmed.startsWith(">");
  const isEmptyQuery = query.trim() === "";
  const filteredRecents = recentItems.filter((it) => !isPinned(it.id, it.kind));
  const showPinned = !isCommandMode && isEmptyQuery && pinnedItems.length > 0;
  const showRecents = !isCommandMode && isEmptyQuery && filteredRecents.length > 0;

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="h-9 w-9 sm:w-64 md:w-80 justify-start gap-2 px-2 sm:px-3 text-muted-foreground"
        aria-label="Abrir busca global"
      >
        <Search className="h-4 w-4 shrink-0" />
        <span className="hidden sm:inline truncate text-sm">Buscar...</span>
        <kbd className="ml-auto hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
          {shortcut}
        </kbd>
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder={
            isCommandMode
              ? "Digite o comando..."
              : "Buscar colaboradores, objetivos, feedbacks, treinamentos..."
          }
        />
        <CommandList>
          <CommandEmpty>
            {isCommandMode
              ? "Nenhum comando encontrado."
              : loading
              ? "Carregando..."
              : isEmptyQuery
              ? "Comece a digitar ou use '>' para comandos."
              : "Nenhum resultado encontrado."}
          </CommandEmpty>

          {isCommandMode ? (
            <QuickCommandsList onSelect={recordAndGo} />
          ) : (
            <>
              {showPinned && (
                <PinnedSection
                  items={pinnedItems}
                  onSelect={recordAndGo}
                  onTogglePin={togglePinItem}
                  onReorder={reorder}
                />
              )}
              {showRecents && (
                <>
                  {showPinned && <CommandSeparator />}
                  <RecentsSection
                    items={filteredRecents}
                    onSelect={go}
                    onTogglePin={togglePinItem}
                    isPinned={isPinned}
                    onClear={clearRecent}
                  />
                </>
              )}
              <ResultsSection
                data={data}
                onSelect={recordAndGo}
                onTogglePin={togglePinItem}
                isPinned={isPinned}
                hasPrecedingSection={showPinned || showRecents}
              />
            </>
          )}
        </CommandList>
        <div className="flex items-center justify-between border-t px-3 py-2 text-[11px] text-muted-foreground">
          <span>
            {isCommandMode
              ? "↑↓ navegar · ↵ executar · esc fechar"
              : `Dica: digite '>' para comandos · ↑↓ navegar · ↵ abrir · ${shortcutD}/${shortcutP} fixar`}
          </span>
          <span className="hidden sm:inline">Atalho: {shortcut}</span>
        </div>
      </CommandDialog>
    </>
  );
}
// Re-export for backward compatibility if any test referenced via path
export type { RecentItem };
