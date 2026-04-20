import { Link } from "react-router-dom";
import { Pin, User, Target, MessageSquare, GraduationCap, Zap, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { usePinnedSearches } from "@/hooks/usePinnedSearches";
import type { RecentKind } from "@/hooks/useRecentSearches";
import { cn } from "@/lib/utils";

const ICONS: Record<RecentKind, typeof User> = {
  profile: User,
  objective: Target,
  feedback: MessageSquare,
  training: GraduationCap,
  command: Zap,
};

const TONES: Record<RecentKind, { bg: string; text: string }> = {
  profile: { bg: "bg-primary-light", text: "text-primary" },
  objective: { bg: "bg-info-light", text: "text-info" },
  feedback: { bg: "bg-success-light", text: "text-success" },
  training: { bg: "bg-warning-light", text: "text-warning" },
  command: { bg: "bg-muted", text: "text-foreground" },
};

export function PinnedShortcuts() {
  const { items, unpin } = usePinnedSearches();

  if (items.length === 0) return null;

  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Pin className="h-5 w-5 text-primary" />
            Atalhos fixados
          </CardTitle>
          <CardDescription>
            Itens fixados no Cmd+K — clique para abrir rapidamente
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {items.map((item) => {
            const Icon = ICONS[item.kind];
            const tone = TONES[item.kind];
            return (
              <div key={`${item.kind}-${item.id}`} className="group relative">
                <Link
                  to={item.path}
                  aria-label={`Abrir ${item.label}`}
                  className={cn(
                    "flex h-full flex-col gap-2 rounded-lg border bg-card p-3",
                    "hover:border-primary/40 hover:bg-muted/40 hover:shadow-md hover:-translate-y-0.5",
                    "transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  )}
                >
                  <div className={cn("inline-flex h-8 w-8 items-center justify-center rounded-md shrink-0", tone.bg)}>
                    <Icon className={cn("h-4 w-4", tone.text)} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.label}</p>
                    {item.sublabel && (
                      <p className="truncate text-xs text-muted-foreground">{item.sublabel}</p>
                    )}
                  </div>
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    unpin(item.id, item.kind);
                  }}
                  aria-label={`Desafixar ${item.label}`}
                  className="absolute right-1 top-1 h-6 w-6 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
