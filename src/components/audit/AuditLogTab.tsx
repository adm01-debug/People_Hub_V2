import { useEffect, useMemo, useRef, useState } from "react";
import { Shield, RefreshCw } from "lucide-react";
import { startOfDay, endOfDay } from "date-fns";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useSecurityAuditLog, type SecurityAuditEntry } from "@/hooks/useSecurityAuditLog";
import { useAnnounce } from "@/hooks/useAnnounce";
import { SecurityAuditActorDialog } from "./SecurityAuditActorDialog";
import { AuditFiltersBar } from "./audit-log/AuditFiltersBar";
import { AuditTable } from "./audit-log/AuditTable";
import { AuditPagination } from "./audit-log/AuditPagination";
import { AuditDetailsDialog } from "./audit-log/AuditDetailsDialog";
import { useAuditLogFilters } from "./audit-log/useAuditLogFilters";
import { useDebounced } from "./audit-log/useDebounced";

/**
 * Aba de Auditoria de Segurança — orquestrador enxuto.
 *
 * Estado + persistência: `useAuditLogFilters`.
 * UI modular: `./audit-log/*`.
 */
export function AuditLogTab() {
  const f = useAuditLogFilters();
  const announce = useAnnounce();

  // Debounce text inputs to avoid one RPC per keystroke
  const debouncedActor = useDebounced(f.actorEmail, 300);
  const debouncedTargetUser = useDebounced(f.targetUserId, 300);
  const debouncedTargetId = useDebounced(f.targetIdSearch, 300);

  // Hydrate initial page from URL once on mount.
  const initialPage = useMemo(() => {
    const raw = f.searchParams.get("auditPage");
    const n = raw ? parseInt(raw, 10) : 1;
    return Number.isFinite(n) && n >= 1 ? n : 1;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // For burst deep links, use raw ISO strings (don't snap to start/endOfDay)
  const dateFromIso = f.fromBurst && f.urlFrom
    ? f.urlFrom
    : f.dateFrom ? startOfDay(f.dateFrom).toISOString() : null;
  const dateToIso = f.fromBurst && f.urlTo
    ? f.urlTo
    : f.dateTo ? endOfDay(f.dateTo).toISOString() : null;

  const hookOptions = useMemo(
    () => ({
      pageSize: 25,
      action: f.actionFilter === "all" ? null : f.actionFilter,
      actorSearch: debouncedActor.trim() || null,
      targetTable: f.targetTable === "all" ? null : f.targetTable,
      targetIdSearch: debouncedTargetId.trim() || null,
      targetUserSearch: debouncedTargetUser.trim() || null,
      dateFrom: dateFromIso,
      dateTo: dateToIso,
      initialPage,
    }),
    [f.actionFilter, debouncedActor, f.targetTable, debouncedTargetId, debouncedTargetUser, dateFromIso, dateToIso, initialPage],
  );

  const {
    entries, loading, error, isAdmin, reload,
    page, pageSize, totalCount, totalPages, setPage,
  } = useSecurityAuditLog(hookOptions);

  const [selected, setSelected] = useState<SecurityAuditEntry | null>(null);
  const [drillActor, setDrillActor] = useState<{ id: string; name: string | null } | null>(null);

  const handleReload = () => {
    reload();
    announce("Auditoria recarregada");
  };

  // Sync page → URL (replace, no history bloat).
  // Depende do setter (estável) e não do objeto `f`, recriado a cada render:
  // usar `f` aqui reiniciava o efeito em todo render e alimentava um loop infinito.
  const { setSearchParams } = f;
  useEffect(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (page > 1) next.set("auditPage", String(page));
        else next.delete("auditPage");
        return next;
      },
      { replace: true },
    );
  }, [page, setSearchParams]);

  // Scroll to first highlighted row on mount
  const firstHighlightRef = useRef<HTMLTableRowElement | null>(null);
  const didScrollRef = useRef(false);
  useEffect(() => {
    if (didScrollRef.current) return;
    if (f.highlightIds.size === 0) return;
    if (!firstHighlightRef.current) return;
    firstHighlightRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    didScrollRef.current = true;
  }, [f.highlightIds, entries]);

  if (!isAdmin) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Auditoria de segurança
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
            <Shield className="h-5 w-5" />
            Auditoria de segurança
          </CardTitle>
          <CardDescription>
            Ações administrativas sensíveis. Registro append-only e à prova de adulteração.
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleReload}
          disabled={loading}
          aria-label="Recarregar auditoria"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Recarregar
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <AuditFiltersBar
          actionFilter={f.actionFilter}
          setActionFilter={f.setActionFilter}
          actorEmail={f.actorEmail}
          setActorEmail={f.setActorEmail}
          targetTable={f.targetTable}
          setTargetTable={f.setTargetTable}
          targetIdSearch={f.targetIdSearch}
          setTargetIdSearch={f.setTargetIdSearch}
          targetUserId={f.targetUserId}
          setTargetUserId={f.setTargetUserId}
          dateFrom={f.dateFrom}
          setDateFrom={f.setDateFrom}
          dateTo={f.dateTo}
          setDateTo={f.setDateTo}
          hasActiveFilters={f.hasActiveFilters}
          activeFilterCount={f.activeFilterCount}
          totalCount={totalCount}
          onClear={f.clearFilters}
          fromBurst={f.fromBurst}
          highlightCount={f.highlightIds.size}
        />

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
            icon={Shield}
            title={f.hasActiveFilters ? "Nenhum resultado para os filtros aplicados" : "Nenhum evento registrado"}
            description={
              f.hasActiveFilters
                ? "Ajuste ou limpe os filtros para ver mais registros."
                : "Ações administrativas sensíveis aparecerão aqui automaticamente."
            }
            cta={f.hasActiveFilters ? "Limpar filtros" : undefined}
            onAction={f.hasActiveFilters ? f.clearFilters : undefined}
          />
        ) : (
          <>
            <AuditTable
              entries={entries}
              loading={loading}
              highlightIds={f.highlightIds}
              firstHighlightRef={firstHighlightRef}
              onSelect={setSelected}
            />
            <AuditPagination
              page={page}
              totalPages={totalPages}
              totalCount={totalCount}
              pageSize={pageSize}
              setPage={setPage}
            />
          </>
        )}
      </CardContent>

      <AuditDetailsDialog
        selected={selected}
        onClose={() => setSelected(null)}
        onDrillActor={setDrillActor}
      />
      <SecurityAuditActorDialog
        open={drillActor !== null}
        onOpenChange={(v) => { if (!v) setDrillActor(null); }}
        actorId={drillActor?.id ?? null}
        actorName={drillActor?.name ?? null}
      />
    </Card>
  );
}
