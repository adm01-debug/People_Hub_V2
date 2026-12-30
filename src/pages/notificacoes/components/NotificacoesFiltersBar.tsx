import type { MutableRefObject } from "react";
import { Info, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatLocalDateBR, parseLocalDate, toLocalDateString } from "@/lib/dates";
import { CountBadge } from "./CountBadge";
import type { DateRange, SortOrder } from "../types";

interface Props {
  query: string;
  setQuery: (v: string) => void;
  dateRange: DateRange;
  setDateRange: (v: DateRange) => void;
  sort: SortOrder;
  setSort: (v: SortOrder) => void;
  unreadOnly: boolean;
  setUnreadOnly: (v: boolean) => void;
  customFrom: string | null;
  customTo: string | null;
  setCustomFrom: (v: string | null) => void;
  setCustomTo: (v: string | null) => void;
  isCustomRangeInvalid: boolean;
  wasInvalidRef: MutableRefObject<boolean>;
  loading: boolean;
  rangeCount: number;
  unreadCountInScope: number;
  announce: (msg: string) => void;
}

export function NotificacoesFiltersBar({
  query,
  setQuery,
  dateRange,
  setDateRange,
  sort,
  setSort,
  unreadOnly,
  setUnreadOnly,
  customFrom,
  customTo,
  setCustomFrom,
  setCustomTo,
  isCustomRangeInvalid,
  wasInvalidRef,
  loading,
  rangeCount,
  unreadCountInScope,
  announce,
}: Props) {
  const unreadOnlyDescId = "unread-only-description";
  const unreadOnlyCountText = loading
    ? "Carregando notificações…"
    : unreadOnly
      ? unreadCountInScope === 0
        ? "Nenhuma notificação não lida no escopo atual"
        : `${unreadCountInScope} ${unreadCountInScope === 1 ? "notificação não lida" : "notificações não lidas"} no escopo atual`
      : "Filtro desativado — mostrando todas as notificações";

  return (
    <div className="flex flex-col md:flex-row md:items-center gap-3 flex-wrap">
      <div className="relative flex-1 min-w-[200px]">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por título ou mensagem..."
          className="pl-9"
          aria-label="Buscar notificações"
        />
      </div>
      <div className="flex items-center gap-3 shrink-0 flex-wrap">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 shrink-0">
            <NativeSelect
              value={dateRange}
              onValueChange={(v) => setDateRange(v as DateRange)}
              aria-label="Filtrar por período"
              triggerClassName="h-9 w-[180px]"
              options={[
                { value: "all", label: "Todo período" },
                { value: "7d", label: "Últimos 7 dias" },
                { value: "30d", label: "Últimos 30 dias" },
                { value: "90d", label: "Últimos 90 dias" },
                { value: "custom", label: "Personalizado" },
              ]}
            />
            {loading ? (
              <Skeleton className="h-5 w-8 rounded-full" aria-hidden="true" />
            ) : (
              <Badge
                variant="secondary"
                className="h-5 min-w-5 px-1.5 text-overline tabular-nums"
                aria-label={
                  unreadOnly
                    ? `${rangeCount} ${rangeCount === 1 ? "notificação não lida" : "notificações não lidas"} no período`
                    : `${rangeCount} ${rangeCount === 1 ? "notificação" : "notificações"} no período`
                }
              >
                {rangeCount}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Switch
              id="unread-only"
              checked={unreadOnly}
              onCheckedChange={setUnreadOnly}
              aria-label="Apenas não lidas"
              aria-describedby={unreadOnlyDescId}
            />
            <Label htmlFor="unread-only" className="text-sm cursor-pointer flex items-center">
              Apenas não lidas
              {unreadOnly && <CountBadge count={unreadCountInScope} loading={loading} />}
            </Label>
            {unreadOnly && !loading && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
                    aria-label="Sobre a contagem"
                  >
                    <Info className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs text-xs">
                  A contagem considera os filtros atuais (busca, categoria e período).
                </TooltipContent>
              </Tooltip>
            )}
            <span id={unreadOnlyDescId} className="sr-only" aria-live="polite">
              {unreadOnlyCountText}
            </span>
          </div>
        </div>
        <NativeSelect
          value={sort}
          onValueChange={(v) => setSort(v as SortOrder)}
          aria-label="Ordenar notificações"
          triggerClassName="h-9 w-[160px]"
          options={[
            { value: "newest", label: "Mais recentes" },
            { value: "oldest", label: "Mais antigas" },
          ]}
        />
        {dateRange === "custom" && (
          <CustomRangeControls
            customFrom={customFrom}
            customTo={customTo}
            setCustomFrom={setCustomFrom}
            setCustomTo={setCustomTo}
            isCustomRangeInvalid={isCustomRangeInvalid}
            wasInvalidRef={wasInvalidRef}
            announce={announce}
          />
        )}
      </div>
    </div>
  );
}

interface RangeProps {
  customFrom: string | null;
  customTo: string | null;
  setCustomFrom: (v: string | null) => void;
  setCustomTo: (v: string | null) => void;
  isCustomRangeInvalid: boolean;
  wasInvalidRef: MutableRefObject<boolean>;
  announce: (msg: string) => void;
}

function CustomRangeControls({
  customFrom,
  customTo,
  setCustomFrom,
  setCustomTo,
  isCustomRangeInvalid,
  wasInvalidRef,
  announce,
}: RangeProps) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <div className="flex items-center gap-1 flex-wrap" role="group" aria-label="Atalhos de intervalo">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9"
          onClick={() => {
            const today = toLocalDateString(new Date());
            setCustomFrom(today);
            setCustomTo(today);
            announce("Intervalo definido para hoje");
          }}
        >
          Hoje
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9"
          onClick={() => {
            const end = new Date();
            const start = new Date();
            start.setDate(start.getDate() - 29);
            setCustomFrom(toLocalDateString(start));
            setCustomTo(toLocalDateString(end));
            announce("Intervalo definido para os últimos 30 dias");
          }}
        >
          Últimos 30 dias
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9"
          onClick={() => {
            const now = new Date();
            const start = new Date(now.getFullYear(), now.getMonth(), 1);
            const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
            setCustomFrom(toLocalDateString(start));
            setCustomTo(toLocalDateString(end));
            announce("Intervalo definido para este mês");
          }}
        >
          Este mês
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9"
          onClick={() => {
            const now = new Date();
            const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const end = new Date(now.getFullYear(), now.getMonth(), 0);
            setCustomFrom(toLocalDateString(start));
            setCustomTo(toLocalDateString(end));
            announce("Intervalo definido para o mês passado");
          }}
        >
          Mês passado
        </Button>
      </div>
      <DatePicker
        value={parseLocalDate(customFrom) ?? undefined}
        onChange={(d) => setCustomFrom(d ? toLocalDateString(d) : null)}
        placeholder="De"
        aria-label="Data inicial"
        aria-invalid={isCustomRangeInvalid || undefined}
        aria-describedby={isCustomRangeInvalid ? "custom-range-error" : undefined}
        className="h-9 w-[170px]"
      />
      <span className="text-sm text-muted-foreground" aria-hidden="true">
        →
      </span>
      <DatePicker
        value={parseLocalDate(customTo) ?? undefined}
        onChange={(d) => setCustomTo(d ? toLocalDateString(d) : null)}
        placeholder="Até"
        aria-label="Data final"
        aria-invalid={isCustomRangeInvalid || undefined}
        aria-describedby={isCustomRangeInvalid ? "custom-range-error" : undefined}
        className="h-9 w-[170px]"
      />
      {(customFrom || customTo) && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-9"
          onClick={() => {
            setCustomFrom(null);
            setCustomTo(null);
            wasInvalidRef.current = false;
            announce("Datas do intervalo personalizado limpas");
          }}
        >
          Limpar
        </Button>
      )}
      {(customFrom || customTo) && !isCustomRangeInvalid && (
        <span
          className="text-sm text-muted-foreground basis-full sm:basis-auto"
          aria-live="polite"
          data-testid="custom-range-summary"
        >
          {customFrom && customTo
            ? `De ${formatLocalDateBR(customFrom)} até ${formatLocalDateBR(customTo)}`
            : customFrom
              ? `A partir de ${formatLocalDateBR(customFrom)}`
              : `Até ${formatLocalDateBR(customTo)}`}
        </span>
      )}
      {isCustomRangeInvalid && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9"
          onClick={() => {
            const prevFrom = customFrom;
            const prevTo = customTo;
            setCustomFrom(prevTo);
            setCustomTo(prevFrom);
            announce("Datas invertidas: De e Até foram trocados");
          }}
          aria-label="Inverter datas: trocar De e Até"
          data-testid="custom-range-swap"
        >
          Inverter datas
        </Button>
      )}
      {isCustomRangeInvalid && (
        <p
          id="custom-range-error"
          role="alert"
          data-testid="custom-range-error"
          className="text-sm font-medium text-destructive basis-full sm:basis-auto"
        >
          Intervalo inválido: a data inicial ({formatLocalDateBR(customFrom)}) é posterior à final (
          {formatLocalDateBR(customTo)}). Ajuste para aplicar o filtro ou use "Inverter datas".
        </p>
      )}
    </div>
  );
}
