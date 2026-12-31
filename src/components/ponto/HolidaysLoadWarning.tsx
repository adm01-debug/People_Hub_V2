import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  error: string | null;
  onRetry?: () => void;
}

/**
 * Aviso de que os feriados não carregaram. Sem eles, todo cálculo de banco de
 * horas, análise e apuração trata feriado como dia útil — o saldo fica errado.
 */
export function HolidaysLoadWarning({ error, onRetry }: Props) {
  if (!error) return null;
  return (
    <div
      role="alert"
      className="flex flex-col gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-semibold text-foreground">Feriados não carregaram</p>
          <p className="text-muted-foreground">
            O saldo e as metas podem estar incorretos: feriados foram contados como dia útil.
          </p>
          <p className="text-xs text-muted-foreground break-words">{error}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" className="gap-2 self-start sm:self-auto" onClick={onRetry}>
          <RotateCw className="h-4 w-4" aria-hidden="true" /> Tentar novamente
        </Button>
      )}
    </div>
  );
}
