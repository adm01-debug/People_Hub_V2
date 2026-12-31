import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export interface FeatureCardItem {
  id: string;
  title: string;
  description?: string;
  at: string | null;
  link: string;
}

export interface FeatureCardProps {
  loading: boolean;
  icon: React.ComponentType<{ className?: string }>;
  tone: "primary" | "success" | "warning" | "info";
  title: string;
  subtitle?: string;
  href: string;
  primaryStat: { label: string; value: number };
  secondaryStat: { label: string; value: number };
  items: FeatureCardItem[];
  emptyMessage: string;
}

export function FeatureCard({
  loading,
  icon: Icon,
  tone,
  title,
  subtitle,
  href,
  primaryStat,
  secondaryStat,
  items,
  emptyMessage,
}: FeatureCardProps) {
  const toneMap = {
    primary: { bg: "bg-primary/10", text: "text-primary" },
    success: { bg: "bg-success/10", text: "text-success" },
    warning: { bg: "bg-warning/10", text: "text-warning" },
    info: { bg: "bg-info/10", text: "text-info" },
  };
  const t = toneMap[tone];

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 400, damping: 17 }}
    >
      <Card className="shadow-card hover:shadow-md transition-all h-full">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`p-3 rounded-xl ${t.bg} shrink-0`}>
              <Icon className={`h-6 w-6 ${t.text}`} />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-lg leading-tight">{title}</CardTitle>
              {subtitle && (
                <CardDescription className="truncate">{subtitle}</CardDescription>
              )}
            </div>
          </div>
          <Button variant="ghost" size="sm" asChild className="shrink-0">
            <Link to={href} aria-label={`Abrir ${title}`}>
              Abrir <ArrowRight className="h-4 w-4 ml-1" />
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border bg-muted/30 px-3 py-2">
            {loading ? (
              <Skeleton className="h-7 w-12" />
            ) : (
              <p className="text-2xl font-bold leading-tight">{primaryStat.value}</p>
            )}
            <p className="text-xs text-muted-foreground mt-0.5">{primaryStat.label}</p>
          </div>
          <div className="rounded-lg border bg-muted/30 px-3 py-2">
            {loading ? (
              <Skeleton className="h-7 w-12" />
            ) : (
              <p className="text-2xl font-bold leading-tight">{secondaryStat.value}</p>
            )}
            <p className="text-xs text-muted-foreground mt-0.5">{secondaryStat.label}</p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Próximos
          </p>
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <p className="text-sm text-muted-foreground py-2">{emptyMessage}</p>
          ) : (
            <AnimatePresence mode="popLayout">
              {items.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <Link
                    to={item.link}
                    className="flex items-start gap-2 rounded-md px-2 py-1.5 hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">{item.title}</p>
                      {item.description?.trim() && (
                        <p className="text-xs text-muted-foreground truncate">{item.description}</p>
                      )}
                    </div>
                    {item.at && (
                      <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
                        {format(new Date(item.at), "dd/MM HH:mm", { locale: ptBR })}
                      </span>
                    )}
                  </Link>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      </CardContent>
      </Card>
    </motion.div>
  );
}
