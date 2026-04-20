import { useState } from "react";
import { Shield, RefreshCw, Eye } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSecurityAuditLog, type SecurityAuditEntry } from "@/hooks/useSecurityAuditLog";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

const ACTION_META: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  role_granted: { label: "Papel concedido", variant: "default" },
  role_revoked: { label: "Papel revogado", variant: "destructive" },
  feedback_deleted: { label: "Feedback excluído", variant: "destructive" },
  profile_updated_by_other: { label: "Perfil editado por outro", variant: "secondary" },
};

function actionBadge(action: string) {
  const meta = ACTION_META[action] ?? { label: action, variant: "outline" as const };
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export function AuditLogTab() {
  const { entries, loading, error, isAdmin, reload } = useSecurityAuditLog({ limit: 100 });
  const [selected, setSelected] = useState<SecurityAuditEntry | null>(null);

  if (!isAdmin) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Auditoria de segurança
          </CardTitle>
          <CardDescription>Apenas administradores podem visualizar este registro.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Auditoria de segurança
          </CardTitle>
          <CardDescription>
            Últimas 100 ações administrativas sensíveis. Registro append-only e à prova de adulteração.
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={() => reload()} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">Erro ao carregar: {error}</p>
        ) : entries.length === 0 ? (
          <EmptyState
            icon={Shield}
            title="Nenhum evento registrado"
            description="Ações administrativas sensíveis aparecerão aqui automaticamente."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quando</TableHead>
                  <TableHead>Ator</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Alvo</TableHead>
                  <TableHead className="w-[100px] text-right">Detalhes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {formatDistanceToNow(new Date(e.created_at), { addSuffix: true, locale: ptBR })}
                    </TableCell>
                    <TableCell className="text-sm">{e.actor_email ?? "—"}</TableCell>
                    <TableCell>{actionBadge(e.action)}</TableCell>
                    <TableCell className="text-xs font-mono text-muted-foreground">
                      {e.target_table ?? "—"}
                      {e.target_id ? ` · ${e.target_id.slice(0, 8)}` : ""}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => setSelected(e)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalhes do evento</DialogTitle>
            <DialogDescription>
              {selected ? `${ACTION_META[selected.action]?.label ?? selected.action} • ${new Date(selected.created_at).toLocaleString("pt-BR")}` : ""}
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Ator</p>
                  <p className="font-mono break-all">{selected.actor_email ?? selected.actor_id ?? "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Usuário-alvo</p>
                  <p className="font-mono break-all">{selected.target_user_id ?? "—"}</p>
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
    </Card>
  );
}
