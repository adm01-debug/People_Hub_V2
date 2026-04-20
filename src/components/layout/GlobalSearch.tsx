import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  User,
  Target,
  MessageSquare,
  GraduationCap,
  Plus,
  CalendarPlus,
  Sparkles,
  ClipboardList,
  BookPlus,
  Clock,
  Trash2,
  Pin,
  PinOff,
  Star,
  Zap,
  GripVertical,
} from "lucide-react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { useGlobalSearchIndex } from "@/hooks/useGlobalSearchIndex";
import { useRecentSearches, type RecentItem, type RecentKind } from "@/hooks/useRecentSearches";
import { usePinnedSearches } from "@/hooks/usePinnedSearches";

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

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

type QuickCommand = {
  id: string;
  label: string;
  description: string;
  icon: typeof Plus;
  path: string;
  keywords: string;
};

const QUICK_COMMANDS: QuickCommand[] = [
  {
    id: "new-feedback",
    label: "Criar feedback",
    description: "Envie um novo feedback",
    icon: MessageSquare,
    path: "/feedback?action=new",
    keywords: "feedback novo criar enviar elogio construtivo",
  },
  {
    id: "new-objective",
    label: "Criar objetivo",
    description: "Defina um novo OKR",
    icon: Target,
    path: "/metas?action=new",
    keywords: "objetivo meta okr novo criar",
  },
  {
    id: "new-1on1",
    label: "Agendar 1:1",
    description: "Marque uma reunião com seu liderado",
    icon: CalendarPlus,
    path: "/one-on-one?action=new",
    keywords: "1:1 one on one reunião agendar marcar",
  },
  {
    id: "new-pdi",
    label: "Novo PDI",
    description: "Plano de Desenvolvimento Individual",
    icon: Sparkles,
    path: "/pdi?action=new",
    keywords: "pdi plano desenvolvimento individual novo",
  },
  {
    id: "new-training",
    label: "Registrar treinamento",
    description: "Adicione um curso ao catálogo",
    icon: BookPlus,
    path: "/treinamentos?action=new",
    keywords: "treinamento curso trilha workshop novo registrar",
  },
  {
    id: "new-survey",
    label: "Nova pesquisa de clima",
    description: "Crie um rascunho de pesquisa",
    icon: ClipboardList,
    path: "/clima?action=new",
    keywords: "clima pesquisa survey enps novo criar",
  },
];

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { data, loading } = useGlobalSearchIndex(open);
  const { items: recentItems, add: addRecent, clear: clearRecent } = useRecentSearches();
  const { items: pinnedItems, pin, unpin, isPinned, reorder } = usePinnedSearches();
  const shortcut = useMemo(getShortcutLabel, []);
  const shortcutD = useMemo(getShortcutDLabel, []);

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

  // Reset input whenever the dialog opens or closes
  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const go = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  const recordAndGo = (item: Omit<RecentItem, "ts">) => {
    addRecent(item);
    go(item.path);
  };

  const togglePin = (e: React.MouseEvent, item: Omit<RecentItem, "ts">) => {
    e.stopPropagation();
    e.preventDefault();
    if (isPinned(item.id, item.kind)) {
      unpin(item.id, item.kind);
    } else {
      pin(item);
    }
  };

  const togglePinItem = (item: Omit<RecentItem, "ts">) => {
    if (isPinned(item.id, item.kind)) {
      unpin(item.id, item.kind);
    } else {
      pin(item);
    }
  };

  const pinnableMap = useMemo(() => {
    const map = new Map<string, Omit<RecentItem, "ts">>();
    const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
    const add = (value: string, item: Omit<RecentItem, "ts">) => {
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
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "d") return;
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
  }, [open, pinnableMap, isPinned, pin, unpin]);

  const recentIconFor = (kind: RecentKind) => {
    switch (kind) {
      case "profile":
        return User;
      case "objective":
        return Target;
      case "feedback":
        return MessageSquare;
      case "training":
        return GraduationCap;
      case "command":
        return Zap;
    }
  };

  const trimmed = query.trimStart();
  const isCommandMode = trimmed.startsWith(">");
  const isEmptyQuery = query.trim() === "";
  const filteredRecents = recentItems.filter((it) => !isPinned(it.id, it.kind));
  const showPinned = !isCommandMode && isEmptyQuery && pinnedItems.length > 0;
  const showRecents = !isCommandMode && isEmptyQuery && filteredRecents.length > 0;

  const PinToggleButton = ({ item }: { item: Omit<RecentItem, "ts"> }) => {
    const pinned = isPinned(item.id, item.kind);
    const Icon = pinned ? PinOff : Pin;
    return (
      <button
        type="button"
        onClick={(e) => togglePin(e, item)}
        onMouseDown={(e) => e.preventDefault()}
        className={cn(
          "ml-auto inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground/60",
          "hover:bg-muted hover:text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring",
          pinned && "text-primary",
        )}
        aria-label={pinned ? "Desafixar do Cmd+K" : "Fixar no Cmd+K"}
        aria-pressed={pinned}
      >
        <Icon className="h-3.5 w-3.5" />
      </button>
    );
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const pinnedIds = useMemo(
    () => pinnedItems.map((it) => `${it.kind}:${it.id}`),
    [pinnedItems],
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const [fromKind, ...fromRest] = String(active.id).split(":");
    const [toKind, ...toRest] = String(over.id).split(":");
    reorder(fromRest.join(":"), fromKind as RecentKind, toRest.join(":"), toKind as RecentKind);
  };

  const SortablePinnedRow = ({ it }: { it: RecentItem }) => {
    const sortableId = `${it.kind}:${it.id}`;
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
      id: sortableId,
    });
    const Icon = recentIconFor(it.kind);
    const style: React.CSSProperties = {
      transform: CSS.Transform.toString(transform),
      transition,
      opacity: isDragging ? 0.5 : 1,
    };
    return (
      <div ref={setNodeRef} style={style}>
        <CommandItem
          value={`fixado ${it.label} ${it.sublabel ?? ""}`}
          onSelect={() =>
            recordAndGo({
              id: it.id,
              kind: it.kind,
              label: it.label,
              sublabel: it.sublabel,
              path: it.path,
            })
          }
        >
          <button
            type="button"
            {...attributes}
            {...listeners}
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
            }}
            onMouseDown={(e) => e.stopPropagation()}
            className="inline-flex h-6 w-4 cursor-grab items-center justify-center text-muted-foreground/50 hover:text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring active:cursor-grabbing"
            aria-label={`Reordenar ${it.label}`}
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
          <Icon className="text-muted-foreground" />
          <div className="flex flex-col min-w-0">
            <span className="truncate text-sm">{it.label}</span>
            {it.sublabel && (
              <span className="truncate text-xs text-muted-foreground">{it.sublabel}</span>
            )}
          </div>
          <Star className="ml-auto h-3 w-3 text-primary" />
          <PinToggleButton
            item={{
              id: it.id,
              kind: it.kind,
              label: it.label,
              sublabel: it.sublabel,
              path: it.path,
            }}
          />
        </CommandItem>
      </div>
    );
  };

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
            <CommandGroup heading="Comandos">
              {QUICK_COMMANDS.map((cmd) => {
                const Icon = cmd.icon;
                return (
                  <CommandItem
                    key={cmd.id}
                    // Strip the "> " prefix so cmdk filters by the rest of the text
                    value={`> ${cmd.label} ${cmd.keywords}`}
                    onSelect={() =>
                      recordAndGo({
                        id: cmd.id,
                        kind: "command",
                        label: cmd.label,
                        sublabel: cmd.description,
                        path: cmd.path,
                      })
                    }
                  >
                    <Icon className="text-primary" />
                    <div className="flex flex-col min-w-0">
                      <span className="truncate text-sm">{cmd.label}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {cmd.description}
                      </span>
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          ) : (
            <>
              {showPinned && (
                <CommandGroup heading="Fixados">
                  <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                    <SortableContext items={pinnedIds} strategy={verticalListSortingStrategy}>
                      {pinnedItems.map((it) => (
                        <SortablePinnedRow key={`pinned-${it.kind}-${it.id}`} it={it} />
                      ))}
                    </SortableContext>
                  </DndContext>
                </CommandGroup>
              )}

              {showRecents && (
                <>
                  {showPinned && <CommandSeparator />}
                  <CommandGroup heading="Recentes">
                    {filteredRecents.map((it) => {
                      const Icon = recentIconFor(it.kind);
                      return (
                        <CommandItem
                          key={`recent-${it.kind}-${it.id}`}
                          value={`recente ${it.label} ${it.sublabel ?? ""}`}
                          onSelect={() => go(it.path)}
                        >
                          <Icon className="text-muted-foreground" />
                          <div className="flex flex-col min-w-0">
                            <span className="truncate text-sm">{it.label}</span>
                            {it.sublabel && (
                              <span className="truncate text-xs text-muted-foreground">
                                {it.sublabel}
                              </span>
                            )}
                          </div>
                          <Clock className="ml-auto h-3 w-3 text-muted-foreground/60" />
                          <PinToggleButton
                            item={{
                              id: it.id,
                              kind: it.kind,
                              label: it.label,
                              sublabel: it.sublabel,
                              path: it.path,
                            }}
                          />
                        </CommandItem>
                      );
                    })}
                    <CommandItem
                      value="limpar histórico recentes clear"
                      onSelect={() => clearRecent()}
                      className="text-muted-foreground"
                    >
                      <Trash2 className="text-muted-foreground" />
                      <span className="text-xs">Limpar histórico</span>
                    </CommandItem>
                  </CommandGroup>
                </>
              )}

              {data && data.profiles.length > 0 && (
                <>
                  {(showPinned || showRecents) && <CommandSeparator />}
                  <CommandGroup heading="Colaboradores">
                    {data.profiles.map((p) => (
                      <CommandItem
                        key={`profile-${p.id}`}
                        value={`colaborador ${p.full_name} ${p.job_title ?? ""} ${p.department ?? ""}`}
                        onSelect={() =>
                          recordAndGo({
                            id: p.id,
                            kind: "profile",
                            label: p.full_name,
                            sublabel: p.job_title ?? undefined,
                            path: `/feedback?to=${p.id}`,
                          })
                        }
                      >
                        <Avatar className="h-6 w-6">
                          {p.avatar_url && <AvatarImage src={p.avatar_url} alt={p.full_name} />}
                          <AvatarFallback className="text-[10px]">{initials(p.full_name)}</AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col min-w-0">
                          <span className="truncate text-sm">{p.full_name}</span>
                          {p.job_title && (
                            <span className="truncate text-xs text-muted-foreground">{p.job_title}</span>
                          )}
                        </div>
                        <PinToggleButton
                          item={{
                            id: p.id,
                            kind: "profile",
                            label: p.full_name,
                            sublabel: p.job_title ?? undefined,
                            path: `/feedback?to=${p.id}`,
                          }}
                        />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}

              {data && data.objectives.length > 0 && (
                <>
                  <CommandSeparator />
                  <CommandGroup heading="Objetivos">
                    {data.objectives.map((o) => (
                      <CommandItem
                        key={`obj-${o.id}`}
                        value={`objetivo ${o.title} ${o.period} ${o.scope}`}
                        onSelect={() =>
                          recordAndGo({
                            id: o.id,
                            kind: "objective",
                            label: o.title,
                            sublabel: `${o.period} · ${o.scope}`,
                            path: `/metas?highlight=${o.id}`,
                          })
                        }
                      >
                        <Target className="text-muted-foreground" />
                        <div className="flex flex-col min-w-0">
                          <span className="truncate text-sm">{o.title}</span>
                          <span className="truncate text-xs text-muted-foreground">
                            {o.period} · {o.scope}
                          </span>
                        </div>
                        <PinToggleButton
                          item={{
                            id: o.id,
                            kind: "objective",
                            label: o.title,
                            sublabel: `${o.period} · ${o.scope}`,
                            path: `/metas?highlight=${o.id}`,
                          }}
                        />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}

              {data && data.feedbacks.length > 0 && (
                <>
                  <CommandSeparator />
                  <CommandGroup heading="Feedbacks">
                    {data.feedbacks.map((f) => (
                      <CommandItem
                        key={`fb-${f.id}`}
                        value={`feedback ${f.message} ${f.from_name ?? ""} ${f.to_name ?? ""} ${f.type}`}
                        onSelect={() =>
                          recordAndGo({
                            id: f.id,
                            kind: "feedback",
                            label: f.message,
                            sublabel: `${f.from_name ?? "?"} → ${f.to_name ?? "?"} · ${f.type}`,
                            path: `/feedback?id=${f.id}`,
                          })
                        }
                      >
                        <MessageSquare className="text-muted-foreground" />
                        <div className="flex flex-col min-w-0">
                          <span className="truncate text-sm">{f.message}</span>
                          <span className="truncate text-xs text-muted-foreground">
                            {f.from_name ?? "?"} → {f.to_name ?? "?"} · {f.type}
                          </span>
                        </div>
                        <PinToggleButton
                          item={{
                            id: f.id,
                            kind: "feedback",
                            label: f.message,
                            sublabel: `${f.from_name ?? "?"} → ${f.to_name ?? "?"} · ${f.type}`,
                            path: `/feedback?id=${f.id}`,
                          }}
                        />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}

              {data && data.trainings.length > 0 && (
                <>
                  <CommandSeparator />
                  <CommandGroup heading="Treinamentos">
                    {data.trainings.map((t) => (
                      <CommandItem
                        key={`tr-${t.id}`}
                        value={`treinamento ${t.title} ${t.type}`}
                        onSelect={() =>
                          recordAndGo({
                            id: t.id,
                            kind: "training",
                            label: t.title,
                            sublabel: `${t.type}${t.duration_minutes ? ` · ${t.duration_minutes}min` : ""}`,
                            path: `/treinamentos?id=${t.id}`,
                          })
                        }
                      >
                        <GraduationCap className="text-muted-foreground" />
                        <div className="flex flex-col min-w-0">
                          <span className="truncate text-sm">{t.title}</span>
                          <span className="truncate text-xs text-muted-foreground">
                            {t.type}
                            {t.duration_minutes ? ` · ${t.duration_minutes}min` : ""}
                          </span>
                        </div>
                        <PinToggleButton
                          item={{
                            id: t.id,
                            kind: "training",
                            label: t.title,
                            sublabel: `${t.type}${t.duration_minutes ? ` · ${t.duration_minutes}min` : ""}`,
                            path: `/treinamentos?id=${t.id}`,
                          }}
                        />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}
            </>
          )}
        </CommandList>
        <div className="flex items-center justify-between border-t px-3 py-2 text-[11px] text-muted-foreground">
          <span>
            {isCommandMode
              ? "↑↓ navegar · ↵ executar · esc fechar"
              : `Dica: digite '>' para comandos · ↑↓ navegar · ↵ abrir · ${shortcutD} fixar`}
          </span>
          <span className="hidden sm:inline">Atalho: {shortcut}</span>
        </div>
      </CommandDialog>
    </>
  );
}

