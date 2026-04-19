import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Survey, ClimateMetrics } from "@/hooks/useClimate";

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
        name: s.name,
        score: sat > 0 ? Math.min(100, Math.round((Number(sat) / 5) * 100)) : 0,
      };
    })
    .filter((d) => d.score > 0)
    .slice(0, 6);

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle>Pontuação por pesquisa</CardTitle>
        <CardDescription>Satisfação média (escala 1-5 normalizada para 0-100)</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {dimensions.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            Nenhuma pesquisa com perguntas de escala respondida.
          </p>
        ) : (
          dimensions.map((dim) => (
            <div key={dim.name} className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{dim.name}</span>
                <span className="text-sm font-semibold text-primary">{dim.score}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                <div className="h-full bg-primary" style={{ width: `${dim.score}%` }} />
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
