import { Badge } from "@/components/ui/badge";
import { parseLocalDate } from "@/lib/dates";

export function statusBadge(status: string) {
  switch (status) {
    case "active":
      return <Badge className="bg-success text-success-foreground">Em andamento</Badge>;
    case "closed":
      return <Badge variant="secondary">Concluído</Badge>;
    case "draft":
      return <Badge variant="outline">Rascunho</Badge>;
    case "pending":
      return <Badge variant="outline" className="border-warning text-warning">Pendente</Badge>;
    case "in_progress":
      return <Badge className="bg-info text-info-foreground">Em andamento</Badge>;
    case "submitted":
      return <Badge className="bg-success text-success-foreground">Enviada</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
}

export function daysUntil(dateStr: string): number {
  const date = parseLocalDate(dateStr);
  if (!date) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}
