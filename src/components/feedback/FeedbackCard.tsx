import { ThumbsUp, Lightbulb, HelpCircle, Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { ptBR } from "date-fns/locale";
import { safeFormatDistanceToNow } from "@/lib/dates";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { PinEmployeeButton } from "@/components/pinned/PinEmployeeButton";
import type { FeedbackWithRelations, FeedbackType } from "@/hooks/useFeedbacks";

const TYPE_META: Record<FeedbackType, { label: string; icon: typeof ThumbsUp; cls: string }> = {
  praise: { label: "Elogio", icon: ThumbsUp, cls: "bg-success/15 text-success border-success/30" },
  constructive: { label: "Construtivo", icon: Lightbulb, cls: "bg-warning/15 text-warning border-warning/30" },
  suggestion: { label: "Sugestão", icon: HelpCircle, cls: "bg-info/15 text-info border-info/30" },
  request: { label: "Pedido", icon: Heart, cls: "bg-primary/15 text-primary border-primary/30" },
};

function initials(name?: string | null) {
  if (!name) return "?";
  return name.split(" ").slice(0, 2).map((p) => p[0]).join("").toUpperCase();
}

export function FeedbackCard({
  feedback,
  onReact,
}: {
  feedback: FeedbackWithRelations;
  onReact: (id: string) => void;
}) {
  const { user } = useAuth();
  const meta = TYPE_META[feedback.type] || TYPE_META.praise;
  const Icon = meta.icon;
  const reacted = feedback.reactions.some((r) => r.user_id === user?.id);

  return (
    <Card className={cn(
      "group shadow-card hover:shadow-lg transition-all hover:-translate-y-0.5 border-l-4 border-l-transparent",
      feedback.type === 'praise' ? "hover:border-l-success" :
      feedback.type === 'constructive' ? "hover:border-l-warning" :
      feedback.type === 'suggestion' ? "hover:border-l-info" :
      "hover:border-l-primary"
    )}>
      <CardContent className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar className="h-10 w-10">
              {feedback.from?.avatar_url && <AvatarImage src={feedback.from.avatar_url} />}
              <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                {initials(feedback.from?.full_name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium truncate">{feedback.from?.full_name ?? "Usuário"}</span>
                <span className="text-muted-foreground">→</span>
                <span className="font-medium truncate">{feedback.to?.full_name ?? "Usuário"}</span>
              </div>
              {feedback.from?.job_title && (
                <p className="text-xs text-muted-foreground truncate">{feedback.from.job_title}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1">
            <PinEmployeeButton employeeName={feedback.to?.full_name} />
            <Badge variant="outline" className={cn("gap-1.5 px-3 py-1 font-semibold shadow-sm transition-all", meta.cls)}>
              <Icon className="h-3.5 w-3.5" />
              {meta.label}
            </Badge>
          </div>
        </div>

        <p className="text-sm leading-relaxed whitespace-pre-wrap">{feedback.message}</p>

        <div className="flex items-center justify-between pt-2 border-t">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {safeFormatDistanceToNow(feedback.created_at, { addSuffix: true, locale: ptBR })}
            </span>
            <Badge variant="outline" className="text-xs">
              {feedback.is_public ? "Público" : "Privado"}
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onReact(feedback.id)}
            className={reacted ? "text-primary" : "text-muted-foreground"}
          >
            <Heart className={`h-4 w-4 mr-1 ${reacted ? "fill-current" : ""}`} />
            {feedback.reactions.length}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
