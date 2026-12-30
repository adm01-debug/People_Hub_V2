import { useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Target, Trash2, ChevronDown, ChevronUp, MoreVertical, CheckCircle2, Pause, Play, List, GitBranch, AlertTriangle, User, GraduationCap, Users, BookOpen, Briefcase, MessageSquare, Star, ExternalLink } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { EmptyState } from "@/components/ui/empty-state";
import { PDIActionForm } from "./PDIActionForm";
import { PDITimeline } from "./PDITimeline";
import { PinEmployeeButton } from "@/components/pinned/PinEmployeeButton";
import { usePDIMutations } from "@/hooks/usePDIMutations";
import type { PDIPlan } from "@/hooks/pdi.types";
import { formatLocalDateBR, parseLocalDate } from "@/lib/dates";
import type { PDIActionType } from "@/hooks/pdi.types";

const actionTypeIcon = (type: PDIActionType) => {
  switch (type) {
    case "training": return <GraduationCap className="h-4 w-4 text-primary" />;
    case "meeting": return <Users className="h-4 w-4 text-primary" />;
    case "book": return <BookOpen className="h-4 w-4 text-primary" />;
    case "project": return <Briefcase className="h-4 w-4 text-primary" />;
    case "mentoring": return <Users className="h-4 w-4 text-primary" />;
    case "feedback": return <MessageSquare className="h-4 w-4 text-primary" />;
    default: return <Star className="h-4 w-4 text-primary" />;
  }
};

const priorityBadge = (priority: string) => {
  switch (priority) {
    case "high": return <Badge variant="destructive" className="text-overline px-1 py-0 h-4">Alta</Badge>;
    case "medium": return <Badge variant="secondary" className="text-overline px-1 py-0 h-4 bg-warning/20 text-warning-foreground border-warning/20">Média</Badge>;
    case "low": return <Badge variant="outline" className="text-overline px-1 py-0 h-4">Baixa</Badge>;
    default: return null;
  }
};

const statusBadge = (status: PDIPlan["status"]) => {
  switch (status) {
    case "active":
      return <Badge className="bg-info text-info-foreground">Ativo</Badge>;
    case "completed":
      return <Badge className="bg-success text-success-foreground">Concluído</Badge>;
    case "draft":
      return <Badge variant="outline">Rascunho</Badge>;
    case "cancelled":
      return <Badge variant="secondary">Cancelado</Badge>;
  }
};

interface Props {
  plan: PDIPlan;
}

