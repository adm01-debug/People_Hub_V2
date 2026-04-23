import { useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { NativeSelect } from "@/components/ui/native-select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ClearFiltersAction } from "@/components/filters/ClearFiltersAction";
import { useViewPreferences } from "@/hooks/useViewPreferences";
import { useAnnounce } from "@/hooks/useAnnounce";
import { RefreshCw } from "lucide-react";
import type { DevReportFilters } from "@/hooks/useDevelopmentReport";
import { toLocalDateString } from "@/lib/dates";

const PERIOD_OPTIONS = [
  { value: "7d", label: "Últimos 7 dias" },
  { value: "30d", label: "Últimos 30 dias" },
  { value: "90d", label: "Últimos 90 dias" },
  { value: "ytd", label: "Ano corrente" },
  { value: "custom", label: "Personalizado" },
];

interface Stored {
  period: string;
  from: string;
  to: string;
  department: string;
  ownerId: string;
}

const DEFAULTS: Stored = {
  period: "30d",
  from: "",
  to: "",
  department: "",
  ownerId: "",
};

function validateStored(raw: unknown): Stored | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.period !== "string") return null;
  return {
    period: r.period,
    from: typeof r.from === "string" ? r.from : "",
    to: typeof r.to === "string" ? r.to : "",
    department: typeof r.department === "string" ? r.department : "",
    ownerId: typeof r.ownerId === "string" ? r.ownerId : "",
  };
}

function computeRange(period: string, from: string, to: string): { from: string; to: string } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = toLocalDateString(today);
  if (period === "custom") {
    return { from: from || end, to: to || end };
  }
  const start = new Date(today);
  if (period === "7d") start.setDate(start.getDate() - 6);
  else if (period === "30d") start.setDate(start.getDate() - 29);
  else if (period === "90d") start.setDate(start.getDate() - 89);
  else if (period === "ytd") {
    start.setMonth(0);
    start.setDate(1);
  } else start.setDate(start.getDate() - 29);
  return { from: toLocalDateString(start), to: end };
}

interface Props {
  departments: string[];
  owners: { id: string; name: string }[];
  resultsCount: number;
  onChange: (filters: DevReportFilters) => void;
  onRefresh: () => void;
}

export function DevDashboardFilters({ departments, owners, resultsCount, onChange, onRefresh }: Props) {
  const announce = useAnnounce();
  const [searchParams, setSearchParams] = useSearchParams();
  const { values, setValues, restore } = useViewPreferences<Stored>(
    "dev-dashboard",
    DEFAULTS,
    validateStored,
  );

  // Initial URL → state hydration (URL wins on first mount).
  useEffect(() => {
    const fromUrl = searchParams.get("from");
    const toUrl = searchParams.get("to");
    const periodUrl = searchParams.get("period");
    const deptUrl = searchParams.get("dept");
    const ownerUrl = searchParams.get("owner");
    if (fromUrl || toUrl || periodUrl || deptUrl || ownerUrl) {
      setValues({
        period: periodUrl ?? values.period,
        from: fromUrl ?? values.from,
        to: toUrl ?? values.to,
        department: deptUrl ?? values.department,
        ownerId: ownerUrl ?? values.ownerId,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push state → URL + parent on any change.
  const range = useMemo(
    () => computeRange(values.period, values.from, values.to),
    [values.period, values.from, values.to],
  );

  useEffect(() => {
    const params: Record<string, string> = {};
    if (values.period !== "30d") params.period = values.period;
    if (values.period === "custom") {
      if (values.from) params.from = values.from;
      if (values.to) params.to = values.to;
    }
    if (values.department) params.dept = values.department;
    if (values.ownerId) params.owner = values.ownerId;
    setSearchParams(params, { replace: true });
    onChange({
      from: range.from,
      to: range.to,
      department: values.department,
      ownerId: values.ownerId,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, range.from, range.to]);

  // Announce results when filters change (debounced via effect tick)
  useEffect(() => {
    const t = setTimeout(() => {
      announce(`Filtro aplicado: ${resultsCount} resultados`, "polite");
    }, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultsCount, values.period, values.department, values.ownerId, values.from, values.to]);

  const hasActive =
    values.period !== DEFAULTS.period ||
    values.department !== "" ||
    values.ownerId !== "" ||
    (values.period === "custom" && (values.from !== "" || values.to !== ""));

  return (
    <div className="flex flex-col gap-3 rounded-lg border bg-card p-4 shadow-card">
      <div className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
        <div className="space-y-1.5">
          <Label htmlFor="dev-period">Período</Label>
          <NativeSelect
            id="dev-period"
            aria-label="Filtrar por período"
            value={values.period}
            options={PERIOD_OPTIONS}
            onValueChange={(v) => setValues((prev) => ({ ...prev, period: v }))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dev-dept">Departamento</Label>
          <NativeSelect
            id="dev-dept"
            aria-label="Filtrar por departamento"
            value={values.department}
            placeholder="Todos"
            options={departments.map((d) => ({ value: d, label: d }))}
            onValueChange={(v) => setValues((prev) => ({ ...prev, department: v }))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dev-owner">Responsável</Label>
          <NativeSelect
            id="dev-owner"
            aria-label="Filtrar por responsável"
            value={values.ownerId}
            placeholder="Todos"
            options={owners.map((o) => ({ value: o.id, label: o.name }))}
            onValueChange={(v) => setValues((prev) => ({ ...prev, ownerId: v }))}
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              onRefresh();
              announce("Dados atualizados", "polite");
            }}
          >
            <RefreshCw className="h-4 w-4 mr-1" /> Atualizar
          </Button>
          <ClearFiltersAction<Stored>
            current={values}
            describe={(v) => {
              const items: { label: string; value: string }[] = [];
              if (v.period !== DEFAULTS.period) {
                items.push({
                  label: "Período",
                  value: PERIOD_OPTIONS.find((p) => p.value === v.period)?.label ?? v.period,
                });
              }
              if (v.department) items.push({ label: "Departamento", value: v.department });
              if (v.ownerId) {
                const o = owners.find((x) => x.id === v.ownerId);
                items.push({ label: "Responsável", value: o?.name ?? v.ownerId });
              }
              return items;
            }}
            onClear={() => setValues(DEFAULTS)}
            onRestore={(snap) => restore(snap)}
            hasActiveFilters={hasActive}
          />
        </div>
      </div>
      {values.period === "custom" && (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="dev-from">De</Label>
            <input
              id="dev-from"
              type="date"
              value={values.from}
              onChange={(e) => setValues((prev) => ({ ...prev, from: e.target.value }))}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dev-to">Até</Label>
            <input
              id="dev-to"
              type="date"
              value={values.to}
              onChange={(e) => setValues((prev) => ({ ...prev, to: e.target.value }))}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            />
          </div>
        </div>
      )}
    </div>
  );
}
