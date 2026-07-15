import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { CleanupExplainLogEntry } from "@/hooks/useCleanupDiagnostics";
import { fmtMs, fmtNum } from "./format";

function betterNum(a: number | null, b: number | null): "a" | "b" | null {
  if (a == null || b == null) return null;
  if (a < b) return "a";
  if (a > b) return "b";
  return null;
}

export function CompareView({ a, b }: { a: CleanupExplainLogEntry; b: CleanupExplainLogEntry }) {
  const rows: Array<{ label: string; aVal: string; bVal: string; better?: "a" | "b" | null }> = [
    {
      label: "Índice usado",
      aVal: a.index_scan_used ? "✓ Index Scan" : "⚠ Seq Scan",
      bVal: b.index_scan_used ? "✓ Index Scan" : "⚠ Seq Scan",
      better: a.index_scan_used === b.index_scan_used ? null : a.index_scan_used ? "a" : "b",
    },
    { label: "Total Cost", aVal: fmtNum(a.total_cost), bVal: fmtNum(b.total_cost), better: betterNum(a.total_cost, b.total_cost) },
    { label: "Tempo real", aVal: fmtMs(a.actual_time_ms), bVal: fmtMs(b.actual_time_ms), better: betterNum(a.actual_time_ms, b.actual_time_ms) },
    { label: "Buffers (read)", aVal: fmtNum(a.shared_buffers_read), bVal: fmtNum(b.shared_buffers_read), better: betterNum(a.shared_buffers_read, b.shared_buffers_read) },
  ];

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Comparando captura de <strong>{new Date(a.created_at).toLocaleString("pt-BR")}</strong> com{" "}
        <strong>{new Date(b.created_at).toLocaleString("pt-BR")}</strong>.
      </p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Métrica</TableHead>
            <TableHead>A</TableHead>
            <TableHead>B</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.label}>
              <TableCell className="font-medium">{r.label}</TableCell>
              <TableCell className={r.better === "a" ? "text-success font-semibold" : ""}>{r.aVal}</TableCell>
              <TableCell className={r.better === "b" ? "text-success font-semibold" : ""}>{r.bVal}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
