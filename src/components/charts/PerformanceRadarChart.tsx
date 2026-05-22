import { useEffect, useMemo, useRef } from "react";
import {
  RadarChart,
  Radar,
  ResponsiveContainer,
  Tooltip,
  PolarAngleAxis,
  PolarRadiusAxis,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import { Info } from "lucide-react";
import { PolarGrid } from "./recharts-fixes";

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

  // Quando não há avaliações suficientes, renderizamos o radar com eixos
  // zerados (FALLBACK) e uma mensagem explicativa sobreposta — em vez de
  // esconder o gráfico atrás de um EmptyState. Isso evita o erro de
  // axis-identity do Recharts (que precisa de >= 3 vértices) e mantém o
  // contexto visual do card.
  const isEmpty = usingFallback || !hasEnoughVertices;
  const chartData = hasEnoughVertices ? safeData : FALLBACK;

  return (
    <div ref={containerRef} className="relative">
      <ResponsiveContainer width="100%" height={300} debounce={100}>
        <RadarChart data={chartData} cx="50%" cy="50%" outerRadius="80%">
          <PolarGrid stroke="hsl(var(--border))" />
          <PolarAngleAxis
            dataKey="subject"
            tick={{
              fill: isEmpty
                ? "hsl(var(--muted-foreground) / 0.6)"
                : "hsl(var(--muted-foreground))",
              fontSize: 12,
            }}
          />
          <PolarRadiusAxis
            angle={30}
            domain={[0, 100]}
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
          />
          <Radar
            name="Desempenho"
            dataKey="score"
            stroke={isEmpty ? "hsl(var(--muted-foreground))" : "hsl(var(--primary))"}
            fill={isEmpty ? "hsl(var(--muted-foreground))" : "hsl(var(--primary))"}
            fillOpacity={isEmpty ? 0.1 : 0.3}
            strokeWidth={isEmpty ? 1 : 2}
            strokeDasharray={isEmpty ? "4 4" : undefined}
            isAnimationActive={!isEmpty}
          />
          {!isEmpty && (
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
              }}
            />
          )}
        </RadarChart>
      </ResponsiveContainer>
      <AnimatePresence>
        {isEmpty && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute inset-0 flex items-center justify-center px-4"
          >
            <div className="pointer-events-auto max-w-[260px] rounded-lg border border-border bg-background/90 px-4 py-3 text-center shadow-sm backdrop-blur-sm">
              <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                <Info className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium text-foreground">
                Ainda não há avaliações
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Quando você receber avaliações de competências, o radar mostrará seus resultados aqui.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
