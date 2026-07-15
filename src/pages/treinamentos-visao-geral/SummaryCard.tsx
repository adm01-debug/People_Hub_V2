import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export type SummaryTone = "primary" | "destructive" | "warning" | "muted";

const toneClasses: Record<SummaryTone, string> = {
  primary: "bg-primary/10 text-primary",
  destructive: "bg-destructive/10 text-destructive",
  warning: "bg-warning/10 text-warning",
  muted: "bg-muted text-muted-foreground",
};

export function SummaryCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone: SummaryTone;
}) {
  return (
    <Card
      role="article"
      aria-label={`${label}: ${value}`}
      className="shadow-card hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
    >
      <CardContent className="p-4 flex items-center gap-4">
        <div className={`p-2 rounded-lg ${toneClasses[tone]}`}>
          <Icon className="h-5 w-5" aria-hidden />
        </div>
        <div>
          <p className="text-2xl font-bold tabular-nums">{value}</p>
          <p className="text-sm text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
