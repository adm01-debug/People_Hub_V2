import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ChevronDown, ChevronUp, Plus, TrendingUp, Trash2, Users, Target, Building2 } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useObjectiveMutations } from "@/hooks/useObjectiveMutations";
import type { Objective } from "@/hooks/objectives.types";
import { KeyResultForm } from "./KeyResultForm";
import { KRProgressDialog } from "./KRProgressDialog";
import { useAuth } from "@/hooks/useAuth";
import { formatLocalDateBR } from "@/lib/dates";
import { computeKRProgress, computeObjectiveProgress } from "@/lib/okr";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const statusLabel: Record<string, string> = {
  not_started: "Não iniciado",
  in_progress: "Em andamento",
  at_risk: "Em risco",
  completed: "Concluído",
  cancelled: "Cancelado",
};

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  not_started: "outline",
  in_progress: "default",
  at_risk: "destructive",
  completed: "secondary",
  cancelled: "outline",
};

const scopeIcon = { individual: Target, team: Users, company: Building2 };

export function ObjectiveCard({ objective }: { objective: Objective }) {
  const { user } = useAuth();
  const { deleteObjective, deleteKeyResult } = useObjectiveMutations();
  const [expanded, setExpanded] = useState(true);
  const isOwner = user?.id === objective.owner_id;
  const ScopeIcon = scopeIcon[objective.scope];

  return (
    <Card className="shadow-card hover:shadow-lg transition-all hover:-translate-y-0.5 animated-border">
      <CardContent className="p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge variant={statusVariant[objective.status]}>{statusLabel[objective.status]}</Badge>
              <Badge variant="outline" className="gap-1">
                <ScopeIcon className="h-3 w-3" />
                {objective.scope === "individual" ? "Individual" : objective.scope === "team" ? objective.team || "Equipe" : "Empresa"}
              </Badge>
              <Badge variant="outline">{objective.period}</Badge>
              {(objective.start_date || objective.end_date) && (
                <Badge variant="outline" className="font-normal">
                  {formatLocalDateBR(objective.start_date, { day: "2-digit", month: "2-digit" }, "?")}
                  {" → "}
                  {formatLocalDateBR(objective.end_date, { day: "2-digit", month: "2-digit" }, "?")}
                </Badge>
              )}
            </div>
            <h3 className="font-semibold text-lg leading-tight">{objective.title}</h3>
            {objective.description && (
              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{objective.description}</p>
            )}
            <div className="flex items-center gap-2 mt-3">
              <Avatar className="h-6 w-6">
                <AvatarImage src={objective.owner?.avatar_url ?? undefined} />
                <AvatarFallback className="text-[10px]">
                  {objective.owner?.full_name?.split(" ").map((n) => n[0]).slice(0, 2).join("") ?? "?"}
                </AvatarFallback>
              </Avatar>
              <span className="text-xs text-muted-foreground">{objective.owner?.full_name}</span>
            </div>
          </div>
          {isOwner && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Excluir objetivo"><Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" /></Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Excluir objetivo?</AlertDialogTitle>
                  <AlertDialogDescription>Esta ação removerá o objetivo e todos os Key Results associados.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={() => deleteObjective(objective.id)}>Excluir</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Progresso geral</span>
            <span className="font-semibold">{Math.round(computeObjectiveProgress(objective.key_results))}%</span>
          </div>
          <Progress value={computeObjectiveProgress(objective.key_results)} className="h-2" />
        </div>

        <Collapsible open={expanded} onOpenChange={setExpanded} className="border-t pt-3">
          <CollapsibleTrigger asChild>
            <button className="flex items-center justify-between w-full text-sm font-medium text-muted-foreground hover:text-foreground transition-colors group/trigger">
              <span>Key Results ({objective.key_results.length})</span>
              <div className="p-1 rounded-md group-hover/trigger:bg-muted transition-colors">
                {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </div>
            </button>
          </CollapsibleTrigger>

          <CollapsibleContent className="animate-in fade-in slide-in-from-top-1 duration-200 overflow-hidden">
            <div className="mt-3 space-y-3">
              {objective.key_results.length === 0 && (
                <p className="text-sm text-muted-foreground italic">Nenhum Key Result ainda.</p>
              )}
              {objective.key_results.map((kr) => (
                <div key={kr.id} className="p-3 rounded-lg bg-muted/40 space-y-2 border border-transparent hover:border-primary/10 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{kr.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {Number(kr.current_value)} / {Number(kr.target_value)} {kr.metric === "percent" ? "%" : kr.metric === "currency" ? "R$" : ""}
                      </p>
                    </div>
                    <span className="text-sm font-semibold w-12 text-right">{Math.round(computeKRProgress(kr))}%</span>
                  </div>
                  <Progress value={computeKRProgress(kr)} className="h-1.5" />
                  {isOwner && (
                    <div className="flex gap-2 pt-1">
                      <KRProgressDialog
                        kr={kr}
                        trigger={<Button size="sm" variant="outline" className="h-7 text-xs shadow-sm hover:bg-primary hover:text-primary-foreground transition-all"><TrendingUp className="h-3 w-3 mr-1" />Atualizar</Button>}
                      />
                      <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive hover:bg-destructive/10" onClick={() => deleteKeyResult(kr.id)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
              {isOwner && (
                <KeyResultForm
                  objectiveId={objective.id}
                  trigger={
                    <Button variant="ghost" size="sm" className="w-full hover:bg-primary/5 hover:text-primary transition-colors border-dashed border-2 border-transparent hover:border-primary/20">
                      <Plus className="h-3 w-3 mr-1" />Adicionar Key Result
                    </Button>
                  }
                />
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}
