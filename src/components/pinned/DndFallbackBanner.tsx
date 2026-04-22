import { MousePointerOff, Move } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { FallbackSource } from "@/hooks/useDndFallbackDetection";

interface DndFallbackBannerProps {
  source: FallbackSource;
  onDisable: () => void;
}

export function DndFallbackBanner({ source, onDisable }: DndFallbackBannerProps) {
  const isManual = source === "manual";
  return (
    <Alert role="status" aria-live="polite" className="border-info/30 bg-info/5">
      <MousePointerOff className="h-4 w-4 text-info" />
      <AlertTitle className="text-info-foreground">
        {isManual ? "Modo botões ativo" : "Reordenação por arrastar indisponível"}
      </AlertTitle>
      <AlertDescription className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-sm text-muted-foreground">
          {isManual
            ? "Você ativou o modo de botões. Use ↑/↓ ao lado de cada item para reordenar."
            : "Use os botões ↑/↓ ao lado de cada item ou as teclas Alt+↑/↓ no Cmd+K."}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onDisable}
          className="gap-1.5"
        >
          <Move className="h-3.5 w-3.5" />
          {isManual ? "Voltar para arrastar" : "Tentar arrastar novamente"}
        </Button>
      </AlertDescription>
    </Alert>
  );
}
