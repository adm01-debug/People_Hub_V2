import { Link } from "react-router-dom";
import { GraduationCap, CalendarClock, ArrowRight, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { AgendaItem as AgendaItemType } from "@/hooks/useAgenda";

interface AgendaItemProps {
  item: AgendaItemType;
}

export function AgendaItem({ item }: AgendaItemProps) {
  const Icon = item.kind === "training" ? GraduationCap : CalendarClock;

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
    >
      <Link
        to={item.link}
      className={cn(
        "flex items-center gap-4 px-4 py-4 rounded-xl border transition-all group shadow-sm",
        "hover:shadow-md hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        item.isOverdue
          ? "border-destructive/30 bg-destructive/5 hover:bg-destructive/10"
          : "border-border bg-card hover:bg-muted/5",
      )}
    >
      <div
        className={cn(
          "flex-shrink-0 h-12 w-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110",
          item.isOverdue
            ? "bg-destructive/10 text-destructive shadow-[0_0_10px_rgba(var(--destructive),0.1)]"
            : item.kind === "training"
            ? "bg-primary/10 text-primary shadow-[0_0_10px_rgba(var(--primary),0.1)]"
            : "bg-info/10 text-info shadow-[0_0_10px_rgba(var(--info),0.1)]",
        )}
      >
        {item.isOverdue ? (
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        ) : (
          <Icon className="h-6 w-6" aria-hidden="true" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-semibold text-base text-foreground truncate">{item.title}</p>
          {item.isOverdue && (
            <Badge variant="destructive" className="text-overline px-1.5 py-0">
              Atrasado
            </Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground truncate">
          {item.description}
        </p>
        {item.kind === "training" && typeof item.progress === "number" && (
          <Progress
            value={item.progress}
            className="h-1.5 mt-3 max-w-xs"
            aria-label={`Progresso: ${item.progress}%`}
          />
        )}
      </div>

      <ArrowRight
        className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
        aria-hidden="true"
      />
      </Link>
    </motion.div>
  );
}
