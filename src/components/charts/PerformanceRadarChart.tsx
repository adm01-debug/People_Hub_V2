import { useMemo } from "react";
import {
  RadarChart,
  Radar,
  ResponsiveContainer,
  Tooltip,
  PolarAngleAxis,
  PolarRadiusAxis,
} from "recharts";
import { Radar as RadarIcon } from "lucide-react";
import { PolarGrid } from "./recharts-fixes";
import { EmptyState } from "@/components/ui/empty-state";

export interface CompetencyDatum {
  subject: string;
  score: number;
  fullMark: number;
}

const FALLBACK: CompetencyDatum[] = [
  { subject: "Liderança", score: 0, fullMark: 100 },
  { subject: "Comunicação", score: 0, fullMark: 100 },
  { subject: "Técnico", score: 0, fullMark: 100 },
  { subject: "Equipe", score: 0, fullMark: 100 },
  { subject: "Inovação", score: 0, fullMark: 100 },
  { subject: "Resultados", score: 0, fullMark: 100 },
];

const MIN_VERTICES = 3;

interface Props {
  data?: CompetencyDatum[] | null;
}

export function PerformanceRadarChart({ data }: Props = {}) {
  const safeData = useMemo<CompetencyDatum[]>(() => {
    if (!Array.isArray(data)) return FALLBACK;
    const filtered = data.filter(
      (item): item is CompetencyDatum =>
        !!item &&
        typeof item.subject === "string" &&
        item.subject.trim().length > 0 &&
        Number.isFinite(item.score),
    );
    return filtered.length > 0 ? filtered : FALLBACK;
  }, [data]);

  if (safeData.length < MIN_VERTICES) {
    return (
      <EmptyState
        icon={RadarIcon}
        title="Sem dados suficientes"
        description={`O radar precisa de pelo menos ${MIN_VERTICES} competências para ser exibido.`}
        className="h-[300px] py-8"
      />
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <RadarChart data={safeData} cx="50%" cy="50%" outerRadius="80%">
        <PolarGrid stroke="hsl(var(--border))" />
        <PolarAngleAxis dataKey="subject" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
        <Radar
          name="Desempenho"
          dataKey="score"
          data={safeData}
          stroke="hsl(var(--primary))"
          fill="hsl(var(--primary))"
          fillOpacity={0.3}
          strokeWidth={2}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px",
          }}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}
