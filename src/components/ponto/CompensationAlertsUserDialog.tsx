import { useState } from "react";
import { ChevronLeft, ChevronRight, History } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { NativeSelect } from "@/components/ui/native-select";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useCompensationAlertsByUser } from "@/hooks/useCompensationAlertsByUser";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string | null;
  userName?: string | null;
}

const PAGE_SIZE = 25;

function formatHours(min: number): string {
  const sign = min < 0 ? "-" : "";
  const abs = Math.abs(min);
  return `${sign}${Math.floor(abs / 60)}h${String(abs % 60).padStart(2, "0")}`;
}

export function CompensationAlertsUserDialog({ open, onOpenChange, userId, userName }: Props) {
  const [severity, setSeverity] = useState<string>("all");
  const [page, setPage] = useState(0);
  const { data, isLoading, isError, error } = useCompensationAlertsByUser({
    userId: open ? userId : null,
    severity: severity === "all" ? null : severity,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
    enabled: open,
  });

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) setPage(0); onOpenChange(v); }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="w-5 h-5" />
            Histórico de alertas — {userName || userId?.slice(0, 8) || "usuário"}
          </DialogTitle>
          <DialogDescription>
            {total} registro{total === 1 ? "" : "s"} no total
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-2">
          <NativeSelect
            value={severity}
            onValueChange={(v) => { setSeverity(v); setPage(0); }}
            className="h-9 w-44"
            options={[
              { value: "all", label: "Todas severidades" },
              { value: "critical", label: "Crítico" },
              { value: "warning", label: "Atenção" },
              { value: "ok", label: "OK" },
            ]}
          />
          <div className="flex items-center gap-2 text-sm">
            <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-muted-foreground">
              Página {page + 1} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {isError && (
          <p className="text-sm text-destructive">Erro: {(error as Error).message}</p>
        )}

        {isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full rounded-md" />)}
          </div>
        ) : (data?.entries.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            Nenhum alerta encontrado.
          </p>
        ) : (
          <div className="divide-y rounded-lg border max-h-[420px] overflow-auto">
            {data!.entries.map((r) => {
              const when = formatDistanceToNow(new Date(r.created_at), { addSuffix: true, locale: ptBR });
              const variant = r.severity === "critical" ? "destructive" : r.severity === "warning" ? "secondary" : "outline";
              return (
                <div key={r.id} className="p-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">{when}</p>
                    <p className="text-xs mt-1">
                      Saldo: <span className="font-mono">{formatHours(r.balance_min)}</span>
                      {r.over_cap_min > 0 && <span className="ml-2 text-destructive">+{formatHours(r.over_cap_min)} acima</span>}
                      {r.under_cap_min > 0 && <span className="ml-2 text-destructive">-{formatHours(r.under_cap_min)} abaixo</span>}
                    </p>
                    {r.notes && <p className="text-xs text-muted-foreground mt-1 truncate" title={r.notes}>{r.notes}</p>}
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <Badge variant={variant as "destructive" | "secondary" | "outline"}>{r.severity}</Badge>
                    <Badge variant={r.notified ? "default" : "outline"} className="text-overline">
                      {r.notified ? "notificado" : "não notificado"}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
