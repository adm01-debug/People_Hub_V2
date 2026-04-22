import { useEffect, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChartsMountIndicatorProps {
  /** Quantos charts devem montar antes de marcar "pronto". */
  expected: number;
  /** Quantos charts já reportaram montagem (controlado pelo pai). */
  mounted: number;
  /** Texto do contexto (ex.: "Visão Geral"). */
  scope: string;
  /** Tag de log para grep em CI/screenshots. */
  logTag?: string;
}

/**
 * Indicador visual de que todos os charts esperados já montaram. Útil para:
 * - Confirmar visualmente em screenshots de QA que os charts renderizaram.
 * - Casar via grep no console (`[charts:ready]`) em logs de CI/preview.
 *
 * Renderiza um badge fixo no canto inferior direito com data-attributes
 * estáveis (`data-charts-state="loading|ready"`) para asserções de teste
 * e para inspeção via DevTools.
 */
export function ChartsMountIndicator({
  expected,
  mounted,
  scope,
  logTag = "charts:ready",
}: ChartsMountIndicatorProps) {
  const ready = expected > 0 && mounted >= expected;
  const [loggedAt, setLoggedAt] = useState<number | null>(null);

  useEffect(() => {
    if (ready && loggedAt === null) {
      const ts = Date.now();
      setLoggedAt(ts);
      // eslint-disable-next-line no-console
      console.info(
        `[${logTag}] scope="${scope}" mounted=${mounted}/${expected} at=${new Date(ts).toISOString()}`,
      );
    }
  }, [ready, loggedAt, logTag, scope, mounted, expected]);

  return (
    <div
      data-testid="charts-mount-indicator"
      data-charts-state={ready ? "ready" : "loading"}
      data-charts-scope={scope}
      data-charts-mounted={mounted}
      data-charts-expected={expected}
      role="status"
      aria-live="polite"
      className={cn(
        "fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium shadow-lg backdrop-blur",
        "transition-colors",
        ready
          ? "border-success/40 bg-success/10 text-success"
          : "border-muted-foreground/30 bg-background/80 text-muted-foreground",
      )}
    >
      {ready ? (
        <>
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            Charts prontos · {scope} ({mounted}/{expected})
          </span>
        </>
      ) : (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span>
            Montando charts · {scope} ({mounted}/{expected})
          </span>
        </>
      )}
    </div>
  );
}
