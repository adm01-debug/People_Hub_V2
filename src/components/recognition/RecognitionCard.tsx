import { Award, Lock, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { safeFormatDistanceToNow } from "@/lib/dates";
import { ptBR } from "date-fns/locale";
import type { Recognition } from "@/hooks/useRecognition";

const EMOJIS = ["👏", "🎉", "💜", "🚀"] as const;

export interface RecognitionCardProps {
  recognition: Recognition;
  currentUserId: string;
  canDelete: boolean;
  onToggleReaction: (recognitionId: string, emoji: string) => void;
  onDelete: (recognitionId: string) => void;
}

/** Cartão de um reconhecimento no mural, com reações e ação de exclusão. */
export function RecognitionCard({
  recognition,
  currentUserId,
  canDelete,
  onToggleReaction,
  onDelete,
}: RecognitionCardProps) {
  const countFor = (emoji: string) =>
    recognition.reactions.filter((r) => r.emoji === emoji).length;
  const reactedWith = (emoji: string) =>
    recognition.reactions.some(
      (r) => r.emoji === emoji && r.user_id === currentUserId,
    );

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">
              {recognition.senderName}{" "}
              <span className="text-muted-foreground">reconheceu</span>{" "}
              {recognition.receiverName}
            </p>
            <p className="text-xs text-muted-foreground">
              há {safeFormatDistanceToNow(recognition.created_at, { locale: ptBR })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {recognition.valueName && (
              <Badge variant="secondary" className="gap-1">
                <Award className="h-3 w-3" aria-hidden="true" />
                {recognition.valueName}
              </Badge>
            )}
            {recognition.points > 0 && (
              <Badge variant="outline">{recognition.points} pts</Badge>
            )}
            {recognition.visibility === "private" && (
              <Badge variant="outline" className="gap-1">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Privado
              </Badge>
            )}
          </div>
        </div>

        <p className="whitespace-pre-wrap text-sm text-foreground">
          {recognition.message}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {EMOJIS.map((emoji) => {
            const count = countFor(emoji);
            const active = reactedWith(emoji);
            return (
              <Button
                key={emoji}
                type="button"
                size="sm"
                variant="outline"
                aria-pressed={active}
                aria-label={`Reagir com ${emoji}`}
                className={cn("h-8 gap-1 px-2", active && "border-primary text-primary")}
                onClick={() => onToggleReaction(recognition.id, emoji)}
              >
                <span aria-hidden="true">{emoji}</span>
                {count > 0 && <span className="text-xs">{count}</span>}
              </Button>
            );
          })}
          {canDelete && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="ml-auto h-8 text-muted-foreground"
              aria-label="Excluir reconhecimento"
              onClick={() => onDelete(recognition.id)}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
