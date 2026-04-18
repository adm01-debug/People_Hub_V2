import { Search, Sun, Moon, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NotificationsBell } from "@/components/notifications";
import { cn } from "@/lib/utils";

interface AppHeaderProps {
  sidebarCollapsed: boolean;
  onToggleSidebar?: () => void;
}

export function AppHeader({ sidebarCollapsed, onToggleSidebar }: AppHeaderProps) {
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

      {/* Search */}
      <div className="flex items-center gap-4 flex-1 max-w-xl">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" aria-hidden="true" />
          <Input
            placeholder="Buscar..."
            aria-label="Buscar colaboradores, avaliações, metas"
            className="pl-10 bg-muted/50 border-transparent focus:border-primary focus:bg-background transition-colors"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        <NotificationsBell />

        <Button variant="ghost" size="icon" aria-label="Alternar tema claro/escuro">
          <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Alternar tema</span>
        </Button>
      </div>
    </header>
  );
}
