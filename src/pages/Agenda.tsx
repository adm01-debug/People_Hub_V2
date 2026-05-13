import { useMemo, useState } from "react";
import { CalendarClock, GraduationCap, Users } from "lucide-react";
import { AppLayout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
  { id: "this-week", label: "Esta semana" },
  { id: "upcoming", label: "Próximos" },
];

export default function Agenda() {
  const [filter, setFilter] = useState<FilterKind>("all");
  const { data: items, loading } = useAgenda();

  const grouped = useMemo(() => {
    if (!items) return null;
    const filtered = filter === "all" ? items : items.filter((i) => i.kind === filter);
    
    return BUCKETS.map((b) => ({
      ...b,
      items: filtered.filter((i) => bucketFor(i) === b.id),
    })).filter((b) => b.items.length > 0);
  }, [items, filter]);

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Agenda</h1>
            <p className="text-muted-foreground">Suas reuniões e compromissos</p>
          </div>
          <div className="flex items-center gap-2">
            <NativeSelect
              value={filter}
              onValueChange={(v) => setFilter(v as FilterKind)}
              options={[
                { value: "all", label: "Todos os tipos" },
                { value: "one-on-one", label: "1:1s" },
                { value: "evaluation", label: "Avaliações" },
                { value: "training", label: "Treinamentos" },
              ]}
              className="w-[180px]"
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
              <AgendaGroup key={group.id} title={group.label} items={group.items} />
            ))
          )}
        </div>
      </div>
    </AppLayout>
  );
}
