import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { RateLimitHitEntry } from "@/hooks/useRateLimitHits";
import { PersonCell } from "@/components/audit/audit-log/PersonCells";

export function RateLimitTable({ entries }: { entries: RateLimitHitEntry[] }) {
  return (
    <TooltipProvider delayDuration={200}>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Quando</TableHead>
              <TableHead className="min-w-[180px]">Ator</TableHead>
              <TableHead className="min-w-[180px]">Destinatário</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Título</TableHead>
              <TableHead className="text-right">Hits</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((e) => (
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
                <TableCell>
                  <PersonCell
                    uuid={e.user_id}
                    name={e.recipient_name}
                    email={e.recipient_email}
                  />
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{e.type}</Badge>
                </TableCell>
                <TableCell className="text-sm max-w-xs truncate">{e.title}</TableCell>
                <TableCell className="text-right font-mono text-sm">{e.hit_count}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </TooltipProvider>
  );
}
