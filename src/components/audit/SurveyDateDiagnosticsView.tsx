/**
 * Tela admin-only de inspeção das datas (`start_date` / `end_date`) das
 * pesquisas de clima. Mostra exatamente a string YYYY-MM-DD persistida no
 * Postgres (sem reformatar) e marca divergências de round-trip
 * `parseLocalDate → toLocalDateString` — útil para auditar regressões de
 * fuso ao reabrir pesquisas para edição.
 *
 * Acesso via Configurações → Auditoria → ?view=survey-dates.
 */
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, RefreshCw, CheckCircle2, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useSurveyDateDiagnostics } from "@/hooks/useSurveyDateDiagnostics";

const STATUS_LABEL: Record<string, string> = {
  draft: "Rascunho",
  active: "Ativa",
  closed: "Encerrada",
};

export function SurveyDateDiagnosticsView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { rows, loading, error, driftCount, reload } = useSurveyDateDiagnostics();

  const handleBack = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("view");
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={handleBack} className="gap-1">
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
          <div>
            <h2 className="text-xl font-semibold">Diagnóstico de datas — Pesquisas de Clima</h2>
            <p className="text-sm text-muted-foreground">
              Mostra <code className="text-xs">start_date</code> e <code className="text-xs">end_date</code>{" "}
              brutos do banco (YYYY-MM-DD) e marca divergência se o round-trip de fuso shiftar.
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={reload} disabled={loading} className="gap-1">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Recarregar
        </Button>
      </div>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {driftCount === 0 ? (
              <CheckCircle2 className="h-5 w-5 text-success" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-destructive" />
            )}
            Status do round-trip
          </CardTitle>
          <CardDescription>
            {loading
              ? "Carregando pesquisas…"
              : driftCount === 0
                ? `Todas as ${rows.length} pesquisa(s) preservam as datas após parseLocalDate → toLocalDateString.`
                : `${driftCount} pesquisa(s) com drift de fuso detectado de um total de ${rows.length}.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div
              role="alert"
              className="p-3 rounded-md border border-destructive/40 bg-destructive/10 text-sm text-destructive"
            >
              Falha ao carregar: {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : rows.length === 0 && !error ? (
            <EmptyState
              icon={CheckCircle2}
              title="Nenhuma pesquisa encontrada"
              description="Crie uma pesquisa em /clima para inspecionar as datas aqui."
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pesquisa</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="font-mono">start_date</TableHead>
                    <TableHead className="font-mono">end_date</TableHead>
                    <TableHead>Round-trip</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.id} className={r.ok ? "" : "bg-destructive/5"}>
                      <TableCell>
                        <div className="font-medium">{r.name}</div>
                        <div className="text-xs text-muted-foreground font-mono">{r.id}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{STATUS_LABEL[r.status] ?? r.status}</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-sm">{r.start_date}</TableCell>
                      <TableCell className="font-mono text-sm">{r.end_date}</TableCell>
                      <TableCell>
                        {r.ok ? (
                          <Badge variant="outline" className="gap-1 border-success/40 text-success">
                            <CheckCircle2 className="h-3 w-3" />
                            OK
                          </Badge>
                        ) : (
                          <div className="space-y-1">
                            <Badge variant="destructive" className="gap-1">
                              <AlertTriangle className="h-3 w-3" />
                              Drift
                            </Badge>
                            {r.diffs.map((d) => (
                              <div key={d.field} className="text-xs font-mono text-destructive">
                                {d.field}: salvo <strong>{d.saved}</strong> →{" "}
                                recalculado <strong>{d.recomputed}</strong>
                              </div>
                            ))}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
