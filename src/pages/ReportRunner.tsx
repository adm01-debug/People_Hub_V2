import { useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { ArrowLeft, Download, RefreshCw, Search } from "lucide-react";

interface Column { key: string; label: string }
interface ReportDefinition {
  id: string;
  code: string;
  name: string;
  description: string | null;
  category: string;
  query_view: string;
  columns_config: { columns?: Column[] } | null;
}

function toCSV(rows: Record<string, unknown>[], cols: Column[]): string {
  const esc = (v: unknown) => {
    if (v === null || v === undefined) return "";
    const s = String(v).replace(/"/g, '""');
    return /[",\n]/.test(s) ? `"${s}"` : s;
  };
  const header = cols.map((c) => esc(c.label)).join(",");
  const body = rows.map((r) => cols.map((c) => esc(r[c.key])).join(",")).join("\n");
  return `${header}\n${body}`;
}

export default function ReportRunner() {
  const { code } = useParams<{ code: string }>();

  const { data: def, isLoading: loadingDef } = useQuery({
    queryKey: ["report_def", code],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report_definitions")
        .select("id,code,name,description,category,query_view,columns_config")
        .eq("code", code ?? "")
        .maybeSingle();
      if (error) throw error;
      return data as ReportDefinition | null;
    },
    enabled: !!code,
  });

  const viewName = useMemo(() => {
    if (!def?.query_view) return "";
    return def.query_view.includes(".") ? def.query_view.split(".").pop()! : def.query_view;
  }, [def]);

  const { data: rows = [], isFetching, refetch } = useQuery({
    queryKey: ["report_rows", viewName],
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any).from(viewName).select("*").limit(1000);
      if (error) throw error;
      return (data ?? []) as Record<string, unknown>[];
    },
    enabled: !!viewName,
  });

  const logExec = useMutation({
    mutationFn: async (row_count: number) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !def) return;
      await supabase.from("report_executions").insert({
        definition_id: def.id,
        executed_by: user.id,
        parameters: {},
        row_count,
        status: "success",
      });
    },
  });

  const columns: Column[] = def?.columns_config?.columns ?? [];

  const handleExport = () => {
    if (!def) return;
    const csv = toCSV(rows, columns.length ? columns : Object.keys(rows[0] ?? {}).map((k) => ({ key: k, label: k })));
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${def.code}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    logExec.mutate(rows.length);
    toast.success("CSV exportado");
  };

  if (loadingDef) return <div className="p-6 text-muted-foreground">Carregando definição...</div>;
  if (!def) return <div className="p-6">Relatório não encontrado.</div>;

  const cols: Column[] = columns.length
    ? columns
    : Object.keys(rows[0] ?? {}).map((k) => ({ key: k, label: k }));

  return (
    <div className="container mx-auto max-w-6xl space-y-4 p-6">
      <Button variant="ghost" size="sm" asChild>
        <Link to="/admin/integracoes"><ArrowLeft className="mr-2 h-4 w-4" /> Voltar</Link>
      </Button>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              {def.name}
              <Badge variant="outline">{def.category}</Badge>
            </CardTitle>
            {def.description && (
              <p className="text-muted-foreground mt-1 text-sm">{def.description}</p>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} /> Atualizar
            </Button>
            <Button size="sm" onClick={handleExport} disabled={!rows.length}>
              <Download className="mr-2 h-4 w-4" /> Exportar CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="text-muted-foreground text-sm">Sem dados para exibir.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {cols.map((c) => (
                      <TableHead key={c.key}>{c.label}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r, i) => (
                    <TableRow key={i}>
                      {cols.map((c) => (
                        <TableCell key={c.key}>{String(r[c.key] ?? "")}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          <p className="text-muted-foreground mt-3 text-xs">
            {rows.length} linha(s) · fonte <code>{def.query_view}</code>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
