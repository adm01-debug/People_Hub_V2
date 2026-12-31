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
import { ArrowLeft, ArrowUpDown, ChevronDown, ChevronUp, Download, RefreshCw, Search } from "lucide-react";
import { downloadCsv } from "@/lib/csv";
import { toLocalDateString } from "@/lib/dates";
import { useDebounce } from "@/hooks/useDebounce";
import {
  REPORT_EXPORT_MAX_ROWS,
  fetchReportExport,
  fetchReportPage,
  fetchReportSample,
  pickTextColumns,
  resolveViewName,
  type ReportSort,
} from "@/lib/reportQuery";
import { AppLayout } from "@/components/layout";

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

  // Estado de filtros declarado antes de qualquer early return (Rules of Hooks).
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(25);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<ReportSort | null>(null);
  const debouncedSearch = useDebounce(search, 350);

  const { data: def, isLoading: loadingDef } = useQuery({
    queryKey: ["report_def", code],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report_definitions")
        .select("id,code,name,description,category,query_view,columns_config")
        .eq("code", code ?? "")
        .eq("is_active", true)
        .maybeSingle();
      if (error) throw error;
      return data as ReportDefinition | null;
    },
    enabled: !!code,
  });

  const viewName = useMemo(() => resolveViewName(def?.query_view), [def]);
  const viewRejected = !!def?.query_view && !viewName;

  // Amostra de uma linha: define as colunas quando não há `columns_config` e
  // identifica quais delas aceitam `ilike` na busca server-side.
  const { data: sample } = useQuery({
    queryKey: ["report_sample", viewName],
    queryFn: () => fetchReportSample(viewName),
    enabled: !!viewName,
    staleTime: 5 * 60 * 1000,
  });

  const textColumns = useMemo(() => pickTextColumns(sample), [sample]);
  // Colunas reais da view: usadas para validar a ordenação antes de ir ao banco.
  const allColumns = useMemo(() => Object.keys(sample ?? {}), [sample]);

  const {
    data: pageData,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: [
      "report_rows",
      viewName,
      page,
      pageSize,
      debouncedSearch,
      textColumns.join(","),
      sort?.column ?? "",
      sort?.ascending ?? true,
    ],
    queryFn: () =>
      fetchReportPage({
        view: viewName,
        page,
        pageSize,
        search: debouncedSearch,
        textColumns,
        sort,
        allColumns,
      }),
    enabled: !!viewName,
    placeholderData: (prev) => prev,
    staleTime: 30 * 1000,
  });

  const rows = useMemo(() => pageData?.rows ?? [], [pageData]);
  const total = pageData?.total ?? 0;

  const logExec = useMutation({
    mutationFn: async (row_count: number) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !def) return;
      await supabase.from("report_executions").insert({
        definition_id: def.id,
        executed_by: user.id,
        parameters: { search: debouncedSearch },
        row_count,
        status: "success",
      });
    },
  });

  const columns = useMemo<Column[]>(() => def?.columns_config?.columns ?? [], [def]);

  const cols: Column[] = useMemo(
    () =>
      columns.length
        ? columns
        : Object.keys(sample ?? rows[0] ?? {}).map((k) => ({ key: k, label: k })),
    [columns, sample, rows],
  );

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);

  const [exporting, setExporting] = useState(false);

  /**
   * Ciclo de ordenação por coluna: asc -> desc -> sem ordenação. Só colunas
   * presentes na view são ordenáveis (as demais não existem no PostgREST).
   */
  const toggleSort = (key: string) => {
    if (allColumns.length > 0 && !allColumns.includes(key)) return;
    setPage(1);
    setSort((prev) => {
      if (!prev || prev.column !== key) return { column: key, ascending: true };
      if (prev.ascending) return { column: key, ascending: false };
      return null;
    });
  };

  const handleExport = async () => {
    if (!def || !viewName) return;
    setExporting(true);
    try {
      // Exporta o conjunto filtrado inteiro (não apenas a página visível).
      const all = await fetchReportExport({
        view: viewName,
        search: debouncedSearch,
        textColumns,
        sort,
        allColumns,
      });
      const csv = toCSV(all, cols);
      downloadCsv(`${def.code}-${toLocalDateString(new Date())}.csv`, csv);
      logExec.mutate(all.length);
      toast.success(
        all.length >= REPORT_EXPORT_MAX_ROWS
          ? `CSV exportado (limitado a ${REPORT_EXPORT_MAX_ROWS} linhas)`
          : `CSV exportado (${all.length} linhas)`,
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao exportar CSV");
    } finally {
      setExporting(false);
    }
  };


  if (loadingDef) {
    return (
      <AppLayout>
        <div className="text-muted-foreground">Carregando definição...</div>
      </AppLayout>
    );
  }
  if (!def) {
    return (
      <AppLayout>
        <div>Relatório não encontrado.</div>
      </AppLayout>
    );
  }
  if (viewRejected) {
    return (
      <AppLayout>
        <div className="text-sm text-destructive">
          Fonte de dados inválida para este relatório.
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-4">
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
            <Button size="sm" onClick={handleExport} disabled={exporting || total === 0}>
              <Download className="mr-2 h-4 w-4" /> {exporting ? "Exportando..." : "Exportar CSV"}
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

          {rows.length === 0 ? (
            <p className="text-muted-foreground text-sm">Sem dados para exibir.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {cols.map((c) => {
                      const sortable = allColumns.length === 0 || allColumns.includes(c.key);
                      const active = sort?.column === c.key;
                      return (
                        <TableHead key={c.key} className={sortable ? "p-0" : undefined}>
                          {sortable ? (
                            <button
                              type="button"
                              onClick={() => toggleSort(c.key)}
                              className="hover:text-foreground flex w-full items-center gap-1 px-4 py-3 text-left font-medium"
                              aria-label={`Ordenar por ${c.label}`}
                            >
                              {c.label}
                              {active ? (
                                sort?.ascending ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )
                              ) : (
                                <ArrowUpDown className="h-3 w-3 opacity-40" />
                              )}
                            </button>
                          ) : (
                            c.label
                          )}
                        </TableHead>
                      );
                    })}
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

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted-foreground text-xs">
              Página {currentPage} · {rows.length} de {total} linha(s){debouncedSearch ? " (filtrado)" : ""} · fonte <code>{def.query_view}</code>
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
    </AppLayout>
  );
}
