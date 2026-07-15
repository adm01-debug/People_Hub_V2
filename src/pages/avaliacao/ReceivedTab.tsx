import { Eye, Inbox } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import type { EvaluationWithRelations } from "@/hooks/evaluations.types";

interface Props {
  loading: boolean;
  items: EvaluationWithRelations[];
  onOpen: (id: string) => void;
}

export function ReceivedTab({ loading, items, onOpen }: Props) {
  if (loading) return <Skeleton className="h-32 w-full" />;
  if (items.length === 0)
    return (
      <EmptyState
        icon={Inbox}
        title="Nenhuma avaliação recebida"
        description="Quando suas avaliações forem enviadas, aparecerão aqui."
      />
    );
  return (
    <>
      {items.map((ev) => (
        <Card
          key={ev.id}
          className="shadow-card hover:shadow-lg transition-all hover:-translate-y-0.5 border-l-4 border-l-transparent hover:border-l-success"
        >
          <CardContent className="p-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarFallback className="bg-success-light text-success text-xs">
                  {ev.evaluator?.full_name?.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">De: {ev.evaluator?.full_name}</p>
                <p className="text-sm text-muted-foreground capitalize">
                  {ev.type} • {ev.cycle?.name}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-2xl font-bold text-primary">
                  {ev.overall_score?.toFixed(1) || "—"}
                </p>
                <p className="text-xs text-muted-foreground">Score</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => onOpen(ev.id)}>
                <Eye className="h-4 w-4 mr-1" /> Ver
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </>
  );
}
