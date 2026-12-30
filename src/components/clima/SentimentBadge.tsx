import { Smile, Meh, Frown, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type Sentiment = "positive" | "neutral" | "negative" | "loading" | "error";

interface SentimentBadgeProps {
  sentiment: Sentiment | undefined;
  className?: string;
}

const VARIANTS: Record<
  Exclude<Sentiment, "loading" | "error">,
  { label: string; icon: typeof Smile; classes: string }
> = {
  positive: {
    label: "Positivo",
    icon: Smile,
    classes: "bg-success/10 text-success border-success/20",
  },
  neutral: {
    label: "Neutro",
    icon: Meh,
    classes: "bg-muted text-muted-foreground border-border",
  },
  negative: {
    label: "Negativo",
    icon: Frown,
    classes: "bg-destructive/10 text-destructive border-destructive/20",
  },
};

export function SentimentBadge({ sentiment, className }: SentimentBadgeProps) {
  if (!sentiment || sentiment === "loading") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-overline font-medium text-muted-foreground",
          className,
        )}
        aria-label="Analisando sentimento"
      >
        <Loader2 className="h-3 w-3 animate-spin" />
        Analisando…
      </span>
    );
  }

  if (sentiment === "error") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-overline font-medium text-muted-foreground",
          className,
        )}
        title="Não foi possível analisar este comentário"
      >
        <Meh className="h-3 w-3" />
        —
      </span>
    );
  }

  const v = VARIANTS[sentiment];
  const Icon = v.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-overline font-medium",
        v.classes,
        className,
      )}
    >
      <Icon className="h-3 w-3" />
      {v.label}
    </span>
  );
}
