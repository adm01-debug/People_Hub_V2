import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { useTheme } from "@/hooks/useThemeContext";
import { useAnnounce } from "@/hooks/useAnnounce";
import { cn } from "@/lib/utils";

/**
 * HighContrastFab — Floating Action Button accessibility fallback.
 *
 * Provides an always-visible, large-target alternative to the Alt+Shift+H
 * keyboard shortcut for users who cannot use keyboard shortcuts (e.g. switch
 * users, touch-only users, users with motor impairments, or users on devices
 * without an Alt key).
 *
 * Positioned bottom-left to avoid colliding with the charts mount indicator
 * (bottom-right) and toast notifications (top/bottom-right).
 */
export function HighContrastFab() {
  const { highContrast, toggleHighContrast } = useTheme();
  const announce = useAnnounce();

  const handleToggle = () => {
    toggleHighContrast();
    announce(
      `Alto contraste ${!highContrast ? "ativado" : "desativado"}`,
      "assertive",
    );
  };

  const label = highContrast
    ? "Desativar modo de alto contraste"
    : "Ativar modo de alto contraste";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant={highContrast ? "default" : "secondary"}
          onClick={handleToggle}
          aria-pressed={highContrast}
          aria-label={`${label}. Atalho alternativo: Alt+Shift+H`}
          data-testid="high-contrast-fab"
          data-state={highContrast ? "on" : "off"}
          className={cn(
            "fixed bottom-4 left-4 z-40 shadow-lg rounded-full",
            "h-12 min-w-12 px-3 sm:px-4",
            "border-2 border-border",
            "focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-offset-2",
            "transition-all hover:scale-105",
          )}
        >
          {highContrast ? (
            <EyeOff className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Eye className="h-5 w-5" aria-hidden="true" />
          )}
          <span className="hidden sm:inline text-sm font-medium">
            Alto contraste
          </span>
          <span className="sr-only">
            {highContrast ? "ativado" : "desativado"}
          </span>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="right" className="max-w-xs">
        <p className="font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">
          Realça bordas e cores para melhor legibilidade.
        </p>
        <p className="text-xs text-muted-foreground">
          Atalho de teclado: Alt+Shift+H
        </p>
      </TooltipContent>
    </Tooltip>
  );
}
