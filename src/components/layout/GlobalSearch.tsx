import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, User, Target, MessageSquare, GraduationCap } from "lucide-react";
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
import { useGlobalSearchIndex } from "@/hooks/useGlobalSearchIndex";

function getShortcutLabel() {
  if (typeof navigator === "undefined") return "Ctrl K";
  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform);
  return isMac ? "⌘K" : "Ctrl K";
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

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { data, loading } = useGlobalSearchIndex(open);
  const shortcut = useMemo(getShortcutLabel, []);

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

  const go = (path: string) => {
    setOpen(false);
    navigate(path);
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
        <CommandInput placeholder="Buscar colaboradores, objetivos, feedbacks, treinamentos..." />
        <CommandList>
          <CommandEmpty>
            {loading ? "Carregando..." : "Nenhum resultado encontrado."}
          </CommandEmpty>

          {data && data.profiles.length > 0 && (
            <CommandGroup heading="Colaboradores">
              {data.profiles.map((p) => (
                <CommandItem
                  key={`profile-${p.id}`}
                  value={`colaborador ${p.full_name} ${p.job_title ?? ""} ${p.department ?? ""}`}
                  onSelect={() => go(`/feedback?to=${p.id}`)}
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
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {data && data.objectives.length > 0 && (
            <>
              <CommandSeparator />
              <CommandGroup heading="Objetivos">
                {data.objectives.map((o) => (
                  <CommandItem
                    key={`obj-${o.id}`}
                    value={`objetivo ${o.title} ${o.period} ${o.scope}`}
                    onSelect={() => go(`/metas?highlight=${o.id}`)}
                  >
                    <Target className="text-muted-foreground" />
                    <div className="flex flex-col min-w-0">
                      <span className="truncate text-sm">{o.title}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {o.period} · {o.scope}
                      </span>
                    </div>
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
                    onSelect={() => go(`/feedback?id=${f.id}`)}
                  >
                    <MessageSquare className="text-muted-foreground" />
                    <div className="flex flex-col min-w-0">
                      <span className="truncate text-sm">{f.message}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {f.from_name ?? "?"} → {f.to_name ?? "?"} · {f.type}
                      </span>
                    </div>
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
                    onSelect={() => go(`/treinamentos?id=${t.id}`)}
                  >
                    <GraduationCap className="text-muted-foreground" />
                    <div className="flex flex-col min-w-0">
                      <span className="truncate text-sm">{t.title}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {t.type}
                        {t.duration_minutes ? ` · ${t.duration_minutes}min` : ""}
                      </span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          )}
        </CommandList>
        <div className="flex items-center justify-between border-t px-3 py-2 text-[11px] text-muted-foreground">
          <span>↑↓ navegar · ↵ abrir · esc fechar</span>
          <span className="hidden sm:inline">Atalho: {shortcut}</span>
        </div>
      </CommandDialog>
    </>
  );
}

// silence unused import warning for User icon (kept for future avatar fallback variants)
void User;
