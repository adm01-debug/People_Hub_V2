import { format } from "date-fns";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AlertSinceBanner({
  since,
  onClear,
}: {
  since: string;
  onClear: () => void;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-4 flex flex-col gap-2 rounded-md border border-warning/30 bg-warning/10 p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="h-4 w-4 mt-0.5 text-warning shrink-0" aria-hidden="true" />
        <span>
          Mostrando hits desde{" "}
          <span className="font-medium">
            {(() => {
              const d = new Date(since);
              return Number.isNaN(d.getTime()) ? since : format(d, "HH:mm");
            })()}
          </span>{" "}
          — vindo de alerta de rate limit.
        </span>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={onClear}
        aria-label="Limpar filtro do alerta"
        className="shrink-0"
      >
        <X className="h-4 w-4 mr-1" />
        Limpar
      </Button>
    </div>
  );
}
