import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Archive, CheckCheck, MessageSquare, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  useOpinionChannelMutations,
  OPINION_STATUS_LABEL,
  type OpinionMessage,
  type OpinionMessageStatus,
} from "@/hooks/useOpinionChannel";

interface Props {
  message: OpinionMessage;
  /** RH vê moderação, resposta e conversão em plano; o autor só acompanha a thread. */
  canModerate: boolean;
  onConvert?: (message: OpinionMessage) => void;
}

function statusVariant(status: OpinionMessageStatus): "default" | "secondary" | "outline" {
  if (status === "answered") return "default";
  if (status === "in_review") return "secondary";
  return "outline";
}

function timeAgo(iso: string): string {
  if (!iso) return "";
  try {
    return formatDistanceToNow(new Date(iso), { addSuffix: true, locale: ptBR });
  } catch {
    return "";
  }
}

export function OpinionMessageCard({ message, canModerate, onConvert }: Props) {
  const [replyText, setReplyText] = useState("");
  const { reply, setStatus, deleteMessage } = useOpinionChannelMutations();
  const converted = !!message.converted_plan_id;

  const handleReply = () => {
    const body = replyText.trim();
    if (!body) return;
    reply.mutate({ messageId: message.id, body }, { onSuccess: () => setReplyText("") });
  };

  return (
    <article className="rounded-lg border bg-card p-4 shadow-sm">
      <header className="mb-3 flex flex-wrap items-center gap-2">
        <Badge variant={statusVariant(message.status)}>{OPINION_STATUS_LABEL[message.status]}</Badge>
        {message.category && <Badge variant="outline">{message.category}</Badge>}
        {message.is_mine && (
          <Badge variant="secondary" className="gap-1">
            <ShieldCheck className="h-3 w-3" /> Sua mensagem
          </Badge>
        )}
        {converted && <Badge variant="secondary">Convertida em plano</Badge>}
        <span className="ml-auto text-xs text-muted-foreground">{timeAgo(message.created_at)}</span>
      </header>

      <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.body}</p>

      {message.replies.length > 0 && (
        <div className="mt-4 space-y-2 border-l-2 border-border pl-3">
          {message.replies.map((r) => (
            <div key={r.id} className="rounded-md bg-muted/50 p-2">
              <p className="whitespace-pre-wrap text-sm">{r.body}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                RH · {timeAgo(r.created_at)}
              </p>
            </div>
          ))}
        </div>
      )}

      {canModerate && (
        <div className="mt-4 space-y-2">
          <Textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            rows={2}
            maxLength={4000}
            placeholder="Responder ao colaborador (ele verá aqui, sem que você saiba quem é)"
            aria-label="Resposta do RH"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={handleReply}
              disabled={!replyText.trim() || reply.isPending}
              className="gap-1"
            >
              <MessageSquare className="h-4 w-4" /> Responder
            </Button>
            {message.status !== "in_review" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setStatus.mutate({ id: message.id, status: "in_review" })}
                disabled={setStatus.isPending}
                className="gap-1"
              >
                <CheckCheck className="h-4 w-4" /> Em análise
              </Button>
            )}
            {message.status !== "archived" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setStatus.mutate({ id: message.id, status: "archived" })}
                disabled={setStatus.isPending}
                className="gap-1"
              >
                <Archive className="h-4 w-4" /> Arquivar
              </Button>
            )}
            {onConvert && !converted && (
              <Button size="sm" variant="secondary" onClick={() => onConvert(message)}>
                Converter em plano de ação
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive"
              onClick={() => deleteMessage.mutate(message.id)}
              disabled={deleteMessage.isPending}
            >
              Remover
            </Button>
          </div>
        </div>
      )}
    </article>
  );
}