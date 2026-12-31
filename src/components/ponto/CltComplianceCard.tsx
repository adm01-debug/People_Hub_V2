import { useMemo } from "react";
import { AlertTriangle, ShieldCheck, Scale } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { analyzeCltCompliance } from "@/lib/ponto/cltCompliance";
import type { TimeEntry } from "@/hooks/ponto/usePonto";

interface CltComplianceCardProps {
  entries: TimeEntry[];
  className?: string;
}

/**
 * Painel de conformidade CLT: exibe violações detectadas nas marcações
 * do colaborador (interjornada, intervalo mínimo, jornada máxima).
 * Renderiza estado limpo quando não há violações — a ausência de aviso
 * é sinal positivo de conformidade.
 */
export function CltComplianceCard({ entries, className }: CltComplianceCardProps) {
  const violations = useMemo(() => analyzeCltCompliance(entries), [entries]);
  const critical = violations.filter((v) => v.severity === "critical").length;
  const warnings = violations.filter((v) => v.severity === "warning").length;
  const clean = violations.length === 0;

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "p-2 rounded-lg border",
                clean ? "bg-success/10 text-success border-success/20" : "bg-warning/10 text-warning border-warning/20",
              )}
            >
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-lg">Conformidade CLT</CardTitle>
              <CardDescription>
                Interjornada (11h), intervalo mínimo (1h) e jornada máxima (10h).
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {critical > 0 && (
              <Badge variant="destructive" className="font-bold">{critical} crítica{critical > 1 ? "s" : ""}</Badge>
            )}
            {warnings > 0 && (
              <Badge variant="outline" className="border-warning/40 text-warning font-bold">
                {warnings} alerta{warnings > 1 ? "s" : ""}
              </Badge>
            )}
            {clean && (
              <Badge variant="outline" className="border-success/40 text-success font-bold gap-1">
                <ShieldCheck className="w-3 h-3" /> Em dia
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {clean ? (
          <div className="p-8 text-center space-y-2">
            <ShieldCheck className="w-10 h-10 text-success mx-auto" />
            <p className="text-sm font-semibold">Nenhuma violação de jornada detectada.</p>
            <p className="text-xs text-muted-foreground">
              Seus registros atendem aos parâmetros da CLT no período analisado.
            </p>
          </div>
        ) : (
          <ul className="divide-y">
            {violations.slice(0, 8).map((v, idx) => (
              <li key={`${v.code}-${v.date}-${idx}`} className="flex items-start gap-3 px-6 py-4">
                <div
                  className={cn(
                    "p-2 rounded-lg border shrink-0",
                    v.severity === "critical"
                      ? "bg-destructive/10 text-destructive border-destructive/20"
                      : "bg-warning/10 text-warning border-warning/20",
                  )}
                >
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono font-bold text-muted-foreground">
                      {new Date(v.date + "T12:00:00").toLocaleDateString("pt-BR")}
                    </span>
                    <Badge
                      variant={v.severity === "critical" ? "destructive" : "outline"}
                      className="text-overline uppercase tracking-wider"
                    >
                      {v.severity === "critical" ? "Crítico" : "Alerta"}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium leading-snug">{v.message}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        {!clean && violations.length > 8 && (
          <p className="px-6 py-3 text-xs text-muted-foreground border-t">
            +{violations.length - 8} outras violações no período — exibindo as 8 primeiras.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
