import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { KPISkeleton } from "@/components/ui/skeletons";

export interface KpiCardProps {
  loading: boolean;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub: React.ReactNode;
  tone: "primary" | "success" | "warning" | "info";
}

export const KpiCard = React.forwardRef<HTMLDivElement, KpiCardProps>(function KpiCard(
  { loading, icon: Icon, label, value, sub, tone },
  ref,
) {
  const toneMap = {
    primary: { bg: "bg-primary/10", text: "text-primary" },
    success: { bg: "bg-success/10", text: "text-success" },
    warning: { bg: "bg-warning/10", text: "text-warning" },
    info: { bg: "bg-info/10", text: "text-info" },
  };
  const t = toneMap[tone];
  
  return (
    <Card
      ref={ref}
      role="article"
      aria-label={`${label}: ${value}`}
      className="shadow-card hover:shadow-md transition-shadow"
    >
      <CardContent className="p-6">
        {loading ? (
          <KPISkeleton className="border-0 shadow-none p-0" />
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-xl ${t.bg}`}>
                <Icon className={`h-6 w-6 ${t.text}`} />
              </div>
            </div>
            <p className="text-2xl font-bold tracking-tight">{value}</p>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mt-1">{label}</p>
            <div className="text-xs text-muted-foreground mt-2">{sub}</div>
          </>
        )}
      </CardContent>
    </Card>
  );
});

KpiCard.displayName = "KpiCard";
