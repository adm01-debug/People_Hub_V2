import { useState } from "react";
import { BookOpen, CheckCircle2, Circle, GraduationCap, Pencil, Plus, Sparkles, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useLearningPaths, type PathWithProgress } from "@/hooks/useLearningPaths";
import { PathFormDialog } from "./PathFormDialog";
import type { TrainingWithEnrollment } from "@/hooks/useTrainings";

interface TrilhasTabProps {
  trainings: TrainingWithEnrollment[];
}

const badgeIcons: Record<string, typeof Sparkles> = {
  Sparkles,
  BookOpen,
  GraduationCap,
};

export function TrilhasTab({ trainings }: TrilhasTabProps) {
  const { loading, paths, badges, totalPoints, enrollInPath, leavePath, savePath } =
    useLearningPaths();
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PathWithProgress | null>(null);

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (path: PathWithProgress) => {
    setEditing(path);
    setDialogOpen(true);
  };

  const trainingById = new Map(trainings.map((t) => [t.id, t]));

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="flex flex-wrap items-center gap-6 p-4">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-primary" aria-hidden />
            <div>
              <p className="text-2xl font-bold text-foreground">{totalPoints}</p>
              <p className="text-xs text-muted-foreground">pontos de aprendizagem</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {badges.length === 0 ? (
              <span className="text-sm text-muted-foreground">
                Conclua treinamentos para desbloquear conquistas.
              </span>
            ) : (
              badges.map((b) => {
                const Icon = badgeIcons[b.icon ?? "Sparkles"] ?? Sparkles;
                return (
                  <Badge key={b.id} variant="secondary" className="gap-1">
                    <Icon className="h-3.5 w-3.5" aria-hidden /> {b.label}
                  </Badge>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {isAdmin && (
        <div className="flex justify-end">
          <Button size="sm" onClick={openNew}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden /> Nova trilha
          </Button>
        </div>
      )}

      {paths.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          <BookOpen className="mx-auto mb-3 h-10 w-10 opacity-50" aria-hidden />
          <p>Nenhuma trilha publicada ainda.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {paths.map((path) => {
            const enrolled = Boolean(path.enrollment);
            const progress = Number(path.enrollment?.progress ?? 0);
            return (
              <Card key={path.id} className="shadow-card">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{path.title}</CardTitle>
                    <div className="flex items-center gap-1">
                      {!path.is_published && <Badge variant="outline">Rascunho</Badge>}
                      {isAdmin && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          aria-label={`Editar trilha ${path.title}`}
                          onClick={() => openEdit(path)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                      )}
                    </div>
                  </div>
                  {path.description && (
                    <p className="text-sm text-muted-foreground">{path.description}</p>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  {enrolled && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Progresso</span>
                        <span>{progress.toFixed(0)}%</span>
                      </div>
                      <Progress value={progress} />
                    </div>
                  )}

                  <ul className="space-y-1.5">
                    {path.items.map((item) => {
                      const training = trainingById.get(item.training_id);
                      const done = training?.enrollment?.status === "completed";
                      return (
                        <li key={item.id} className="flex items-center gap-2 text-sm">
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden />
                          ) : (
                            <Circle className="h-4 w-4 text-muted-foreground" aria-hidden />
                          )}
                          <span className={cn(done && "text-muted-foreground line-through")}>
                            {training?.title ?? "Curso removido"}
                          </span>
                          {!item.is_required && (
                            <Badge variant="outline" className="text-overline">
                              opcional
                            </Badge>
                          )}
                        </li>
                      );
                    })}
                    {path.items.length === 0 && (
                      <li className="text-sm text-muted-foreground">Trilha sem cursos ainda.</li>
                    )}
                  </ul>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      +{path.points_reward} pontos ao concluir
                    </span>
                    {enrolled ? (
                      <Button variant="outline" size="sm" onClick={() => leavePath(path.id)}>
                        Sair da trilha
                      </Button>
                    ) : (
                      <Button size="sm" onClick={() => enrollInPath(path.id)}>
                        Entrar na trilha
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {isAdmin && (
        <PathFormDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          path={editing}
          trainings={trainings}
          onSave={savePath}
        />
      )}
    </div>
  );
}
