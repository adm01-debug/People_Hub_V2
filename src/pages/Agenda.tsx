import { useMemo, useState } from "react";
import { CalendarClock, GraduationCap, Users } from "lucide-react";
import { AppLayout } from "@/components/layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { AgendaGroup } from "@/components/agenda/AgendaGroup";
import { useAgenda, bucketFor, type AgendaBucket, type AgendaItem, type AgendaKind } from "@/hooks/useAgenda";

type FilterKind = AgendaKind | "all";

const BUCKETS: { id: AgendaBucket; label: string }[] = [
  { id: "overdue", label: "Atrasados" },
  { id: "today", label: "Hoje" },
  { id: "tomorrow", label: "Amanhã" },
  { id: "next_7", label: "Próximos 7 dias" },
  { id: "next_30", label: "Próximos 30 dias" },
  { id: "later", label: "Mais adiante" },
];

export default function Agenda() {
  const [filterKind, setFilterKind] = useState<FilterKind>("all");
  const [windowDays, setWindowDays] = useState<number>(30);

  const { loading, items, error } = useAgenda({
    filterKind,
    windowDays,
  });

  const grouped = useMemo(() => {
    const map = new Map<AgendaBucket, AgendaItem[]>();
    BUCKETS.forEach((b) => map.set(b.id, []));
    for (const item of items) {
      const bucket = bucketFor(item);
      map.get(bucket)!.push(item);
    }
    return map;
  }, [items]);

  const totalShown = items.length;

  return (
    <AppLayout>
      <div className="space-y-6 max-w-5xl mx-auto animate-fade-in">
        <header className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <CalendarClock className="h-6 w-6 text-primary" aria-hidden="true" />
              Agenda
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Treinamentos pendentes e reuniões 1:1 em uma visão única.
            </p>
          </div>
        </header>

        <Card className="shadow-card overflow-hidden">
          <div className="bg-muted/30 px-6 py-4 border-b">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-primary" />
              Refinar Agenda
            </h3>
          </div>
          <CardContent className="p-6 grid gap-6 md:grid-cols-3">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                Tipo de compromisso
              </label>
              <NativeSelect
                aria-label="Filtrar por tipo"
                value={filterKind}
                onValueChange={(v) => setFilterKind(v as FilterKind)}
                options={[
                  { value: "all", label: "Tudo (Treinos + 1:1)" },
                  { value: "training", label: "Apenas Treinamentos" },
                  { value: "one_on_one", label: "Apenas Reuniões 1:1" },
                ]}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                Janela de tempo
              </label>
              <NativeSelect
                aria-label="Filtrar por período"
                value={String(windowDays)}
                onValueChange={(v) => setWindowDays(Number(v))}
                options={[
                  { value: "7", label: "Próxima semana" },
                  { value: "30", label: "Próximos 30 dias" },
                  { value: "60", label: "Próximos 60 dias" },
                ]}
              />
            </div>
            <div className="flex flex-col justify-end">
              <div className="bg-primary/5 rounded-lg px-4 py-2 border border-primary/10 flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                <p className="text-xs font-medium text-primary">
                  {loading
                    ? "Sincronizando..."
                    : `${totalShown} ${totalShown === 1 ? "item localizado" : "itens localizados"}`}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {error && (
          <Card className="border-destructive/30">
            <CardContent className="pt-6">
              <p className="text-sm text-destructive">
                Erro ao carregar agenda: {error}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => window.location.reload()}
              >
                Recarregar
              </Button>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-lg" />
            ))}
          </div>
        ) : totalShown === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <EmptyState
                icon={
                  filterKind === "training"
                    ? GraduationCap
                    : filterKind === "one_on_one"
                    ? Users
                    : CalendarClock
                }
                illustration="sparkles"
                title="Sua agenda está em dia"
                description="Nenhum treinamento pendente nem reunião 1:1 nos próximos dias dentro do filtro selecionado."
              />
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {BUCKETS.map((b) => (
              <AgendaGroup
                key={b.id}
                label={b.label}
                items={grouped.get(b.id) ?? []}
                tone={b.id === "overdue" ? "destructive" : "default"}
              />
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
