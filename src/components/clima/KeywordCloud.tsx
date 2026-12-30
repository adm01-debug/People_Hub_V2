import { Cloud, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { KeywordTerm } from "@/hooks/useKeywordCloud";

interface KeywordCloudProps {
  terms: KeywordTerm[];
  loading: boolean;
}

// Map count → Tailwind text size + opacity class. Pure tokens, no inline styles.
function bucket(count: number, min: number, max: number): { size: string; weight: string; tone: string } {
  if (max === min) return { size: "text-base", weight: "font-medium", tone: "text-primary/80" };
  const t = (count - min) / (max - min); // 0..1
  if (t > 0.8) return { size: "text-3xl", weight: "font-bold", tone: "text-primary" };
  if (t > 0.6) return { size: "text-2xl", weight: "font-semibold", tone: "text-primary/90" };
  if (t > 0.4) return { size: "text-xl", weight: "font-semibold", tone: "text-primary/80" };
  if (t > 0.2) return { size: "text-lg", weight: "font-medium", tone: "text-foreground/80" };
  return { size: "text-sm", weight: "font-medium", tone: "text-muted-foreground" };
}

export function KeywordCloud({ terms, loading }: KeywordCloudProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-8 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  if (terms.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-8 text-center text-sm text-muted-foreground">
        <Cloud className="h-6 w-6" />
        Sem palavras-chave suficientes para gerar a nuvem.
      </div>
    );
  }

  const counts = terms.map((t) => t.count);
  const min = Math.min(...counts);
  const max = Math.max(...counts);

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 px-2 py-4">
      {terms.map((t) => {
        const b = bucket(t.count, min, max);
        return (
          <span
            key={t.term}
            title={`${t.term} • ${t.count} ${t.count === 1 ? "menção" : "menções"}`}
            className={cn(
              "inline-flex items-baseline gap-1 leading-none transition-colors hover:text-primary",
              b.size,
              b.weight,
              b.tone,
            )}
          >
            {t.term}
            <span className="text-overline font-normal text-muted-foreground">·{t.count}</span>
          </span>
        );
      })}
    </div>
  );
}