export function PDIPlanCard({ plan }: Props) {
  const { toggleAction, deleteAction, deletePlan, updatePlan } = usePDIMutations();
  const [expanded, setExpanded] = useState(true);
  const [view, setView] = useState<"list" | "timeline">("list");
  const initials = plan.employee?.full_name?.split(" ").map((n) => n[0]).slice(0, 2).join("") || "?";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const overdueCount = (plan.actions || []).filter((a) => {
    if (a.completed || !a.due_date) return false;
    const due = parseLocalDate(a.due_date);
    return !!due && due < today;
  }).length;

  return (
    <Card className="group shadow-card hover:shadow-lg transition-all hover:-translate-y-0.5 border-l-4 border-l-transparent hover:border-l-primary">
      <CardContent className="p-6 space-y-4">
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex items-start gap-4 lg:w-64 flex-shrink-0">
            <Avatar className="h-12 w-12">
              <AvatarFallback className="bg-primary text-primary-foreground">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-semibold">{plan.employee?.full_name}</h3>
              <p className="text-sm text-muted-foreground">{plan.employee?.job_title || "—"}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {statusBadge(plan.status)}
                {overdueCount > 0 && (
                  <Badge variant="destructive" className="animate-pulse gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    {overdueCount} {overdueCount === 1 ? "atrasada" : "atrasadas"}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-4">
            <div>
              <h4 className="font-semibold">{plan.title}</h4>
              {plan.focus_area && (
                <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                  <Target className="h-4 w-4 text-primary" /> Foco: {plan.focus_area}
                </div>
              )}
              <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                {formatLocalDateBR(plan.start_date)} —{" "}
                {formatLocalDateBR(plan.end_date)}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Progresso</span>
                <span className="font-semibold">{Math.round(Number(plan.progress))}%</span>
              </div>
              <Progress value={Number(plan.progress)} className="h-2" />
            </div>
          </div>

          <div className="flex lg:flex-col gap-2 items-center">
            <PinEmployeeButton employeeName={plan.employee?.full_name} />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Ações do plano">
                  <MoreVertical className="h-4 w-4" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link to={`/pdi/employee/${plan.employee_id}`}>
                    <User className="h-4 w-4 mr-2" /> Ver perfil PDI
                  </Link>
                </DropdownMenuItem>
                {plan.status === "active" ? (
                  <DropdownMenuItem onClick={() => updatePlan(plan.id, { status: "completed" }, plan.version)}>
                    <CheckCircle2 className="h-4 w-4 mr-2" /> Marcar concluído
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onClick={() => updatePlan(plan.id, { status: "active" }, plan.version)}>
                    <Play className="h-4 w-4 mr-2" /> Reativar
                  </DropdownMenuItem>
                )}
                {plan.status === "active" && (
                  <DropdownMenuItem onClick={() => updatePlan(plan.id, { status: "cancelled" }, plan.version)}>
                    <Pause className="h-4 w-4 mr-2" /> Cancelar
                  </DropdownMenuItem>

                )}
                <DropdownMenuItem
                  className="text-destructive"
                  onClick={() => {
                    if (confirm("Excluir este PDI e todas as ações?")) deletePlan(plan.id);
                  }}
                >
                  <Trash2 className="h-4 w-4 mr-2" /> Excluir
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="border-t pt-4">
          <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
            <Button variant="ghost" size="sm" onClick={() => setExpanded((e) => !e)} className="px-2">
              {expanded ? <ChevronUp className="h-4 w-4 mr-1" /> : <ChevronDown className="h-4 w-4 mr-1" />}
              Ações ({plan.actions?.length || 0})
            </Button>
            <div className="flex items-center gap-2">
              {expanded && (plan.actions?.length || 0) > 0 && (
                <ToggleGroup
                  type="single"
                  value={view}
                  onValueChange={(v) => v && setView(v as "list" | "timeline")}
                  size="sm"
                >
                  <ToggleGroupItem value="list" aria-label="Lista">
                    <List className="h-4 w-4" />
                  </ToggleGroupItem>
                  <ToggleGroupItem value="timeline" aria-label="Timeline">
                    <GitBranch className="h-4 w-4" />
                  </ToggleGroupItem>
                </ToggleGroup>
              )}
              <PDIActionForm planId={plan.id} />
            </div>
          </div>
          {expanded && (
            <div className="space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
              {plan.actions?.length === 0 ? (
                <Card className="border-dashed shadow-none bg-muted/10">
                  <CardContent className="py-8">
                    <EmptyState
                      icon={List}
                      title="Nenhuma ação ainda"
                      description="Adicione a primeira ação para começar a trilhar o seu desenvolvimento."
                      className="py-0"
                    />
                  </CardContent>
                </Card>
              ) : view === "timeline" ? (
                <PDITimeline actions={plan.actions || []} />
              ) : (
                plan.actions?.map((a) => (
                  <div key={a.id} className="flex items-start gap-3 p-3 rounded-xl border bg-background hover:bg-muted/30 group transition-all shadow-sm border-l-2" style={{ borderLeftColor: a.priority === 'high' ? 'hsl(var(--destructive))' : a.priority === 'medium' ? 'hsl(var(--warning))' : 'hsl(var(--muted))' }}>
                    <div className="mt-0.5">
                      <Checkbox
                        checked={a.completed}
                        onCheckedChange={(v) => toggleAction(a.id, !!v, a.version)}
                        className="h-5 w-5"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {actionTypeIcon(a.action_type)}
                        <p className={`text-sm font-semibold truncate ${a.completed ? "line-through text-muted-foreground" : ""}`}>{a.title}</p>
                        {priorityBadge(a.priority)}
                      </div>
                      
                      {a.description && (
                        <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{a.description}</p>
                      )}
                      
                      <div className="flex items-center gap-3 flex-wrap">
                        {a.due_date && (
                          <div className="flex items-center gap-1 text-overline text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">
                            <Calendar className="h-3 w-3" />
                            {formatLocalDateBR(a.due_date, { day: "2-digit", month: "2-digit" })}
                          </div>
                        )}
                        
                        {a.external_link && (
                          <a 
                            href={a.external_link} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="flex items-center gap-1 text-overline text-primary hover:underline font-medium bg-primary/5 px-1.5 py-0.5 rounded transition-colors"
                          >
                            <ExternalLink className="h-3 w-3" />
                            {a.external_link.includes('multiplique-se') ? 'Acessar Multiplique-se' : 'Abrir Link'}
                          </a>
                        )}
                        
                        {a.completed && a.completed_at && (
                          <div className="flex items-center gap-1 text-overline text-success font-medium">
                            <CheckCircle2 className="h-3 w-3" />
                            Concluído em {formatLocalDateBR(a.completed_at)}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => deleteAction(a.id)}
                        aria-label={`Excluir ação: ${a.title}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))

              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
