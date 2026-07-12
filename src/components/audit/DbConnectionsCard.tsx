import { Plug, RefreshCw, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useDbConnectionsStats } from "@/hooks/useDbConnectionsStats";
import { cn } from "@/lib/utils";

function pct(part: number, total: number) {
  if (total <= 0) return 0;
  return (part / total) * 100;
}

export function DbConnectionsCard() {
  const { stats, loading, error, isAdmin, reload } = useDbConnectionsStats();

  if (!isAdmin) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plug className="h-5 w-5" />
            Conexões ao banco
          </CardTitle>
          <CardDescription>Apenas administradores podem visualizar este registro.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const usagePct = stats ? pct(stats.total, stats.max_connections) : 0;
  const saturationWarning = usagePct >= 70;

  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Plug className="h-5 w-5" />
            Conexões ao banco
          </CardTitle>
          <CardDescription>
            Uso atual do pool de conexões e distribuição por aplicação cliente.
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={() => reload()} disabled={loading}>
          <RefreshCw className={cn("h-4 w-4 mr-2", loading && "animate-spin")} />
          Atualizar
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Total / Máximo</p>
            <p className="text-2xl font-semibold mt-1">
              {stats ? `${stats.total} / ${stats.max_connections}` : "—"}
            </p>
            <p className={cn("text-xs mt-1", saturationWarning ? "text-destructive" : "text-muted-foreground")}>
              {stats ? `${usagePct.toFixed(1)}% do pool` : "—"}
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Ativas</p>
            <p className="text-2xl font-semibold mt-1">{stats?.active ?? "—"}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Ociosas</p>
            <p className="text-2xl font-semibold mt-1">{stats?.idle ?? "—"}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Idle in tx / Em espera</p>
            <p className="text-2xl font-semibold mt-1">
              {stats ? `${stats.idle_in_transaction} / ${stats.waiting}` : "—"}
            </p>
          </div>
        </div>

        {saturationWarning && stats && (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
            <AlertTriangle className="h-4 w-4 text-destructive mt-0.5" />
            <p>
              Uso de conexões acima de 70% ({usagePct.toFixed(1)}%). Considere revisar clientes que
              mantêm conexões ociosas ou aumentar o tamanho do pool.
            </p>
          </div>
        )}

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">Erro ao carregar: {error}</p>
        ) : !stats || stats.by_application.length === 0 ? (
          <EmptyState
            icon={Plug}
            title="Sem conexões ativas"
            description="Nenhuma aplicação conectada no momento."
          />
        ) : (
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Top aplicações
            </p>
            {stats.by_application.map((app) => {
              const p = pct(app.cnt, stats.total);
              return (
                <div key={app.application_name} className="flex items-center gap-3">
                  <span className="font-mono text-xs w-56 truncate" title={app.application_name}>
                    {app.application_name}
                  </span>
                  <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${Math.min(100, p).toFixed(1)}%` }}
                    />
                  </div>
                  <span className="text-xs font-mono text-muted-foreground w-16 text-right">
                    {app.cnt} ({p.toFixed(0)}%)
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
