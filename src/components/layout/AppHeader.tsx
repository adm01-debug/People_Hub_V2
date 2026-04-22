import { Sun, Moon, Menu, Monitor, Check, Eye, EyeOff, Keyboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { NotificationsBell } from "@/components/notifications";
import { RealtimeStatusDot } from "@/components/layout/RealtimeStatusDot";
import { RealtimeDebugToggle } from "@/components/layout/RealtimeDebugToggle";
import { GlobalSearch } from "@/components/layout/GlobalSearch";
import { useKeyboardShortcutsDialog } from "@/components/layout/keyboard-shortcuts-context";
import { useTheme } from "@/hooks/useTheme";
import { useAnnounce } from "@/hooks/useAnnounce";
import { cn } from "@/lib/utils";

interface AppHeaderProps {
  sidebarCollapsed: boolean;
  onToggleSidebar?: () => void;
}

export function AppHeader({ onToggleSidebar }: AppHeaderProps) {
  const { theme, resolvedTheme, setTheme, highContrast, toggleHighContrast } = useTheme();
  const announce = useAnnounce();
  const { setOpen: setShortcutsOpen } = useKeyboardShortcutsDialog();
  const isDark = resolvedTheme === "dark";

  const handleToggleHighContrast = () => {
    toggleHighContrast();
    // Use assertive so the state change is announced immediately, matching
    // the keyboard shortcut and FAB fallback for consistent SR behavior.
    announce(`Alto contraste ${!highContrast ? "ativado" : "desativado"}`, "assertive");
  };

  const themeLabel =
    theme === "system" ? "sistema" : theme === "dark" ? "escuro" : "claro";

  const items: Array<{ value: "light" | "dark" | "system"; label: string; Icon: typeof Sun }> = [
    { value: "light", label: "Claro", Icon: Sun },
    { value: "dark", label: "Escuro", Icon: Moon },
    { value: "system", label: "Sistema", Icon: Monitor },
  ];

  return (
    <header
      className={cn(
        "h-16 border-b bg-card/80 backdrop-blur-sm flex items-center justify-between gap-2 px-4 md:px-6 sticky top-0 z-30",
      )}
    >
      {/* Mobile menu trigger */}
      {onToggleSidebar && (
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleSidebar}
          className="md:hidden shrink-0"
          aria-label="Abrir menu de navegação"
        >
          <Menu className="h-5 w-5" />
        </Button>
      )}

      {/* Global search — grows to fill, collapses to icon on mobile */}
      <div className="flex-1 flex justify-start md:justify-center">
        <GlobalSearch />
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        <RealtimeStatusDot />
        <RealtimeDebugToggle />
        <NotificationsBell />

        <Tooltip delayDuration={200}>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShortcutsOpen(true)}
              aria-label="Abrir atalhos de teclado (atalho: tecla ?)"
              aria-keyshortcuts="?"
            >
              <Keyboard className="h-5 w-5" aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          {/* aria-hidden no conteúdo evita que Radix anuncie o tooltip via aria-describedby
              duplicando o que já está no aria-label do Button. SR usa aria-label; tooltip é apenas visual. */}
          <TooltipContent side="bottom" aria-hidden="true">
            <p className="font-medium">Atalhos de teclado</p>
            <p className="text-xs text-muted-foreground">Atalho: ?</p>
          </TooltipContent>
        </Tooltip>

        <Tooltip delayDuration={200}>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleToggleHighContrast}
              aria-pressed={highContrast}
              aria-keyshortcuts="Alt+Shift+H"
              aria-label={
                highContrast
                  ? "Alto contraste ativado. Pressione para desativar (atalho: Alt+Shift+H)"
                  : "Alto contraste desativado. Pressione para ativar (atalho: Alt+Shift+H)"
              }
            >
              {highContrast ? (
                <EyeOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Eye className="h-5 w-5" aria-hidden="true" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" aria-hidden="true">
            <p className="font-medium">
              {highContrast ? "Desativar alto contraste" : "Ativar alto contraste"}
            </p>
            <p className="text-xs text-muted-foreground">
              Realça bordas e cores para melhor legibilidade · Atalho: Alt+Shift+H
            </p>
          </TooltipContent>
        </Tooltip>

        <DropdownMenu>
          <Tooltip delayDuration={200}>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Tema atual: ${themeLabel}. Abrir seletor de tema`}
                  aria-haspopup="menu"
                >
                  <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" aria-hidden="true" />
                  <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent side="bottom" aria-hidden="true">
              <p className="font-medium">Alternar modo claro/escuro</p>
              <p className="text-xs text-muted-foreground">Tema atual: {themeLabel}</p>
            </TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end" className="w-40">
            {items.map(({ value, label, Icon }) => {
              const active = theme === value;
              return (
                <DropdownMenuItem
                  key={value}
                  onClick={() => setTheme(value)}
                  className="cursor-pointer"
                  aria-checked={active}
                  role="menuitemradio"
                >
                  <Icon className="h-4 w-4 mr-2" />
                  <span className="flex-1">{label}</span>
                  {active && <Check className="h-4 w-4 ml-2 text-primary" />}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* keep isDark referenced for potential future use */}
        <span className="sr-only" aria-hidden="true">{isDark ? "Modo escuro ativo" : "Modo claro ativo"}</span>
      </div>
    </header>
  );
}
