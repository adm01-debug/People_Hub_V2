import { AlertTriangle, Medal, Trophy } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useLearningLeaderboard } from "@/hooks/useLearningPaths";

const medalColor = ["text-warning", "text-muted-foreground", "text-accent"];

export function RankingAprendizagemTab() {
  const { rows, loading, error } = useLearningLeaderboard(15);

  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-12 text-center text-muted-foreground" role="alert">
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-destructive opacity-70" aria-hidden />
        <p className="text-sm text-destructive">Não foi possível carregar o ranking.</p>
        <p className="mt-1 text-xs">{error}</p>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        <Trophy className="mx-auto mb-3 h-10 w-10 opacity-50" aria-hidden />
        <p>Ainda não há pontuação registrada.</p>
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {rows.map((row, index) => (
        <li
          key={row.user_id}
          className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
        >
          <span className="w-6 text-center text-sm font-semibold text-muted-foreground">
            {index < 3 ? (
              <Medal className={cn("mx-auto h-4 w-4", medalColor[index])} aria-hidden />
            ) : (
              index + 1
            )}
          </span>
          <Avatar className="h-9 w-9">
            <AvatarImage src={row.avatar_url ?? undefined} alt="" />
            <AvatarFallback>{row.full_name?.slice(0, 2).toUpperCase() ?? "?"}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{row.full_name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {row.department ?? "Sem departamento"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {row.paths_completed > 0 && (
              <Badge variant="outline">{row.paths_completed} trilhas</Badge>
            )}
            {row.badges > 0 && <Badge variant="secondary">{row.badges} conquistas</Badge>}
            <Badge className="min-w-14 justify-center">{row.points} pts</Badge>
          </div>
        </li>
      ))}
    </ul>
  );
}
