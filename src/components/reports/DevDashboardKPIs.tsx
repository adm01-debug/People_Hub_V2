import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GraduationCap, CheckCircle2, TrendingUp, Target, AlertTriangle } from "lucide-react";
import type { DevReportData } from "@/hooks/useDevelopmentReport";

interface Props {
  kpis: DevReportData["kpis"];
}

export function DevDashboardKPIs({ kpis }: Props) {
  const items = [
    { icon: GraduationCap, label: "Matrículas", value: kpis.enrollmentsCount, tone: "bg-primary/10 text-primary" },
    { icon: CheckCircle2, label: "Conclusões", value: kpis.completionsCount, tone: "bg-success/10 text-success" },
    { icon: TrendingUp, label: "Taxa média", value: `${kpis.completionRate}%`, tone: "bg-primary/10 text-primary" },
    { icon: Target, label: "Ações PDI", value: kpis.pdiCompletedCount, tone: "bg-success/10 text-success" },
    {
      icon: AlertTriangle,
      label: "PDI atrasadas",
      value: kpis.pdiOverdueCount,
      tone: "bg-destructive/10 text-destructive",
      destructive: kpis.pdiOverdueCount > 0,
    },
  ];

  return (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label} className="shadow-card hover:shadow-md transition-shadow">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`p-3 rounded-xl ${item.tone}`}>
                <Icon className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <dt className="text-overline font-bold uppercase tracking-wider text-muted-foreground truncate">{item.label}</dt>
                <dd className="text-2xl font-bold tracking-tight flex items-center gap-2">
                  {item.value}
                  {item.destructive && (
                    <Badge variant="destructive" className="text-overline">
                      atenção
                    </Badge>
                  )}
                </dd>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </dl>
  );
}
