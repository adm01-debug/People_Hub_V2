import { useMemo, useState } from "react";
import { Shield, RefreshCw, Eye, X } from "lucide-react";
import { startOfDay, endOfDay, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { useSecurityAuditLog, type SecurityAuditEntry } from "@/hooks/useSecurityAuditLog";

const ACTION_META: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  role_granted: { label: "Papel concedido", variant: "default" },
  role_revoked: { label: "Papel revogado", variant: "destructive" },
  feedback_deleted: { label: "Feedback excluído", variant: "destructive" },
  profile_updated_by_other: { label: "Perfil editado por outro", variant: "secondary" },
};

const ACTION_OPTIONS = [
  { value: "all", label: "Todas as ações" },
  ...Object.entries(ACTION_META).map(([value, meta]) => ({ value, label: meta.label })),
];

function actionBadge(action: string) {
  const meta = ACTION_META[action] ?? { label: action, variant: "outline" as const };
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

function PersonCell({
  uuid,
  name,
  email,
  fallbackLabel,
}: {
  uuid: string | null;
  name: string | null;
  email: string | null;
  fallbackLabel?: string;
}) {
  if (!uuid) {
    return <span className="text-xs text-muted-foreground">{fallbackLabel ?? "—"}</span>;
  }
  if (!name && !email) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="text-xs font-mono text-muted-foreground cursor-help">{uuid.slice(0, 8)}…</span>
        </TooltipTrigger>
        <TooltipContent>
          <span className="font-mono text-xs">{uuid}</span>
        </TooltipContent>
      </Tooltip>
    );
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="flex flex-col leading-tight cursor-help">
          <span className="text-sm font-medium">{name ?? "—"}</span>
          {email && <span className="text-xs text-muted-foreground">{email}</span>}
        </div>
      </TooltipTrigger>
      <TooltipContent>
        <span className="font-mono text-xs">{uuid}</span>
      </TooltipContent>
    </Tooltip>
  );
}

function PersonBlock({
  uuid,
  name,
  email,
}: {
  uuid: string | null;
  name: string | null;
  email: string | null;
}) {
  if (!uuid && !name && !email) {
    return <p className="text-sm text-muted-foreground">—</p>;
  }
  return (
    <div className="space-y-0.5">
      <p className="text-sm font-medium">{name ?? "—"}</p>
      {email && <p className="text-xs text-muted-foreground break-all">{email}</p>}
      {uuid && <p className="text-[11px] font-mono text-muted-foreground break-all">{uuid}</p>}
    </div>
  );
}

