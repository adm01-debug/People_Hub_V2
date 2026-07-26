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
import { downloadCsv } from "@/lib/csv";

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

/**
 * Allowlist de identificadores de fonte de dados.
 *
 * `query_view` vem do banco (`report_definitions`) e é interpolado num
 * `.from()` dinâmico. Restringir ao prefixo `v_` garante que apenas views
 * analíticas — nunca tabelas operacionais — sejam legíveis por esta tela,
 * mesmo que uma definição de relatório seja adulterada.
 */
const SAFE_VIEW_RE = /^v_[a-z0-9_]{1,60}$/;

export default function ReportRunner() {
  const { code } = useParams<{ code: string }>();

  // Estado de filtros declarado antes de qualquer early return (Rules of Hooks).
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(25);
  const [page, setPage] = useState(1);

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
    const bare = def.query_view.includes(".")
      ? def.query_view.split(".").pop()!
      : def.query_view;
    return SAFE_VIEW_RE.test(bare) ? bare : "";
  }, [def]);

  const viewRejected = !!def?.query_view && !viewName;

  const { data: rows = [], isFetching, refetch } = useQuery({
    queryKey: ["report_rows", viewName],
    queryFn: async () => {
      // View dinâmica validada pela allowlist acima; o client não tem tipo
      // estático para nomes computados, daí o cast pontual e explícito.
      const client = supabase as unknown as {
        from: (v: string) => {
          select: (c: string) => {
            limit: (n: number) => Promise<{ data: unknown; error: { message: string } | null }>;
          };
        };
      };
      const { data, error } = await client.from(viewName).select("*").limit(1000);
      if (error) throw error;
      return asArray<Record<string, unknown>>(data);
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

  const cols: Column[] = useMemo(
    () =>
      columns.length
        ? columns
        : Object.keys(rows[0] ?? {}).map((k) => ({ key: k, label: k })),
    [columns, rows],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      cols.some((c) => String(r[c.key] ?? "").toLowerCase().includes(q)),
    );
  }, [rows, search, cols]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(
    () => filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filtered, currentPage, pageSize],
  );

  const handleExport = () => {
    if (!def) return;
    const csv = toCSV(rows, cols);
    downloadCsv(`${def.code}-${new Date().toISOString().slice(0, 10)}.csv`, csv);
    logExec.mutate(rows.length);
    toast.success("CSV exportado");
  };

  if (loadingDef) return <div className="p-6 text-muted-foreground">Carregando definição...</div>;
  if (!def) return <div className="p-6">Relatório não encontrado.</div>;
  if (viewRejected) {
    return (
      <div className="p-6 text-sm text-destructive">
        Fonte de dados inválida para este relatório.
      </div>
    );
  }


  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      cols.some((c) => String(r[c.key] ?? "").toLowerCase().includes(q)),
    );
  }, [rows, search, cols]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(
    () => filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filtered, currentPage, pageSize],
  );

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
            <Button size="sm" onClick={handleExport} disabled={!filtered.length}>
              <Download className="mr-2 h-4 w-4" /> Exportar CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="text-muted-foreground absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Buscar em todas as colunas..."
                className="pl-8"
                aria-label="Filtrar linhas"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-xs">Por página:</span>
              <NativeSelect
                value={String(pageSize)}
                onValueChange={(v) => { setPageSize(Number(v)); setPage(1); }}
                options={[
                  { value: "25", label: "25" },
                  { value: "50", label: "50" },
                  { value: "100", label: "100" },
                ]}
                triggerClassName="h-9 w-[90px]"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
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
                  {paged.map((r, i) => (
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

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted-foreground text-xs">
              {filtered.length} de {rows.length} linha(s) · fonte <code>{def.query_view}</code>
            </p>
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  Anterior
                </Button>
                <span className="text-xs">
                  {currentPage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  Próxima
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
