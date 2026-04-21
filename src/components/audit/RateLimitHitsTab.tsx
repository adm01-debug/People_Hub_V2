import { AlertTriangle, RefreshCw } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useRateLimitHits, type RateLimitHitEntry } from "@/hooks/useRateLimitHits";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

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
          <span className="text-xs font-mono text-muted-foreground cursor-help">
            {uuid.slice(0, 8)}…
          </span>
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

export function RateLimitHitsTab() {
  const { entries, loading, error, isAdmin, reload } = useRateLimitHits({ limit: 100 });

  if (!isAdmin) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Limites de notificação atingidos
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
            <AlertTriangle className="h-5 w-5" />
            Limites de notificação atingidos
          </CardTitle>
          <CardDescription>
            Tentativas que excederam 20 notificações/minuto. Útil para detectar loops ou abuso.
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
            icon={AlertTriangle}
            title="Nenhum limite atingido"
            description="Quando alguém ultrapassar 20 notificações por minuto, aparecerá aqui."
          />
        ) : (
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
                  {entries.map((e: RateLimitHitEntry) => (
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
        )}
      </CardContent>
    </Card>
  );
}
