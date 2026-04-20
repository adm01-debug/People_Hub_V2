import { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, TrendingUp } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  Legend,
} from "recharts";
import { CartesianGrid } from "./recharts-fixes";
import type { FeedbackWithRelations } from "@/hooks/useFeedbacks";

const TYPE_LABEL: Record<string, string> = {
  praise: "Elogio",
  constructive: "Construtivo",
  suggestion: "Sugestão",
  request: "Pedido",
};

const TYPE_COLORS: Record<string, string> = {
  praise: "hsl(142 70% 45%)",
  constructive: "hsl(210 90% 55%)",
  suggestion: "hsl(38 92% 50%)",
  request: "hsl(270 60% 55%)",
};

interface Props {
  feedbacks?: FeedbackWithRelations[] | null;
  userId?: string;
}

export function FeedbackCharts({ feedbacks: feedbacksProp, userId }: Props) {
  const feedbacks = Array.isArray(feedbacksProp) ? feedbacksProp : [];
  const byType = useMemo(() => {
    const map: Record<string, number> = { praise: 0, constructive: 0, suggestion: 0, request: 0 };
    feedbacks.forEach((f) => {
      map[f.type] = (map[f.type] || 0) + 1;
    });
    return Object.entries(map).map(([type, count]) => ({
      tipo: TYPE_LABEL[type],
      total: count,
      fill: TYPE_COLORS[type],
    }));
  }, [feedbacks]);

  const weekly = useMemo(() => {
    // Last 8 weeks
    const now = new Date();
    const weeks: { label: string; start: number; end: number }[] = [];
    for (let i = 7; i >= 0; i--) {
      const end = new Date(now);
      end.setDate(now.getDate() - i * 7);
      end.setHours(23, 59, 59, 999);
      const start = new Date(end);
      start.setDate(end.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      weeks.push({
        label: `${String(start.getDate()).padStart(2, "0")}/${String(start.getMonth() + 1).padStart(2, "0")}`,
        start: start.getTime(),
        end: end.getTime(),
      });
    }
    return weeks.map((w) => {
      const inWeek = feedbacks.filter((f) => {
        const t = new Date(f.created_at).getTime();
        return t >= w.start && t <= w.end;
      });
      const sent = userId ? inWeek.filter((f) => f.from_id === userId).length : 0;
      const received = userId ? inWeek.filter((f) => f.to_id === userId).length : 0;
      return { semana: w.label, total: inWeek.length, enviados: sent, recebidos: received };
    });
  }, [feedbacks, userId]);

  const hasData = feedbacks.length > 0;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" />
            Feedbacks por tipo
          </CardTitle>
          <CardDescription>Distribuição dos feedbacks visíveis para você</CardDescription>
        </CardHeader>
        <CardContent>
          {!hasData ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={byType}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="tipo" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <Tooltip
                  cursor={{ fill: "hsl(var(--muted) / 0.3)" }}
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                  }}
                />
                <Bar dataKey="total" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Evolução semanal
          </CardTitle>
          <CardDescription>Últimas 8 semanas — enviados vs recebidos</CardDescription>
        </CardHeader>
        <CardContent>
          {!hasData ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={weekly}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="semana" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                  }}
                />
                <Legend />
                <Line type="monotone" dataKey="enviados" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="recebidos" stroke="hsl(142 70% 45%)" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function EmptyChart() {
  return (
    <div className="h-[280px] flex items-center justify-center text-sm text-muted-foreground">
      Sem dados para exibir ainda.
    </div>
  );
}
