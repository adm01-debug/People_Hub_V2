import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Clock, Users, Star, Play, Award, Trash2 } from "lucide-react";
import type { TrainingWithEnrollment } from "@/hooks/useTrainings";

interface Props {
  training: TrainingWithEnrollment;
  onEnroll: () => void;
  onContinue: () => void;
  onCertificate: () => void;
  onDelete?: () => void;
  isAdmin?: boolean;
}

const typeLabel: Record<string, string> = {
  course: "Curso",
  workshop: "Workshop",
  trail: "Trilha",
  reading: "Leitura",
};

const isEmoji = (s?: string | null) => !!s && s.length <= 4 && !/^https?:/.test(s);

export function TrainingCard({ training, onEnroll, onContinue, onCertificate, onDelete, isAdmin }: Props) {
  const enr = training.enrollment;
  const cover = training.cover_url ?? "📘";
  const hours = training.duration_minutes ? Math.round(training.duration_minutes / 60) : 0;

  return (
    <Card className="border hover:border-primary transition-colors">
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          {isEmoji(cover) ? (
            <div className="text-4xl shrink-0">{cover}</div>
          ) : (
            <img src={cover} alt={training.title} className="w-12 h-12 rounded object-cover" />
          )}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold truncate">{training.title}</h3>
            {training.description && (
              <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{training.description}</p>
            )}
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <Badge variant="outline">{typeLabel[training.type] ?? training.type}</Badge>
              {hours > 0 && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {hours}h
                </span>
              )}
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Users className="h-3 w-3" />
                {training.enrolled_count ?? 0}
              </span>
              {training.rating != null && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Star className="h-3 w-3 text-warning" />
                  {Number(training.rating).toFixed(1)}
                </span>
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
          <div className="flex flex-col gap-2 shrink-0">
            {!enr ? (
              <Button size="sm" onClick={onEnroll}>
                <Play className="h-4 w-4 mr-1" /> Matricular
              </Button>
            ) : enr.status === "completed" ? (
              <Button size="sm" variant="outline" onClick={onCertificate}>
                <Award className="h-4 w-4 mr-1" /> Certificado
              </Button>
            ) : (
              <Button size="sm" onClick={onContinue}>Continuar</Button>
            )}
            {isAdmin && onDelete && (
              <Button size="sm" variant="ghost" onClick={onDelete}>
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
