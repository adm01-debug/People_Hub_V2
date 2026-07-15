import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SecurityAuditEntry } from "@/hooks/useSecurityAuditLog";
import { ACTION_META } from "./constants";
import { PersonBlock } from "./PersonCells";
import { ChangeSummary } from "./ChangeSummary";

interface Props {
  selected: SecurityAuditEntry | null;
  onClose: () => void;
  onDrillActor: (actor: { id: string; name: string | null }) => void;
}

export function AuditDetailsDialog({ selected, onClose, onDrillActor }: Props) {
  return (
    <Dialog open={!!selected} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Detalhes do evento</DialogTitle>
          <DialogDescription>
            {selected
              ? `${ACTION_META[selected.action]?.label ?? selected.action} • ${new Date(selected.created_at).toLocaleString("pt-BR")}`
              : ""}
          </DialogDescription>
        </DialogHeader>
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Ator</p>
                <PersonBlock uuid={selected.actor_id} name={selected.actor_name} email={selected.actor_email} />
                {selected.actor_id && (
                  <Button
                    variant="link"
                    size="sm"
                    className="h-6 px-0 mt-1 text-xs"
                    onClick={() =>
                      onDrillActor({
                        id: selected.actor_id!,
                        name: selected.actor_name ?? selected.actor_email ?? null,
                      })
                    }
                  >
                    Ver todos os eventos deste ator
                  </Button>
                )}
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Usuário-alvo</p>
                <PersonBlock uuid={selected.target_user_id} name={selected.target_user_name} email={selected.target_user_email} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Tabela</p>
                <p className="font-mono">{selected.target_table ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">ID do registro</p>
                <p className="font-mono break-all">{selected.target_id ?? "—"}</p>
              </div>
            </div>

            <ChangeSummary oldData={selected.old_data} newData={selected.new_data} />

            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">Antes</p>
                <pre className="bg-muted p-3 rounded text-xs overflow-auto max-h-64">
                  {selected.old_data ? JSON.stringify(selected.old_data, null, 2) : "—"}
                </pre>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">Depois</p>
                <pre className="bg-muted p-3 rounded text-xs overflow-auto max-h-64">
                  {selected.new_data ? JSON.stringify(selected.new_data, null, 2) : "—"}
                </pre>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
