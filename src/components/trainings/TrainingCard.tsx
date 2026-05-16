import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Clock, Users, Star, Play, Award, Trash2, Pencil, CalendarClock } from "lucide-react";
import type { TrainingWithEnrollment } from "@/hooks/useTrainings";
import { parseLocalDate } from "@/lib/dates";

interface Props {
  training: TrainingWithEnrollment;
  onEnroll: () => void;
  onBulkEnroll?: () => void;
  onContinue: () => void;
  onCertificate: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  isAdmin?: boolean;
  className?: string;
}

const typeLabel: Record<string, string> = {
  course: "Curso",
  workshop: "Workshop",
  trail: "Trilha",
  reading: "Leitura",
};

const isEmoji = (s?: string | null) => !!s && s.length <= 4 && !/^https?:/.test(s);

export function TrainingCard({
  training,
  onEnroll,
  onBulkEnroll,
  onContinue,
  onCertificate,
  onEdit,
  onDelete,
  isAdmin,
  className,
}: Props) {
  const enr = training.enrollment;
  const cover = training.cover_url ?? "📘";
  const hours = training.duration_minutes ? Math.round(training.duration_minutes / 60) : 0;
  const dueDateRaw = (training as TrainingWithEnrollment & { due_date?: string | null }).due_date;
  const dueDate = parseLocalDate(dueDateRaw);
  const todayLocal = new Date();
  todayLocal.setHours(0, 0, 0, 0);
  const isOverdue = !!dueDate && dueDate.getTime() < todayLocal.getTime() && enr?.status !== "completed";
  const isEmojiCover = isEmoji(cover);

  return (
    <Card
      role="article"
      aria-label={`Curso: ${training.title}`}
      className={cn("border hover:border-primary hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col animated-border", className)}
    >
      <CardContent className="p-4 flex-1 flex flex-col">
        <div className="flex items-start gap-4 flex-1">
          <div className="relative group shrink-0">
            {isEmojiCover ? (
              <div className="w-16 h-16 rounded-lg bg-primary-light flex items-center justify-center text-3xl transition-transform group-hover:scale-110" aria-hidden="true">
                {cover}
              </div>
            ) : (
              <img
                src={cover}
                alt=""
                className="w-16 h-16 rounded-lg object-cover shadow-sm transition-transform group-hover:scale-110"
                loading="lazy"
              />
            )}
            {enr?.status === "completed" && (
              <div className="absolute -top-1 -right-1 bg-success text-success-foreground rounded-full p-0.5 shadow-sm">
                <Award className="h-3 w-3" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold truncate">{training.title}</h3>
            {training.description && (
              <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                {training.description}
              </p>
            )}
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <Badge variant="outline">{typeLabel[training.type] ?? training.type}</Badge>
              {hours > 0 && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {hours}h
                </span>
              )}
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Users className="h-3 w-3" aria-hidden="true" />
                {training.enrolled_count ?? 0}
              </span>
              {training.rating != null && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Star className="h-3 w-3 fill-warning text-warning" aria-hidden="true" />
                  {Number(training.rating).toFixed(1)}
                </span>
              )}
              {dueDate && (
                <Badge
                  variant={isOverdue ? "destructive" : "outline"}
                  className="gap-1 font-normal"
                  aria-label={isOverdue ? "Prazo vencido" : "Prazo do curso"}
                >
                  <CalendarClock className="h-3 w-3" aria-hidden="true" />
                  {dueDate.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" })}
                </Badge>
              )}
            </div>
            {enr && enr.status !== "completed" && (
              <div className="mt-3 space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Progresso</span>
                  <span className="font-medium">{Math.round(Number(enr.progress))}%</span>
                </div>
                <Progress value={Number(enr.progress)} className="h-2" />
              </div>
            )}
          </div>
            <div className="flex flex-col gap-2 shrink-0 self-end sm:self-start">
              {!enr && (
                <div className="flex flex-col gap-2">
                  <Button size="sm" onClick={onEnroll} className="shadow-sm">
                    <Play className="h-4 w-4 mr-1" /> Matricular
                  </Button>
                  {isAdmin && onBulkEnroll && (
                    <Button size="sm" variant="outline" onClick={onBulkEnroll}>
                      <Users className="h-4 w-4 mr-1" /> Equipe
                    </Button>
                  )}
                </div>
              )}
              {enr && enr.status === "completed" && (
                <div className="flex flex-col gap-1">
                  <Button size="sm" variant="outline" onClick={onCertificate} className="w-full">
                    <Award className="h-4 w-4 mr-1" /> Certificado
                  </Button>
                  {!training.my_review && (
                    <Button size="sm" variant="ghost" onClick={onContinue} aria-label="Avaliar curso" className="w-full">
                      <Star className="h-4 w-4 mr-1" /> Avaliar
                    </Button>
                  )}
                </div>
              )}
              {enr && enr.status !== "completed" && (
                <Button size="sm" onClick={onContinue} className="shadow-sm">
                  Continuar
                </Button>
              )}
              {isAdmin && (
                <div className="flex gap-1 justify-end">
                  {onEdit && (
                    <Button size="sm" variant="ghost" onClick={onEdit} aria-label="Editar curso" className="h-8 w-8 p-0">
                      <Pencil className="h-4 w-4" />
                    </Button>
                  )}
                  {onDelete && (
                    <Button size="sm" variant="ghost" onClick={onDelete} aria-label="Excluir curso" className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              )}
            </div>
        </div>
      </CardContent>
    </Card>
  );
}
