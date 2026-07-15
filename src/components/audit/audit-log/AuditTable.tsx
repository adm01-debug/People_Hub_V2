import { forwardRef } from "react";
import { Eye } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { SecurityAuditEntry } from "@/hooks/useSecurityAuditLog";
import { PersonCell, actionBadge } from "./PersonCells";

interface AuditTableProps {
  entries: SecurityAuditEntry[];
  loading: boolean;
  highlightIds: Set<string>;
  firstHighlightRef: React.RefObject<HTMLTableRowElement>;
  onSelect: (e: SecurityAuditEntry) => void;
}

export const AuditTable = forwardRef<HTMLDivElement, AuditTableProps>(function AuditTable(
  { entries, loading, highlightIds, firstHighlightRef, onSelect },
  ref,
) {
  return (
    <TooltipProvider delayDuration={200}>
      <div
        ref={ref}
        className={`overflow-x-auto transition-opacity ${loading ? "opacity-60 cursor-wait pointer-events-none" : ""}`}
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Quando</TableHead>
              <TableHead className="min-w-[200px]">Ator</TableHead>
              <TableHead>Ação</TableHead>
              <TableHead>Tabela</TableHead>
              <TableHead className="min-w-[200px]">Usuário-alvo</TableHead>
              <TableHead>Alvo (ID)</TableHead>
              <TableHead className="w-[100px] text-right">Detalhes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((e, idx) => {
              const isHighlighted = highlightIds.has(e.id);
              const isFirstHighlighted =
                isHighlighted && entries.findIndex((x) => highlightIds.has(x.id)) === idx;
              return (
                <TableRow
                  key={e.id}
                  ref={isFirstHighlighted ? firstHighlightRef : undefined}
                  data-highlighted={isHighlighted ? "true" : undefined}
                  role="button"
                  tabIndex={0}
                  aria-label={`Ver detalhes do evento ${e.action} em ${new Date(e.created_at).toLocaleString("pt-BR")}`}
                  onClick={() => onSelect(e)}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter" || ev.key === " ") {
                      ev.preventDefault();
                      onSelect(e);
                    }
                  }}
                  className={cn(
                    "cursor-pointer transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                    isHighlighted && "bg-warning/10 border-l-2 border-l-warning",
                  )}
                >
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                    {formatDistanceToNow(new Date(e.created_at), { addSuffix: true, locale: ptBR })}
                  </TableCell>
                  <TableCell>
                    <PersonCell uuid={e.actor_id} name={e.actor_name} email={e.actor_email} fallbackLabel="— (sistema)" />
                  </TableCell>
                  <TableCell>{actionBadge(e.action)}</TableCell>
                  <TableCell className="text-xs font-mono text-muted-foreground">
                    {e.target_table ?? "—"}
                  </TableCell>
                  <TableCell>
                    <PersonCell uuid={e.target_user_id} name={e.target_user_name} email={e.target_user_email} />
                  </TableCell>
                  <TableCell className="text-xs font-mono text-muted-foreground">
                    {e.target_id ? <span title={e.target_id}>{e.target_id.slice(0, 8)}…</span> : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Eye className="inline-block h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </TooltipProvider>
  );
});
