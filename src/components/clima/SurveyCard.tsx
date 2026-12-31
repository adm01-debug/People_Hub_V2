import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  CheckCircle2,
  FileText,
  Play,
  Lock,
  ListChecks,
  Pencil,
  Activity,
  RefreshCw,
  Repeat,
} from "lucide-react";
import type { Survey } from "@/hooks/useClimate";
import { formatLocalDateBR } from "@/lib/dates";

interface Props {
  survey: Survey;
  isAdmin: boolean;
  totalProfiles: number;
  alreadyAnswered: boolean;
  onRespond: () => void;
  onEditQuestions: () => void;
  onEditSurvey?: () => void;
  onActivate: () => void;
  onClose: () => void;
  /** Gera manualmente a próxima ocorrência de uma série de pulso (admin). */
  onGenerateNext?: () => Promise<unknown>;
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  draft: { label: "Rascunho", className: "bg-muted text-muted-foreground" },
  active: { label: "Ativa", className: "bg-success text-success-foreground" },
  closed: { label: "Encerrada", className: "bg-secondary text-secondary-foreground" },
};

const RECURRENCE_LABEL: Record<string, string> = {
  weekly: "Semanal",
  biweekly: "Quinzenal",
  monthly: "Mensal",
};

export function SurveyCard({
  survey,
  isAdmin,
  totalProfiles,
  alreadyAnswered,
  onRespond,
  onEditQuestions,
  onEditSurvey,
  onActivate,
  onClose,
  onGenerateNext,
}: Props) {
  const badge = STATUS_BADGE[survey.status];
  const responseRate =
    totalProfiles > 0 ? Math.round((survey.respondent_count / totalProfiles) * 100) : null;
  const isPulse = survey.survey_kind === "pulse";
  const recurrenceLabel = RECURRENCE_LABEL[survey.recurrence];
  const [generating, setGenerating] = useState(false);

  const handleGenerateNext = async () => {
    if (!onGenerateNext || generating) return;
    setGenerating(true);
    try {
      await onGenerateNext();
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Card className="shadow-card">
      <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold truncate">{survey.name}</h3>
            <Badge className={badge.className}>{badge.label}</Badge>
            {isPulse && (
              <Badge variant="outline" className="gap-1">
                <Activity className="h-3 w-3" />
                Pulso #{survey.occurrence_number}
              </Badge>
            )}
            {isPulse && recurrenceLabel && (
              <Badge variant="outline" className="gap-1">
                <Repeat className="h-3 w-3" />
                {recurrenceLabel}
                {survey.auto_recur ? " · automático" : ""}
              </Badge>
            )}
            {survey.is_anonymous && (
              <Badge variant="outline" className="gap-1">
                <Lock className="h-3 w-3" />
                Anônima
              </Badge>
            )}
          </div>

          {survey.description && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{survey.description}</p>
          )}
          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
            <span>{survey.question_count} perguntas</span>
            <span>{survey.respondent_count} respondentes</span>
            <span>Encerra em {formatLocalDateBR(survey.end_date)}</span>
            {isPulse && survey.sample_percent < 100 && <span>Amostra de {survey.sample_percent}%</span>}

          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right hidden sm:block">
            <p className="text-xs text-muted-foreground">Adesão</p>
            {responseRate === null ? (
              <p className="text-sm font-semibold" title="Total de pessoas não informado">
                —
              </p>
            ) : (
              <>
                <p className="text-sm font-semibold">{responseRate}%</p>
                <Progress value={responseRate} className="h-1.5 w-24 mt-1" />
              </>
            )}
          </div>

          {survey.status === "active" && !isAdmin && (
            alreadyAnswered ? (
              <Button variant="outline" size="sm" disabled className="gap-1">
                <CheckCircle2 className="h-4 w-4" />
                Respondida
              </Button>
            ) : (
              <Button size="sm" onClick={onRespond} disabled={survey.question_count === 0}>
                Responder
              </Button>
            )
          )}

          {survey.status === "active" && isAdmin && (
            <>
              {!alreadyAnswered && survey.question_count > 0 && (
                <Button size="sm" variant="outline" onClick={onRespond}>
                  Responder
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={onClose}>
                Encerrar
              </Button>
            </>
          )}

          {survey.status === "draft" && isAdmin && (
            <>
              {onEditSurvey && (
                <Button size="sm" variant="ghost" onClick={onEditSurvey} className="gap-1" aria-label="Editar pesquisa">
                  <Pencil className="h-4 w-4" />
                  Editar
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={onEditQuestions} className="gap-1">
                <ListChecks className="h-4 w-4" />
                Perguntas
              </Button>
              <Button
                size="sm"
                onClick={onActivate}
                disabled={survey.question_count === 0}
                className="gap-1"
              >
                <Play className="h-4 w-4" />
                Ativar
              </Button>
            </>
          )}

          {isPulse && isAdmin && onGenerateNext && survey.status !== "draft" && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleGenerateNext}
              disabled={generating}
              className="gap-1"
              aria-label="Gerar próxima rodada do pulso"
            >
              <RefreshCw className={generating ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
              {generating ? "Gerando..." : "Próxima rodada"}
            </Button>
          )}

          {survey.status === "closed" && (
            <Badge variant="outline" className="gap-1">
              <FileText className="h-3 w-3" />
              {survey.response_count} respostas
            </Badge>
          )}

        </div>
      </CardContent>
    </Card>
  );
}
