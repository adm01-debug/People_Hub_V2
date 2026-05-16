import { useMemo, useState } from "react";
import { CalendarClock } from "lucide-react";
import { AppLayout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { AgendaGroup } from "@/components/agenda/AgendaGroup";
import { useAgenda, bucketFor, type AgendaBucket, type AgendaItem, type AgendaKind } from "@/hooks/useAgenda";

type FilterKind = AgendaKind | "all";

const BUCKETS: { id: AgendaBucket; label: string }[] = [
  { id: "overdue", label: "Atrasado" },
  { id: "today", label: "Hoje" },
  { id: "tomorrow", label: "Amanhã" },
  { id: "next_7", label: "Próximos 7 dias" },
  { id: "next_30", label: "Próximos 30 dias" },
  { id: "later", label: "Mais tarde" },
];

export default function Agenda() {
  const [filter, setFilter] = useState<FilterKind>("all");
  const { items, loading } = useAgenda();

  const grouped = useMemo(() => {
    if (!items) return null;
    const filtered = filter === "all" ? items : items.filter((i: AgendaItem) => i.kind === filter);
    
    return BUCKETS.map((b) => ({
      ...b,
      items: filtered.filter((i: AgendaItem) => bucketFor(i) === b.id),
    })).filter((b) => b.items.length > 0);
  }, [items, filter]);

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-card p-6 rounded-2xl border shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-warning/10 text-warning">
              <CalendarClock className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Agenda</h1>
              <p className="text-muted-foreground">Suas reuniões e compromissos</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <NativeSelect
              value={filter}
              onValueChange={(v) => {
                if ('vibrate' in navigator) navigator.vibrate(5);
                setFilter(v as FilterKind);
              }}
              options={[
                { value: "all", label: "Todos os tipos" },
                { value: "one_on_one", label: "1:1s" },
                { value: "training", label: "Treinamentos" },
              ]}
              className="w-[180px] bg-background"
            />
          </div>
        </div>

        <div className="grid gap-6">
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <Skeleton className="h-6 w-1/4 mb-4" />
                    <Skeleton className="h-20 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : !grouped || grouped.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="Nada na agenda"
              description="Você não tem compromissos agendados para este filtro."
            />
          ) : (
            grouped.map((group) => (
              <AgendaGroup key={group.id} label={group.label} items={group.items} />
            ))
          )}
        </div>
      </div>
    </AppLayout>
  );
}
