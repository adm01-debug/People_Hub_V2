import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { KeyboardShortcutsContext } from "./keyboard-shortcuts-context";

function isEditableTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (el.isContentEditable) return true;
  return false;
}

interface ShortcutRow {
  action: string;
  keys: string[];
  hint?: string;
}
interface ShortcutGroup {
  title: string;
  rows: ShortcutRow[];
}

function isMacPlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  const p = navigator.platform || "";
  return /Mac|iPhone|iPad|iPod/.test(p);
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex items-center justify-center min-w-[1.75rem] h-7 px-1.5 rounded border border-border bg-muted text-foreground text-xs font-mono font-semibold shadow-sm">
      {children}
    </kbd>
  );
}

/**
 * KeyboardShortcutsProvider — wraps the app, exposes open state, registers the
 * global `?` keyboard listener, and renders the dialog itself.
 */
export function KeyboardShortcutsProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  // Global `?` listener — opens the dialog from anywhere except editable targets
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const isQuestion = e.key === "?" || (e.shiftKey && e.code === "Slash");
      if (!isQuestion) return;
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
      setOpen((v) => !v);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // Custom event so any code can request the dialog (e.g., header button fallback)
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("hr:open-keyboard-shortcuts", onOpen);
    return () => window.removeEventListener("hr:open-keyboard-shortcuts", onOpen);
  }, []);

  const value = useMemo(
    () => ({ open, setOpen, toggle: () => setOpen((v) => !v) }),
    [open],
  );

  return (
    <KeyboardShortcutsContext.Provider value={value}>
      {children}
      <KeyboardShortcutsDialog open={open} onOpenChange={setOpen} />
    </KeyboardShortcutsContext.Provider>
  );
}

interface KeyboardShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function KeyboardShortcutsDialog({ open, onOpenChange }: KeyboardShortcutsDialogProps) {
  const isMac = isMacPlatform();
  const mod = isMac ? "⌘" : "Ctrl";
  const alt = isMac ? "⌥" : "Alt";

  const groups: ShortcutGroup[] = [
    {
      title: "Navegação",
      rows: [
        { action: "Abrir busca global", keys: [mod, "K"] },
        { action: "Abrir atalhos de teclado", keys: ["?"] },
      ],
    },
    {
      title: "Acessibilidade",
      rows: [{ action: "Alternar alto contraste", keys: [alt, "Shift", "H"] }],
    },
    {
      title: "Busca global (com a busca aberta)",
      rows: [
        { action: "Navegar resultados", keys: ["↑", "↓"] },
        { action: "Abrir resultado selecionado", keys: ["↵"] },
        { action: "Fixar / desafixar resultado", keys: [mod, "D"], hint: `ou ${alt}+P` },
        { action: "Reordenar fixado selecionado", keys: [alt, "↑/↓"] },
        { action: "Mover fixado para topo / base", keys: [alt, "Home/End"] },
        { action: "Desfazer última alteração nos fixados", keys: [mod, "Z"], hint: "Funciona com a busca aberta e o campo de texto vazio" },
        { action: "Gerenciar fixados", keys: [mod, "Shift", "P"], hint: "Disponível na busca quando o limite de 10 fixados é atingido" },
        { action: "Fechar busca", keys: ["Esc"] },
      ],
    },
    {
      title: "Reordenar fixados (Cmd+K)",
      rows: [
        { action: "Mover fixado selecionado uma posição", keys: [alt, "↑/↓"] },
        { action: "Mover fixado para o topo / base", keys: [alt, "Home/End"] },
        {
          action: "Modo arrastar via teclado (handle)",
          keys: ["Tab", "Espaço", "↑/↓", "Espaço"],
          hint: "Tab até o handle, Espaço para pegar, setas para mover, Espaço para soltar",
        },
        { action: "Cancelar arraste em andamento", keys: ["Esc"] },
      ],
    },
    {
      title: "Favoritos (modo fallback)",
      rows: [
        {
          action: "Reordenar com botões ↑/↓ por linha",
          keys: ["Tab", "↵"],
          hint: "Ativado automaticamente se o arrastar falhar, ou manualmente em Configurações > Favoritos",
        },
      ],
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Atalhos de teclado</DialogTitle>
          <DialogDescription>
            Acelere seu fluxo. Pressione <Kbd>?</Kbd> a qualquer momento para abrir esta lista.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-2">
          {groups.map((group) => (
            <section key={group.title} aria-labelledby={`shortcut-group-${group.title}`}>
              <h3
                id={`shortcut-group-${group.title}`}
                className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3"
              >
                {group.title}
              </h3>
              <ul className="divide-y divide-border rounded-lg border bg-card">
                {group.rows.map((row) => (
                  <li
                    key={row.action}
                    className="flex items-center justify-between gap-4 px-4 py-3"
                  >
                    <div className="text-sm">
                      <p className="font-medium">{row.action}</p>
                      {row.hint && (
                        <p className="text-xs text-muted-foreground mt-0.5">{row.hint}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {row.keys.map((k, i) => (
                        <span key={`${row.action}-${i}`} className="flex items-center gap-1">
                          {i > 0 && <span className="text-muted-foreground text-xs">+</span>}
                          <Kbd>{k}</Kbd>
                        </span>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
