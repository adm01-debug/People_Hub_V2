import { useMemo, useState } from "react";
import { Bell } from "lucide-react";
import { AppLayout } from "@/components/layout";
import { EmptyState } from "@/components/ui/empty-state";
import { useAuth } from "@/hooks/useAuth";
import { useTrainingsList } from "@/hooks/useTrainings";
import { HistoricoFilters } from "./notificacoes-historico/HistoricoFilters";
import { HistoricoHeader } from "./notificacoes-historico/HistoricoHeader";
import { HistoricoList } from "./notificacoes-historico/HistoricoList";
import { csvEscape, extractTrainingId } from "./notificacoes-historico/helpers";
import type { ProfileLite, ReadFilter } from "./notificacoes-historico/types";
import { useHistoryData } from "./notificacoes-historico/useHistoryData";

export default function NotificacoesHistorico() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const isManager = hasRole("gestor");
  const canAccess = isAdmin || isManager;

  const { trainings } = useTrainingsList();
  const { rows, profiles, loading } = useHistoryData(!!user && canAccess);

  const [query, setQuery] = useState("");
  const [trainingFilter, setTrainingFilter] = useState("all");
  const [studentFilter, setStudentFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [readFilter, setReadFilter] = useState<ReadFilter>("all");

  const typeOptions = useMemo(() => {
    const s = new Set<string>();
    rows.forEach((r) => s.add(r.type));
    return Array.from(s).sort();
  }, [rows]);

  const studentOptions = useMemo(() => {
    const s = new Set<string>();
    rows.forEach((r) => s.add(r.user_id));
    return Array.from(s)
      .map((id) => profiles.get(id))
      .filter((p): p is ProfileLite => Boolean(p))
      .sort((a, b) => a.full_name.localeCompare(b.full_name, "pt-BR"));
  }, [rows, profiles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (typeFilter !== "all" && r.type !== typeFilter) return false;
      if (studentFilter !== "all" && r.user_id !== studentFilter) return false;
      if (readFilter === "read" && !r.read) return false;
      if (readFilter === "unread" && r.read) return false;
      if (trainingFilter !== "all") {
        const tid = extractTrainingId(r.link);
        if (tid !== trainingFilter) return false;
      }
      if (q) {
        const hay = `${r.title} ${r.message ?? ""} ${profiles.get(r.user_id)?.full_name ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, profiles, query, trainingFilter, studentFilter, typeFilter, readFilter]);

  function handleExportCsv() {
    const header = ["data", "destinatario", "email", "tipo", "titulo", "mensagem", "lida", "link"];
    const lines = [header.join(",")];
    for (const r of filtered) {
      const p = profiles.get(r.user_id);
      lines.push(
        [
          new Date(r.created_at).toISOString(),
          csvEscape(p?.full_name ?? r.user_id),
          csvEscape(p?.email ?? ""),
          r.type,
          csvEscape(r.title),
          csvEscape(r.message ?? ""),
          r.read ? "sim" : "não",
          csvEscape(r.link ?? ""),
        ].join(","),
      );
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `historico-notificacoes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function clearFilters() {
    setQuery("");
    setTrainingFilter("all");
    setStudentFilter("all");
    setTypeFilter("all");
    setReadFilter("all");
  }

  if (!canAccess) {
    return (
      <AppLayout>
        <EmptyState
          icon={Bell}
          title="Acesso restrito"
          description="Apenas administradores e gestores podem visualizar o histórico de notificações."
        />
      </AppLayout>
    );
  }

  const activeFilters =
    (query ? 1 : 0) +
    (trainingFilter !== "all" ? 1 : 0) +
    (studentFilter !== "all" ? 1 : 0) +
    (typeFilter !== "all" ? 1 : 0) +
    (readFilter !== "all" ? 1 : 0);

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <HistoricoHeader
          isAdmin={isAdmin}
          canExport={filtered.length > 0}
          onExport={handleExportCsv}
        />
        <HistoricoFilters
          query={query}
          setQuery={setQuery}
          trainingFilter={trainingFilter}
          setTrainingFilter={setTrainingFilter}
          studentFilter={studentFilter}
          setStudentFilter={setStudentFilter}
          typeFilter={typeFilter}
          setTypeFilter={setTypeFilter}
          readFilter={readFilter}
          setReadFilter={setReadFilter}
          trainings={trainings}
          studentOptions={studentOptions}
          typeOptions={typeOptions}
          activeFilters={activeFilters}
          onClear={clearFilters}
        />
        <HistoricoList
          loading={loading}
          rows={rows}
          filtered={filtered}
          profiles={profiles}
          trainings={trainings}
        />
      </div>
    </AppLayout>
  );
}
