import { useEffect, useMemo, useRef } from "react";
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
  const containerRef = useRef<HTMLDivElement>(null);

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

  const usingFallback = safeData === FALLBACK;
  const hasEnoughVertices = safeData.length >= MIN_VERTICES;

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    if (!hasEnoughVertices) return;

    const raf = requestAnimationFrame(() => {
      const node = containerRef.current;
      // jsdom / unmounted: silencia para evitar falso positivo em testes.
      if (!node || node.children.length === 0) return;

      const hasAngleAxis = !!node.querySelector(".recharts-polar-angle-axis");
      const hasRadiusAxis = !!node.querySelector(".recharts-polar-radius-axis");

      if (!hasAngleAxis || !hasRadiusAxis) {
        console.warn(
          "[PerformanceRadarChart] Radar montado sem eixos esperados:",
          {
            hasAngleAxis,
            hasRadiusAxis,
            dataLength: safeData.length,
            usingFallback,
            sample: safeData.slice(0, 2),
          },
        );
        console.trace(
          "[PerformanceRadarChart] Stack do componente que renderizou o Radar:",
        );
      }
    });

    return () => cancelAnimationFrame(raf);
  }, [safeData, hasEnoughVertices, usingFallback]);

  if (!hasEnoughVertices) {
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
    <div ref={containerRef}>
      <ResponsiveContainer width="100%" height={300}>
        <RadarChart data={safeData} cx="50%" cy="50%" outerRadius="80%">
          <PolarGrid stroke="hsl(var(--border))" />
          <PolarAngleAxis dataKey="subject" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
          <Radar
            name="Desempenho"
            dataKey="score"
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
    </div>
  );
}
