import { Pin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAnnounce } from "@/hooks/useAnnounce";
import { cn } from "@/lib/utils";

interface PinEmployeeButtonProps {
  employeeName: string | null | undefined;
  variant?: "icon" | "icon-text";
  className?: string;
}

/**
 * PinEmployeeButton — opens Cmd+K pre-filled with the employee name and
 * focuses the first pin button of the result list.
 *
 * Dispatches `hr:open-global-search` with `{ query, focusTarget: "first-pin" }`.
 * GlobalSearch handles the rest (focus + SR announcement).
 */
export function PinEmployeeButton({
  employeeName,
  variant = "icon",
  className,
}: PinEmployeeButtonProps) {
  const announce = useAnnounce();
  const name = employeeName?.trim();
  if (!name) return null;

  const label = `Fixar ${name}`;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    announce(`Abrindo busca para fixar ${name}`);
    window.dispatchEvent(
      new CustomEvent("hr:open-global-search", {
        detail: { query: name, focusTarget: "first-pin" },
      }),
    );
  };

  if (variant === "icon-text") {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={handleClick}
        aria-label={label}
        title="Fixar este colaborador"
        className={cn("gap-1.5", className)}
      >
        <Pin className="h-4 w-4" aria-hidden="true" />
        <span>Fixar</span>
      </Button>
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleClick}
          aria-label={label}
          title="Fixar este colaborador"
          className={cn(
            "h-8 w-8 text-muted-foreground hover:text-foreground",
            "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity",
            "md:opacity-0 md:group-hover:opacity-100",
            "max-md:opacity-100",
            className,
          )}
        >
          <Pin className="h-4 w-4" aria-hidden="true" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">Fixar este colaborador</TooltipContent>
    </Tooltip>
  );
}
