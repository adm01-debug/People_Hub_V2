import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Survey, ClimateMetrics } from "@/hooks/useClimate";
import { motion } from "framer-motion";

interface DimensionsTabProps {
  surveys: Survey[];
  metricsBySurvey: Record<string, ClimateMetrics>;
}

export function DimensionsTab({ surveys, metricsBySurvey }: DimensionsTabProps) {
  const dimensions = surveys
    .filter((s) => s.status !== "draft")
    .map((s) => {
      const m = metricsBySurvey[s.id];
      const sat = m?.satisfaction ?? 0;
      return {
        id: s.id,
        name: s.name,
        score: sat > 0 ? Math.min(100, Math.round((Number(sat) / 5) * 100)) : 0,
      };
    })
    .filter((d) => d.score > 0)
    .slice(0, 6);

  return (
    <Card className="shadow-card animated-border overflow-hidden">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg">Pontuação por Pesquisa</CardTitle>
        <CardDescription className="text-xs uppercase tracking-wider font-medium">
          Satisfação média normalizada (0-100)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {dimensions.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-10 italic">
            Nenhuma pesquisa com métricas disponíveis.
          </p>
        ) : (
          dimensions.map((dim, idx) => (
            <motion.div 
              key={dim.id} 
              className="space-y-2.5"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground/80 truncate pr-4">{dim.name}</span>
                <span className="text-sm font-bold text-primary tabular-nums">{dim.score}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-primary/10 overflow-hidden border border-primary/5">
                <motion.div 
                  className="h-full bg-gradient-to-r from-primary/80 to-primary shadow-[0_0_10px_rgba(var(--primary),0.3)]" 
                  initial={{ width: 0 }}
                  animate={{ width: `${dim.score}%` }}
                  transition={{ duration: 1, delay: idx * 0.1, ease: "easeOut" }}
                />
              </div>
            </motion.div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
