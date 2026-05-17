import { TrendingUp, Award, ChevronRight, CheckCircle2, Circle, Star, Info } from "lucide-react";
import { AppLayout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const steps = [
  { level: "Estagiário", status: "completed", date: "Jan 2024", current: false },
  { level: "Júnior I", status: "completed", date: "Jul 2024", current: false },
  { level: "Júnior II", status: "current", date: "Fev 2025", current: true },
  { level: "Pleno I", status: "next", date: "Estimativa: Ago 2025", current: false },
  { level: "Pleno II", status: "future", date: "-", current: false },
  { level: "Sênior I", status: "future", date: "-", current: false },
];

const requirements = [
  { name: "Domínio de React & Next.js", status: "done", description: "Capacidade de criar componentes complexos e gerenciar estado." },
  { name: "Node.js Avançado", status: "done", description: "Entendimento de streams, buffers e arquitetura de microsserviços." },
  { name: "Mentoria de Estagiários", status: "pending", description: "Realizar pelo menos 4 sessões de mentoria documentadas." },
  { name: "Certificação Cloud (AWS/GCP)", status: "pending", description: "Obter certificação Cloud Practitioner ou equivalente." },
  { name: "Contribuição em Open Source Interno", status: "done", description: "Pelo menos 3 PRs aceitos em repositórios core." },
];

export default function PlanoCarreira() {
  // Variáveis para uso futuro ou métricas
  const _stats = {
    completedSteps: steps.filter(s => s.status === "completed").length,
    totalSteps: steps.length
  };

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
              <p className="text-muted-foreground font-medium">Trilha de Engenharia de Software</p>
            </div>
          </div>
          <Badge variant="secondary" className="px-4 py-1 text-sm font-bold bg-primary/5 text-primary border-primary/20">
            Nível Atual: Júnior II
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
                    <CardTitle className="text-2xl">Rumo ao Pleno I</CardTitle>
                    <CardDescription>Requisitos técnicos e comportamentais para sua próxima promoção</CardDescription>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-black text-primary">60%</p>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Concluído</p>
                  </div>
                </div>
                <Progress value={60} className="h-2 mt-4" />
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {requirements.map((req) => (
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
                  ))}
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
                  <p className="text-sm text-muted-foreground mb-1">Júnior II (Atual)</p>
                  <p className="text-xl font-bold">R$ 5.500 - R$ 7.200</p>
                </div>
                <ChevronRight className="h-6 w-6 mx-auto text-muted-foreground rotate-90 lg:rotate-0" />
                <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 text-center">
                  <p className="text-sm text-primary font-bold mb-1">Pleno I (Próximo)</p>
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
                  "Para atingir o nível Pleno, foque em autonomia técnica. Comece a tomar decisões de arquitetura e documente suas escolhas no PDI."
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

import { Link } from "react-router-dom";
