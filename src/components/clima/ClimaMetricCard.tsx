import { Card, CardContent } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";

interface ClimaMetricCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  suffix: string;
}

export function ClimaMetricCard({ label, value, icon: Icon, suffix }: ClimaMetricCardProps) {
  return (
    <Card className="shadow-card">
      <CardContent className="p-4 flex items-center gap-4">
        <div className="p-2 rounded-lg bg-primary-light">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div>
          <p className="text-2xl font-bold">
            {value}
            <span className="text-sm font-normal text-muted-foreground">{suffix}</span>
          </p>
          <p className="text-sm text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
