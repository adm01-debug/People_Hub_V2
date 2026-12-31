import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, ChevronDown, ChevronUp, CheckCircle2, Trash2 } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { TopicsList } from "./TopicsList";
import { ActionsList } from "./ActionsList";
import { MeetingNotesEditor } from "./MeetingNotesEditor";
import { PinEmployeeButton } from "@/components/pinned/PinEmployeeButton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical, XCircle } from "lucide-react";
import type { OneOnOne } from "@/hooks/oneonone.types";
import { cn } from "@/lib/utils";

interface Props {
  meeting: OneOnOne;
  currentUserId: string;
  onAddTopic: (title: string) => void;
  onToggleTopic: (id: string, d: boolean) => void;
  onDeleteTopic: (id: string) => void;
  onAddAction: (p: { title: string; due_date?: string | null }) => void;
  onToggleAction: (id: string, c: boolean) => void;
  onDeleteAction: (id: string) => void;
  onSaveNotes: (notes: string) => void;
  onComplete: () => void;
  onCancel: () => void;
  onDelete: () => void;
  className?: string;
  id?: string;
}

const statusBadge = (s: OneOnOne["status"]) => {
  if (s === "scheduled") return <Badge className="bg-info text-info-foreground">Agendada</Badge>;
  if (s === "completed") return <Badge className="bg-success text-success-foreground">Realizada</Badge>;
  return <Badge variant="secondary">Cancelada</Badge>;
};

export function OneOnOneCard({
  meeting,
  currentUserId,
  onAddTopic,
  onToggleTopic,
  onDeleteTopic,
  onAddAction,
  onToggleAction,
  onDeleteAction,
  onSaveNotes,
  onComplete,
  onCancel,
  onDelete,
  className,
  id,
}: Props) {
  const [open, setOpen] = useState(false);
  const other = meeting.manager_id === currentUserId ? meeting.report : meeting.manager;
  const initials = (other?.full_name ?? "?")
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const date = new Date(meeting.scheduled_at);
  const topics = meeting.topics ?? [];
  const actions = meeting.actions ?? [];
  const isManager = meeting.manager_id === currentUserId;

  return (
    <Card id={id} className={cn("group shadow-card hover:shadow-lg transition-all", className)}>
      <CardContent className="p-6">
        <Collapsible open={open} onOpenChange={setOpen}>
          <div className="flex flex-col lg:flex-row lg:items-center gap-4">
            <div className="flex items-center gap-4 lg:w-72 flex-shrink-0">
              <Avatar className="h-12 w-12">
                <AvatarFallback className="bg-primary text-primary-foreground">{initials}</AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-semibold">{other?.full_name ?? "—"}</h3>
                <p className="text-sm text-muted-foreground">{other?.job_title ?? ""}</p>
              </div>
            </div>
            <div className="flex items-center gap-6 lg:w-56">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{date.toLocaleDateString("pt-BR")}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">
                  {date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} ({meeting.duration_minutes}min)
                </span>
              </div>
            </div>
            <div className="flex-1 flex flex-wrap gap-2">
              <Badge variant="outline" className="text-xs">{topics.length} tópicos</Badge>
              <Badge variant="outline" className="text-xs">
                {actions.filter((a) => a.completed).length}/{actions.length} ações
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <PinEmployeeButton employeeName={other?.full_name} />
              {statusBadge(meeting.status)}
              {meeting.status === "scheduled" && isManager && (
                <Button size="sm" variant="outline" onClick={onComplete}>
                  <CheckCircle2 className="h-4 w-4 mr-1" /> Realizada
                </Button>
              )}
              <CollapsibleTrigger asChild>
                <Button size="sm" variant="ghost">
                  {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </Button>
              </CollapsibleTrigger>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="icon" variant="ghost" aria-label="Opções da reunião">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {meeting.status === "scheduled" && isManager && (
                    <DropdownMenuItem onClick={onCancel} className="text-warning">
                      <XCircle className="h-4 w-4 mr-2" /> Cancelar reunião
                    </DropdownMenuItem>
                  )}
                  {isManager && (
                    <DropdownMenuItem onClick={onDelete} className="text-destructive">
                      <Trash2 className="h-4 w-4 mr-2" /> Excluir permanentemente
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          <CollapsibleContent className="pt-6 mt-4 border-t space-y-6">
            <TopicsList
              topics={topics}
              onAdd={onAddTopic}
              onToggle={onToggleTopic}
              onDelete={onDeleteTopic}
            />
            <ActionsList
              actions={actions}
              onAdd={onAddAction}
              onToggle={onToggleAction}
              onDelete={onDeleteAction}
            />
            <MeetingNotesEditor meetingId={meeting.id} initialValue={meeting.notes} onSave={onSaveNotes} />
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}
