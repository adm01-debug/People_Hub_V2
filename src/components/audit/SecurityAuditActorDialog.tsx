import { useState } from "react";
import { ChevronLeft, ChevronRight, ScrollText } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { NativeSelect } from "@/components/ui/native-select";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useSecurityAuditByActor } from "@/hooks/useSecurityAuditByActor";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actorId: string | null;
  actorName?: string | null;
}

const PAGE_SIZE = 25;

const ACTION_OPTIONS = [
  { value: "all", label: "Todas as ações" },
  { value: "role_granted", label: "Papel concedido" },
  { value: "role_revoked", label: "Papel revogado" },
  { value: "feedback_deleted", label: "Feedback removido" },
  { value: "profile_updated_by_other", label: "Perfil editado por outro" },
];

export function SecurityAuditActorDialog({ open, onOpenChange, actorId, actorName }: Props) {
  const [action, setAction] = useState("all");
  const [page, setPage] = useState(0);
  const { data, isLoading, isError, error } = useSecurityAuditByActor({
    actorId: open ? actorId : null,
    action: action === "all" ? null : action,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
    enabled: open,
  });

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) setPage(0);
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ScrollText className="w-5 h-5" />
            Eventos deste ator — {actorName || actorId?.slice(0, 8) || "usuário"}
          </DialogTitle>
          <DialogDescription>
            {total} registro{total === 1 ? "" : "s"} no total
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-2">
          <NativeSelect
            value={action}
            onValueChange={(v) => {
              setAction(v);
              setPage(0);
            }}
            className="h-9 w-56"
            options={ACTION_OPTIONS}
          />
          <div className="flex items-center gap-2 text-sm">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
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

        {isError && <p className="text-sm text-destructive">Erro: {(error as Error).message}</p>}

        {isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-14 w-full rounded-md" />
            ))}
          </div>
        ) : (data?.entries.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            Nenhum evento encontrado.
          </p>
        ) : (
          <div className="divide-y rounded-lg border max-h-[420px] overflow-auto">
            {data!.entries.map((e) => {
              const when = formatDistanceToNow(new Date(e.created_at), {
                addSuffix: true,
                locale: ptBR,
              });
              return (
                <div key={e.id} className="p-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{e.action}</p>
                    <p className="text-xs text-muted-foreground">{when}</p>
                    {e.target_user_name && (
                      <p className="text-xs mt-1">
                        Alvo:{" "}
                        <span className="font-medium">{e.target_user_name}</span>
                        {e.target_user_email && (
                          <span className="text-muted-foreground"> ({e.target_user_email})</span>
                        )}
                      </p>
                    )}
                    {e.target_table && (
                      <p className="text-xs text-muted-foreground font-mono">
                        {e.target_table}
                        {e.target_id ? ` · ${e.target_id.slice(0, 8)}…` : ""}
                      </p>
                    )}
                  </div>
                  <Badge variant="outline" className="shrink-0 text-overline">
                    {new Date(e.created_at).toLocaleString("pt-BR")}
                  </Badge>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
