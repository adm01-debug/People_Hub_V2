import { AlertTriangle, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { DatePicker } from "@/components/ui/date-picker";
import { ACTION_OPTIONS, TARGET_TABLE_OPTIONS } from "./constants";

interface FiltersBarProps {
  actionFilter: string;
  setActionFilter: (v: string) => void;
  actorEmail: string;
  setActorEmail: (v: string) => void;
  targetTable: string;
  setTargetTable: (v: string) => void;
  targetIdSearch: string;
  setTargetIdSearch: (v: string) => void;
  targetUserId: string;
  setTargetUserId: (v: string) => void;
  dateFrom: Date | undefined;
  setDateFrom: (v: Date | undefined) => void;
  dateTo: Date | undefined;
  setDateTo: (v: Date | undefined) => void;
  hasActiveFilters: boolean;
  activeFilterCount: number;
  totalCount: number;
  onClear: () => void;
  fromBurst: boolean;
  highlightCount: number;
}

export function AuditFiltersBar(props: FiltersBarProps) {
  const {
    actionFilter, setActionFilter, actorEmail, setActorEmail,
    targetTable, setTargetTable, targetIdSearch, setTargetIdSearch,
    targetUserId, setTargetUserId, dateFrom, setDateFrom, dateTo, setDateTo,
    hasActiveFilters, activeFilterCount, totalCount, onClear,
    fromBurst, highlightCount,
  } = props;

  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="audit-action">Ação</Label>
          <NativeSelect id="audit-action" aria-label="Filtrar por ação" options={ACTION_OPTIONS} value={actionFilter} onValueChange={setActionFilter} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="audit-actor">Ator (nome ou email)</Label>
          <Input id="audit-actor" placeholder="Buscar por ator…" value={actorEmail} onChange={(e) => setActorEmail(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="audit-target-table">Tabela-alvo</Label>
          <NativeSelect id="audit-target-table" aria-label="Filtrar por tabela-alvo" options={TARGET_TABLE_OPTIONS} value={targetTable} onValueChange={setTargetTable} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="audit-target-id">ID do registro (UUID parcial)</Label>
          <Input id="audit-target-id" placeholder="Ex.: a1b2c3d4" value={targetIdSearch} onChange={(e) => setTargetIdSearch(e.target.value)} />
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        <div className="space-y-1.5 md:col-span-2">
          <Label htmlFor="audit-target">Usuário-alvo (nome, email ou UUID parcial)</Label>
          <Input id="audit-target" placeholder="Buscar por usuário-alvo…" value={targetUserId} onChange={(e) => setTargetUserId(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="audit-date-from">De</Label>
          <DatePicker id="audit-date-from" aria-label="Data inicial" value={dateFrom} onChange={setDateFrom} placeholder="Data inicial" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="audit-date-to">Até</Label>
          <DatePicker id="audit-date-to" aria-label="Data final" value={dateTo} onChange={setDateTo} placeholder="Data final" />
        </div>
      </div>
      {hasActiveFilters && (
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="secondary">
              {activeFilterCount} {activeFilterCount === 1 ? "filtro ativo" : "filtros ativos"}
            </Badge>
            <p className="text-xs text-muted-foreground">
              Buscando em todo o histórico — {totalCount.toLocaleString("pt-BR")}{" "}
              {totalCount === 1 ? "evento corresponde" : "eventos correspondem"}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClear}>
            <X className="h-4 w-4 mr-1" />
            Limpar todos
          </Button>
        </div>
      )}
      {fromBurst && (
        <div role="status" className="flex items-center justify-between gap-3 flex-wrap rounded-md border border-warning/40 bg-warning/10 px-3 py-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-warning" />
            <p className="text-sm">
              Filtrando por alerta de burst —{" "}
              <span className="font-medium">
                {highlightCount} {highlightCount === 1 ? "evento destacado" : "eventos destacados"}
              </span>
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClear}>
            <X className="h-4 w-4 mr-1" />
            Limpar filtros
          </Button>
        </div>
      )}
    </div>
  );
}
