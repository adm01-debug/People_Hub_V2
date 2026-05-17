import { TrendingUp, Award, ChevronRight, CheckCircle2, Circle, Star, Info, Loader2 } from "lucide-react";
import { AppLayout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom";

export function PlanoCarreira() {
  const { user } = useAuth();
  const [steps, setSteps] = useState<any[]>([]);
  const [requirements, setRequirements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentLevelName, setCurrentLevelName] = useState("Carregando...");
  const [trackName, setTrackName] = useState("Engenharia");

  useEffect(() => {
    async function loadData() {
      if (!user) return;
      try {
        const { data: progress } = await supabase
          .from("user_career_progress")
          .select("step_id, career_steps(path_id, order_index, level_name, path:career_paths(name))")
          .eq("user_id", user.id)
          .maybeSingle();

        if (progress) {
          const pathId = (progress.career_steps as any).path_id;
          const currentOrder = (progress.career_steps as any).order_index;
          setCurrentLevelName((progress.career_steps as any).level_name);
          setTrackName((progress.career_steps as any).path.name);

          const { data: allSteps } = await supabase
            .from("career_steps")
            .select("*")
            .eq("path_id", pathId)
            .order("order_index", { ascending: true });

          if (allSteps) {
            setSteps(allSteps.map(s => ({
              level: s.level_name,
              status: s.order_index < currentOrder ? "completed" : s.order_index === currentOrder ? "current" : s.order_index === currentOrder + 1 ? "next" : "future",
              date: s.order_index <= currentOrder ? "Definido" : "-",
              current: s.order_index === currentOrder
            })));

            const nextStep = allSteps.find(s => s.order_index === currentOrder + 1);
            if (nextStep && Array.isArray(nextStep.requirements)) {
              setRequirements((nextStep.requirements as any[]).map((r: any) => ({
                name: String(r),
                status: "pending",
                description: "Requisito para o próximo nível."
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

  if (loading) return (
    <AppLayout>
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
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
            Nível Atual: {currentLevelName}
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
                    <p className="text-[10px] text-muted-foreground uppercase font-semibold">{step.date}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Main Focus: Next Step */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="shadow-card border-primary/20 bg-gradient-to-br from-card to-primary/5 overflow-hidden">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-2xl">Rumo ao Próximo Nível</CardTitle>
                    <CardDescription>Requisitos técnicos e comportamentais para sua próxima promoção</CardDescription>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-black text-primary">0%</p>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Concluído</p>
                  </div>
                </div>
                <Progress value={0} className="h-2 mt-4" />
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {requirements.length === 0 ? (
                    <p className="text-sm text-muted-foreground italic p-4">Você atingiu o nível máximo ou não há requisitos definidos.</p>
                  ) : (
                    requirements.map((req) => (
                      <div key={req.name} className="flex items-start gap-4 p-4 rounded-xl bg-background/50 border hover:border-primary/30 transition-colors group">
                        <div className="mt-1">
                          {req.status === "done" ? (
                            <CheckCircle2 className="h-5 w-5 text-success" />
                          ) : (
                            <Circle className="h-5 w-5 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <p className={`font-bold ${req.status === "done" ? "text-foreground" : "text-muted-foreground"}`}>
                              {req.name}
                            </p>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full">
                                    <Info className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="text-xs max-w-xs">{req.description}</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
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
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="text-lg">Faixa Salarial</CardTitle>
                <CardDescription>Expectativa para o cargo</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-xl bg-muted/30 border border-dashed text-center">
                  <p className="text-sm text-muted-foreground mb-1">{currentLevelName} (Atual)</p>
                  <p className="text-xl font-bold">R$ 5.500 - R$ 7.200</p>
                </div>
                <ChevronRight className="h-6 w-6 mx-auto text-muted-foreground rotate-90 lg:rotate-0" />
                <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 text-center">
                  <p className="text-sm text-primary font-bold mb-1">Próximo Nível</p>
                  <p className="text-xl font-bold text-primary">R$ 8.500 - R$ 11.000</p>
                </div>
                <p className="text-[10px] text-muted-foreground text-center">
                  *Valores de referência baseados na política de cargos e salários vigente.
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-card border-none bg-slate-900 text-white overflow-hidden relative">
              <div className="absolute -right-8 -top-8 w-32 h-32 bg-primary/20 rounded-full blur-3xl" />
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-yellow-400" />
                  Dica de Evolução
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-300 leading-relaxed mb-4">
                  "Para atingir o próximo nível, foque em autonomia técnica. Comece a tomar decisões de arquitetura e documente suas escolhas no PDI."
                </p>
                <Button variant="outline" className="w-full border-slate-700 hover:bg-slate-800 text-white" asChild>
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
