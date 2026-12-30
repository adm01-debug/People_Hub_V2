import { TrendingUp, ChevronRight, CheckCircle2, Circle, Star, Info, Loader2, DollarSign, Lightbulb, ExternalLink } from "lucide-react";
import { AppLayout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import type { Database } from "@/integrations/supabase/types";

type CareerStep = Database["public"]["Tables"]["career_steps"]["Row"];

interface CareerStepWithPath extends CareerStep {
  path: { name: string } | null;
}

interface TimelineStep {
  level: string;
  status: "completed" | "current" | "next" | "future";
  date: string;
  current: boolean;
}

interface RequirementView {
  name: string;
  status: string;
  description: string;
}

export function PlanoCarreira() {
  const { user } = useAuth();
  const [steps, setSteps] = useState<TimelineStep[]>([]);
  const [requirements, setRequirements] = useState<RequirementView[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentLevel, setCurrentLevel] = useState<CareerStepWithPath | null>(null);
  const [nextLevel, setNextLevel] = useState<CareerStep | null>(null);
  const [trackName, setTrackName] = useState("Carregando...");
  const [progressId, setProgressId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (!user) return;
      try {
        const { data: progress } = await supabase
          .from("user_career_progress")
          .select("id, step_id, requirements_status, career_steps(path_id, order_index, level_name, salary_range_min, salary_range_max, evolution_tips, requirements, path:career_paths(name))")
          .eq("user_id", user.id)
          .maybeSingle();

        if (progress && progress.career_steps) {
          const stepRow = progress.career_steps as unknown as CareerStepWithPath;
          const pathId = stepRow.path_id;
          const currentOrder = stepRow.order_index;
          setCurrentLevel(stepRow);
          setTrackName(stepRow.path?.name ?? "Trilha");
          setProgressId(progress.id);

          const { data: allSteps } = await supabase
            .from("career_steps")
            .select("*")
            .eq("path_id", pathId)
            .order("order_index", { ascending: true });

          if (allSteps) {
            setSteps(allSteps.map((s): TimelineStep => ({
              level: s.level_name,
              status: s.order_index < currentOrder ? "completed" : s.order_index === currentOrder ? "current" : s.order_index === currentOrder + 1 ? "next" : "future",
              date: s.order_index <= currentOrder ? "Definido" : "-",
              current: s.order_index === currentOrder,
            })));

            const next = allSteps.find((s) => s.order_index === currentOrder + 1) ?? null;
            setNextLevel(next);

            if (next && Array.isArray(next.requirements)) {
              const statusMap = (progress.requirements_status as Record<string, string> | null) ?? {};
              setRequirements((next.requirements as unknown[]).map((r): RequirementView => ({
                name: String(r),
                status: statusMap[String(r)] || "pending",
                description: "Requisito para o próximo nível.",
              })));
            }
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [user]);

  const totalProgress = useMemo(() => {
    if (requirements.length === 0) return 0;
    const done = requirements.filter(r => r.status === "done").length;
    return Math.round((done / requirements.length) * 100);
  }, [requirements]);

  const toggleRequirement = async (reqName: string) => {
    if (!progressId || saving) return;
    setSaving(true);
    const currentStatus = requirements.find(r => r.name === reqName)?.status;
    const newStatus = currentStatus === "done" ? "pending" : "done";
    
    const newRequirements = requirements.map(r => 
      r.name === reqName ? { ...r, status: newStatus } : r
    );
    
    const statusMap: Record<string, string> = {};
    newRequirements.forEach(r => statusMap[r.name] = r.status);

    const { error } = await supabase
      .from("user_career_progress")
      .update({ requirements_status: statusMap })
      .eq("id", progressId);

    if (error) {
      toast({ title: "Erro ao atualizar requisito", description: error.message, variant: "destructive" });
    } else {
      setRequirements(newRequirements);
      toast({ title: "Requisito atualizado!" });
    }
    setSaving(false);
  };

  if (loading) return (
    <AppLayout>
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse">Carregando sua jornada...</p>
      </div>
    </AppLayout>
  );

  return (
    <AppLayout>
      <div className="space-y-8 animate-fade-in max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-primary/10 text-primary shadow-sm border border-primary/20">
              <TrendingUp className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Plano de Cargos e Carreira</h1>
              <p className="text-muted-foreground font-medium">Trilha de {trackName}</p>
            </div>
          </div>
          <Badge variant="secondary" className="px-4 py-1 text-sm font-bold bg-primary/5 text-primary border-primary/20">
            Nível Atual: {currentLevel?.level_name}
          </Badge>
        </div>

        {/* Timeline Visualization */}
        <Card className="border-none shadow-none bg-transparent">
          <CardContent className="p-0">
            <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-8 md:gap-4 px-4 py-8 overflow-x-auto scrollbar-none">
              <div className="absolute top-1/2 left-0 w-full h-1 bg-muted -translate-y-1/2 hidden md:block" />
              {steps.map((step) => (
                <div key={step.level} className="relative z-10 flex flex-row md:flex-col items-center gap-4 text-center group">
                  <div className={`
                    w-12 h-12 rounded-full border-4 flex items-center justify-center transition-all duration-300
                    ${step.status === "completed" ? "bg-primary border-primary text-white" : ""}
                    ${step.status === "current" ? "bg-background border-primary text-primary shadow-[0_0_15px_rgba(var(--primary-rgb),0.3)] scale-125" : ""}
                    ${step.status === "next" ? "bg-background border-muted text-muted-foreground" : ""}
                    ${step.status === "future" ? "bg-background border-muted/50 text-muted/50" : ""}
                  `}>
                    {step.status === "completed" ? <CheckCircle2 className="h-6 w-6" /> : <Star className="h-6 w-6" />}
                  </div>
                  <div className="flex flex-col md:items-center text-left md:text-center">
                    <p className={`text-sm font-bold ${step.current ? "text-primary" : "text-foreground"}`}>{step.level}</p>
                    <p className="text-overline text-muted-foreground uppercase font-semibold">{step.date}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Main Focus: Next Step */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="shadow-card border-primary/20 bg-gradient-to-br from-card to-primary/5 overflow-hidden transition-all hover:shadow-lg">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <TrendingUp className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-2xl">Rumo ao Próximo Nível</CardTitle>
                      <CardDescription>Requisitos para alcançar o cargo de <strong>{nextLevel?.level_name || "Nível Máximo"}</strong></CardDescription>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-black text-primary">{totalProgress}%</p>
                    <p className="text-overline font-bold text-muted-foreground uppercase tracking-widest">Concluído</p>
                  </div>
                </div>
                <Progress value={totalProgress} className="h-2 mt-4" />
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {requirements.length === 0 ? (
                    <p className="text-sm text-muted-foreground italic p-4">Você atingiu o nível máximo ou não há requisitos definidos.</p>
                  ) : (
                    requirements.map((req) => (
                      <div 
                        key={req.name} 
                        className={`flex items-start gap-4 p-4 rounded-xl border transition-all cursor-pointer group hover:shadow-sm ${req.status === "done" ? "bg-success/5 border-success/30" : "bg-background/50 border-muted"}`}
                        onClick={() => toggleRequirement(req.name)}
                      >
                        <div className="mt-1">
                          {req.status === "done" ? (
                            <div className="bg-success text-success-foreground rounded-full p-0.5">
                              <CheckCircle2 className="h-5 w-5" />
                            </div>
                          ) : (
                            <Circle className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <p className={`font-bold transition-colors ${req.status === "done" ? "text-success-foreground" : "text-foreground group-hover:text-primary"}`}>
                              {req.name}
                            </p>
                            <div className="flex items-center gap-2">
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <div className="h-6 w-6 rounded-full flex items-center justify-center text-muted-foreground hover:text-primary transition-colors" onClick={(e) => e.stopPropagation()}>
                                      <Info className="h-4 w-4" />
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p className="text-xs max-w-xs">{req.description}</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              {req.status !== "done" && (
                                <Link to="/pdi?action=new" onClick={(e) => e.stopPropagation()}>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10" title="Criar ação no PDI">
                                    <ExternalLink className="h-4 w-4" />
                                  </Button>
                                </Link>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Side Info */}
          <div className="space-y-6">
            <Card className="shadow-card border-none bg-gradient-to-br from-primary/10 to-transparent">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-primary/10 text-primary">
                    <DollarSign className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Faixa Salarial</CardTitle>
                    <CardDescription>Expectativa para o cargo</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-xl bg-background/50 border border-muted text-center shadow-sm">
                  <p className="text-overline font-bold uppercase tracking-wider text-muted-foreground mb-1">Atual ({currentLevel?.level_name})</p>
                  <p className="text-xl font-black">
                    {currentLevel?.salary_range_min ? `R$ ${currentLevel.salary_range_min.toLocaleString()}` : "R$ —"} - 
                    {currentLevel?.salary_range_max ? ` R$ ${currentLevel.salary_range_max.toLocaleString()}` : " R$ —"}
                  </p>
                </div>
                <div className="flex justify-center -my-2">
                  <div className="bg-primary/10 p-1 rounded-full">
                    <ChevronRight className="h-5 w-5 text-primary rotate-90 lg:rotate-0" />
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-primary text-primary-foreground text-center shadow-md">
                  <p className="text-overline font-bold uppercase tracking-wider text-primary-foreground/70 mb-1">Próximo Nível ({nextLevel?.level_name || "—"})</p>
                  <p className="text-xl font-black">
                    {nextLevel?.salary_range_min ? `R$ ${nextLevel.salary_range_min.toLocaleString()}` : "R$ —"} - 
                    {nextLevel?.salary_range_max ? ` R$ ${nextLevel.salary_range_max.toLocaleString()}` : " R$ —"}
                  </p>
                </div>
                <p className="text-overline text-muted-foreground text-center italic">
                  *Valores de referência baseados na política vigente.
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-card border-none bg-foreground text-background overflow-hidden relative">
              <div className="absolute -right-8 -top-8 w-32 h-32 bg-primary/20 rounded-full blur-3xl" />
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-warning" />
                  Dica de Evolução
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-background/70 leading-relaxed mb-4 italic">
                  "{nextLevel?.evolution_tips || currentLevel?.evolution_tips || "Continue focado em seu desenvolvimento e peça feedbacks constantes para seu gestor."}"
                </p>
                <Button variant="outline" className="w-full border-background/20 hover:bg-background/10 text-background" asChild>
                  <Link to="/treinamentos">Explorar Cursos Recomendados</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
