import { ChevronRight, Inbox } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import type { EvaluationWithRelations } from "@/hooks/evaluations.types";
import { statusBadge } from "./helpers";

interface Props {
  loading: boolean;
  items: EvaluationWithRelations[];
  onOpen: (id: string) => void;
}

export function TodoTab({ loading, items, onOpen }: Props) {
  if (loading) return <Skeleton className="h-32 w-full" />;
  if (items.length === 0)
    return (
      <EmptyState
        icon={Inbox}
        title="Nenhuma avaliação pendente"
        description="Você está em dia! Aguarde novas avaliações deste ciclo."
      />
    );
  return (
    <>
      {items.map((ev) => (
        <Card
          key={ev.id}
          className="shadow-card hover:shadow-lg transition-all hover:-translate-y-0.5 border-l-4 border-l-transparent hover:border-l-primary group"
        >
          <CardContent className="p-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarFallback className="bg-primary-light text-primary text-xs">
                  {ev.evaluee?.full_name?.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">{ev.evaluee?.full_name}</p>
                <p className="text-sm text-muted-foreground capitalize">
                  Avaliação {ev.type} • {ev.cycle?.name}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {statusBadge(ev.status)}
              <Button size="sm" onClick={() => onOpen(ev.id)}>
                Avaliar <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </>
  );
}
