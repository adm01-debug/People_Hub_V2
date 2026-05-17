import { Card, CardContent } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";

interface ClimaMetricCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  suffix: string;
  delay?: number;
}

export function ClimaMetricCard({ label, value, icon: Icon, suffix, delay = 0 }: ClimaMetricCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      <Card className="shadow-card hover:shadow-md transition-all animated-border h-full group">
        <CardContent className="p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-primary/10 group-hover:bg-primary/20 transition-colors shrink-0">
            <Icon className="h-6 w-6 text-primary group-hover:scale-110 transition-transform" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-bold tracking-tight">
              {value}
              <span className="text-sm font-normal text-muted-foreground ml-1">{suffix}</span>
            </p>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mt-1 truncate">
              {label}
            </p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
