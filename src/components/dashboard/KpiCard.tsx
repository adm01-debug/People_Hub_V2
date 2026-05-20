import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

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
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 400, damping: 17 }}
    >
      <Card
        ref={ref}
        role="article"
        aria-label={`${label}: ${value}`}
        className="shadow-card hover:shadow-lg transition-all h-full animated-border group/kpi border-muted/40"
      >
        <CardContent className="p-6">
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-12 w-12 rounded-xl" />
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-4 w-32" />
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-xl ${t.bg} group-hover/kpi:scale-110 transition-transform duration-300`}>
                <Icon className={`h-6 w-6 ${t.text}`} />
              </div>
            </div>
            <AnimatePresence mode="wait">
              <motion.p 
                key={value}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-2xl font-bold tracking-tight group-hover/kpi:text-primary transition-colors"
              >
                {value}
              </motion.p>
            </AnimatePresence>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mt-1">{label}</p>
            <div className="text-xs text-muted-foreground mt-2">{sub}</div>
          </>
        )}
        </CardContent>
      </Card>
    </motion.div>
  );
});

KpiCard.displayName = "KpiCard";