function buildPageList(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 2);
  const end = Math.min(total - 1, current + 2);
  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function AuditLogTab() {
  const { entries, loading, error, isAdmin, reload, page, pageSize, totalCount, totalPages, setPage } =
    useSecurityAuditLog({ pageSize: 25 });
  const [selected, setSelected] = useState<SecurityAuditEntry | null>(null);

  const [actionFilter, setActionFilter] = useState<string>("all");
  const [actorEmail, setActorEmail] = useState("");
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [targetUserId, setTargetUserId] = useState("");

  const hasActiveFilters =
    actionFilter !== "all" || actorEmail !== "" || targetUserId !== "" || !!dateFrom || !!dateTo;

  const clearFilters = () => {
    setActionFilter("all");
    setActorEmail("");
    setDateFrom(undefined);
    setDateTo(undefined);
    setTargetUserId("");
  };

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (actionFilter !== "all" && e.action !== actionFilter) return false;
      if (actorEmail && !(e.actor_email ?? "").toLowerCase().includes(actorEmail.toLowerCase())) return false;
      if (targetUserId && !(e.target_user_id ?? "").toLowerCase().includes(targetUserId.toLowerCase()))
        return false;
      const created = new Date(e.created_at);
      if (dateFrom && created < startOfDay(dateFrom)) return false;
      if (dateTo && created > endOfDay(dateTo)) return false;
      return true;
    });
  }, [entries, actionFilter, actorEmail, targetUserId, dateFrom, dateTo]);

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

  const showPagination = totalCount > pageSize;
  const rangeStart = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(page * pageSize, totalCount);
  const pageList = buildPageList(page, totalPages);

  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Auditoria de segurança
          </CardTitle>
          <CardDescription>
            Ações administrativas sensíveis. Registro append-only e à prova de adulteração.
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={() => reload()} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filtros */}
        <div className="space-y-3">
          <div className="grid gap-3 md:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="audit-action">Ação</Label>
              <NativeSelect
                id="audit-action"
                aria-label="Filtrar por ação"
                options={ACTION_OPTIONS}
                value={actionFilter}
                onValueChange={setActionFilter}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="audit-actor">Ator (email)</Label>
              <Input
                id="audit-actor"
                placeholder="Buscar por email do ator…"
                value={actorEmail}
                onChange={(e) => setActorEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="audit-date-from">De</Label>
              <DatePicker
                id="audit-date-from"
                aria-label="Data inicial"
                value={dateFrom}
                onChange={setDateFrom}
                placeholder="Data inicial"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="audit-date-to">Até</Label>
              <DatePicker
                id="audit-date-to"
                aria-label="Data final"
                value={dateTo}
                onChange={setDateTo}
                placeholder="Data final"
              />
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-4">
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="audit-target">Usuário-alvo (UUID parcial)</Label>
              <Input
                id="audit-target"
                placeholder="Ex.: acf8a83f"
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
              />
            </div>
          </div>
          {hasActiveFilters && (
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                {filtered.length} de {entries.length} registros nesta página
              </p>
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="h-4 w-4 mr-1" />
                Limpar filtros
              </Button>
            </div>
          )}
        </div>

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
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Shield}
            title="Nenhum resultado para os filtros aplicados"
            description="Ajuste ou limpe os filtros para ver mais registros."
            cta="Limpar filtros"
            onAction={clearFilters}
          />
        ) : (
          <TooltipProvider delayDuration={200}>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Quando</TableHead>
                    <TableHead className="min-w-[200px]">Ator</TableHead>
                    <TableHead>Ação</TableHead>
                    <TableHead className="min-w-[200px]">Usuário-alvo</TableHead>
                    <TableHead>Registro</TableHead>
                    <TableHead className="w-[100px] text-right">Detalhes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {formatDistanceToNow(new Date(e.created_at), { addSuffix: true, locale: ptBR })}
                      </TableCell>
                      <TableCell>
                        <PersonCell
                          uuid={e.actor_id}
                          name={e.actor_name}
                          email={e.actor_email}
                          fallbackLabel="— (sistema)"
                        />
                      </TableCell>
                      <TableCell>{actionBadge(e.action)}</TableCell>
                      <TableCell>
                        <PersonCell
                          uuid={e.target_user_id}
                          name={e.target_user_name}
                          email={e.target_user_email}
                        />
                      </TableCell>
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

            {showPagination && (
              <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  Mostrando <span className="font-medium text-foreground">{rangeStart}</span>–
                  <span className="font-medium text-foreground">{rangeEnd}</span> de{" "}
                  <span className="font-medium text-foreground">{totalCount}</span>
                </p>
                <Pagination className="mx-0 w-auto justify-end">
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        href="#"
                        onClick={(ev) => {
                          ev.preventDefault();
                          if (page > 1) setPage(page - 1);
                        }}
                        aria-disabled={page === 1}
                        className={page === 1 ? "pointer-events-none opacity-50" : ""}
                      />
                    </PaginationItem>
                    {pageList.map((p, idx) =>
                      p === "ellipsis" ? (
                        <PaginationItem key={`ellipsis-${idx}`}>
                          <PaginationEllipsis />
                        </PaginationItem>
                      ) : (
                        <PaginationItem key={p}>
                          <PaginationLink
                            href="#"
                            isActive={p === page}
                            onClick={(ev) => {
                              ev.preventDefault();
                              setPage(p);
                            }}
                          >
                            {p}
                          </PaginationLink>
                        </PaginationItem>
                      ),
                    )}
                    <PaginationItem>
                      <PaginationNext
                        href="#"
                        onClick={(ev) => {
                          ev.preventDefault();
                          if (page < totalPages) setPage(page + 1);
                        }}
                        aria-disabled={page === totalPages}
                        className={page === totalPages ? "pointer-events-none opacity-50" : ""}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            )}
          </TooltipProvider>
        )}
      </CardContent>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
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
                  <PersonBlock
                    uuid={selected.actor_id}
                    name={selected.actor_name}
                    email={selected.actor_email}
                  />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Usuário-alvo</p>
                  <PersonBlock
                    uuid={selected.target_user_id}
                    name={selected.target_user_name}
                    email={selected.target_user_email}
                  />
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
