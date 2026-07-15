import { parseLocalDate } from "@/lib/dates";

export type AlertBucket = "overdue" | "today" | "soon";

export const bucketMeta: Record<
  AlertBucket,
  { label: string; variant: "destructive" | "default" | "outline"; tone: string }
> = {
  overdue: { label: "Vencido", variant: "destructive", tone: "text-destructive" },
  today: { label: "Vence hoje", variant: "destructive", tone: "text-destructive" },
  soon: { label: "Próximos 7 dias", variant: "outline", tone: "text-warning" },
};

export function classifyDue(dueIso: string | null | undefined): AlertBucket | null {
  const dd = parseLocalDate(dueIso ?? null);
  if (!dd) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffMs = dd.getTime() - today.getTime();
  const diffDays = Math.round(diffMs / 86_400_000);
  if (diffDays < 0) return "overdue";
  if (diffDays === 0) return "today";
  if (diffDays <= 7) return "soon";
  return null;
}
