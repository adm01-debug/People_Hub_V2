import { Link } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { RecentActivity } from "@/hooks/useDashboard";
import { MessageSquare, Target, Calendar, GraduationCap, ClipboardCheck } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const ACTIVITY_ICONS = {
  feedback: MessageSquare,
  kr_update: Target,
  one_on_one: Calendar,
  training: GraduationCap,
  evaluation: ClipboardCheck,
} as const;

interface ActivityListProps {
  loading: boolean;
  activities: RecentActivity[];
}

export function ActivityList({ loading, activities }: ActivityListProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-3 rounded-lg border">
            <Skeleton className="h-8 w-8 rounded-md" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (activities.length === 0) {
    return <p className="text-sm text-muted-foreground py-10 text-center">Sem atividades recentes</p>;
  }

  return (
    <div className="space-y-3">
      <AnimatePresence mode="popLayout" initial={false}>
        {activities.map((a, idx) => {
          const Icon = ACTIVITY_ICONS[a.kind];
          return (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Link
                to={a.link}
                aria-label={`${a.title}. ${a.description}`}
                className="flex items-start gap-4 p-4 rounded-xl border bg-card hover:bg-muted/40 hover:border-primary/40 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 group shadow-sm hover:shadow-md"
              >
                <div className="p-2.5 rounded-xl bg-primary/10 text-primary shrink-0 group-hover:scale-110 transition-transform shadow-sm">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate group-hover:text-primary transition-colors">{a.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{a.description}</p>
                </div>
                <span className="text-overline font-medium text-muted-foreground/60 whitespace-nowrap pt-1">
                  {formatDistanceToNow(new Date(a.at), { locale: ptBR, addSuffix: true })}
                </span>
              </Link>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
