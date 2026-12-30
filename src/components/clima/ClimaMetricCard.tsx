import { Card, CardContent } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";

interface ClimaMetricCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  suffix: string;
  delay?: number;
  /**
   * Variação absoluta em relação ao período anterior. `undefined` quando não
   * existe período anterior comparável — nesse caso nada é exibido, para não
   * sugerir estabilidade onde não há histórico.
   */
  delta?: number;
  /** Nome do período de comparação, usado no `title` do badge. */
  previousLabel?: string;
}

/** Formata a variação preservando o sinal e a casa decimal do indicador. */
function formatDelta(delta: number): string {
  const rounded = Number(delta.toFixed(1));
  if (rounded > 0) return `+${rounded}`;
  if (rounded < 0) return String(rounded);
  return "0";
}

export function ClimaMetricCard({
  label,
  value,
  icon: Icon,
  suffix,
  delay = 0,
  delta,
  previousLabel,
}: ClimaMetricCardProps) {
  const hasDelta = typeof delta === "number" && Number.isFinite(delta);
  const roundedDelta = hasDelta ? Number(delta.toFixed(1)) : 0;
  const deltaTone =
    roundedDelta > 0
      ? "text-success bg-success/10"
      : roundedDelta < 0
        ? "text-destructive bg-destructive/10"
        : "text-muted-foreground bg-muted";
  const deltaText = hasDelta ? formatDelta(delta) : "";
  const deltaHint = hasDelta
    ? `Variação de ${deltaText} em relação ${previousLabel ? `a ${previousLabel}` : "ao período anterior"}`
    : undefined;
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      <Card className="shadow-card hover:shadow-md transition-all animated-border h-full group">
        <CardContent className="p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-primary/10 group-hover:bg-primary/20 transition-colors shrink-0">
            <Icon className="h-6 w-6 text-primary group-hover:scale-110 transition-transform" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-bold tracking-tight">
              {value}
              <span className="text-sm font-normal text-muted-foreground ml-1">{suffix}</span>
            </p>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mt-1 truncate">
              {label}
            </p>
            {hasDelta && (
              <span
                className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold mt-1 ${deltaTone}`}
                title={deltaHint}
                aria-label={deltaHint}
              >
                {deltaText}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
