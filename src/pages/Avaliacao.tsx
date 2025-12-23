import { useState } from "react";
import { 
  ClipboardCheck, 
  Plus, 
  Calendar, 
  Users, 
  ChevronRight,
  BarChart3,
  Clock,
  CheckCircle2,
  AlertCircle,
  Play,
  Settings,
  Eye,
  FileText,
  Filter,
  Search,
  PieChart
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { AppLayout } from "@/components/layout";
import { PerformanceRadarChart, TeamProgressChart } from "@/components/charts";
import { EvaluationForm } from "@/components/evaluation";

const cycles = [
  {
    id: 1,
    name: "Avaliação de Desempenho Q4 2024",
    status: "active",
    type: "360°",
    startDate: "01/10/2024",
    endDate: "31/12/2024",
    progress: 65,
    total: 247,
    completed: 160,
    pending: 87,
  },
  {
    id: 2,
    name: "Avaliação de Competências 2024",
    status: "active",
    type: "Autoavaliação",
    startDate: "15/11/2024",
    endDate: "15/01/2025",
    progress: 42,
    total: 247,
    completed: 104,
    pending: 143,
  },
  {
    id: 3,
    name: "Avaliação de Desempenho Q3 2024",
    status: "completed",
    type: "360°",
    startDate: "01/07/2024",
    endDate: "30/09/2024",
    progress: 100,
    total: 235,
    completed: 235,
    pending: 0,
  },
];

const pendingEvaluations = [
  { id: 1, evaluee: "Maria Silva", type: "Avaliação de Gestor", deadline: "25/12/2024", status: "pending" },
  { id: 2, evaluee: "Carlos Souza", type: "Avaliação de Par", deadline: "25/12/2024", status: "pending" },
  { id: 3, evaluee: "Ana Costa", type: "Avaliação de Par", deadline: "26/12/2024", status: "pending" },
  { id: 4, evaluee: "Pedro Lima", type: "Autoavaliação", deadline: "27/12/2024", status: "overdue" },
  { id: 5, evaluee: "Julia Santos", type: "Avaliação de Gestor", deadline: "28/12/2024", status: "pending" },
];

const evaluationTypes = [
  { icon: Users, label: "360°", description: "Avaliação completa com múltiplas perspectivas", color: "primary" },
  { icon: ClipboardCheck, label: "Autoavaliação", description: "O colaborador avalia a si mesmo", color: "info" },
  { icon: BarChart3, label: "Por Competências", description: "Foco em competências específicas", color: "success" },
  { icon: FileText, label: "Por Objetivos", description: "Baseada em metas e resultados", color: "warning" },
];

const getStatusBadge = (status: string) => {
  switch (status) {
    case "active":
      return <Badge className="bg-success text-success-foreground">Em andamento</Badge>;
    case "completed":
      return <Badge variant="secondary">Concluído</Badge>;
    case "pending":
      return <Badge variant="outline" className="border-warning text-warning">Pendente</Badge>;
    case "overdue":
      return <Badge className="bg-destructive text-destructive-foreground">Atrasado</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
};

export default function Avaliacao() {
  const [selectedEvaluation, setSelectedEvaluation] = useState<{
    evaluee: { name: string; role: string; avatar: string };
    type: string;
  } | null>(null);

  if (selectedEvaluation) {
    return (
      <AppLayout>
        <EvaluationForm
          evaluee={selectedEvaluation.evaluee}
          evaluationType={selectedEvaluation.type}
          onClose={() => setSelectedEvaluation(null)}
        />
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Avaliação de Desempenho</h1>
            <p className="text-muted-foreground">
              Gerencie ciclos de avaliação e acompanhe o desempenho da equipe
            </p>
          </div>
          <Button className="gradient-primary shadow-glow">
            <Plus className="h-4 w-4 mr-2" />
            Novo Ciclo
          </Button>
        </div>

        {/* Quick Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-primary-light">
                <Play className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">2</p>
                <p className="text-sm text-muted-foreground">Ciclos Ativos</p>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-warning-light">
                <Clock className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">87</p>
                <p className="text-sm text-muted-foreground">Avaliações Pendentes</p>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-success-light">
                <CheckCircle2 className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">264</p>
                <p className="text-sm text-muted-foreground">Concluídas no Mês</p>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-destructive-light">
                <AlertCircle className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold">5</p>
                <p className="text-sm text-muted-foreground">Atrasadas</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="cycles" className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="cycles">Ciclos de Avaliação</TabsTrigger>
            <TabsTrigger value="pending">Minhas Avaliações</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          {/* Cycles Tab */}
          <TabsContent value="cycles" className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Buscar ciclos..." className="pl-10" />
              </div>
              <Button variant="outline" size="icon">
                <Filter className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid gap-4">
              {cycles.map((cycle) => (
                <Card key={cycle.id} className="shadow-card hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                      <div className="flex-1 space-y-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold text-lg">{cycle.name}</h3>
                              {getStatusBadge(cycle.status)}
                            </div>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <ClipboardCheck className="h-4 w-4" />
                                {cycle.type}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="h-4 w-4" />
                                {cycle.startDate} - {cycle.endDate}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span>Progresso do ciclo</span>
                            <span className="font-medium">{cycle.completed}/{cycle.total} avaliações</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <Progress value={cycle.progress} className="h-2 flex-1" />
                            <span className="text-sm font-semibold w-12 text-right">{cycle.progress}%</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 lg:flex-col lg:items-end">
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-2" />
                          Visualizar
                        </Button>
                        <Button variant="outline" size="sm">
                          <Settings className="h-4 w-4 mr-2" />
                          Configurar
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Pending Evaluations Tab */}
          <TabsContent value="pending" className="space-y-4">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>Avaliações Pendentes</CardTitle>
                <CardDescription>Avaliações que você precisa realizar</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {pendingEvaluations.map((evaluation) => (
                    <div 
                      key={evaluation.id} 
                      className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/30 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-primary-light text-primary text-xs">
                            {evaluation.evaluee.split(" ").map(n => n[0]).join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{evaluation.evaluee}</p>
                          <p className="text-sm text-muted-foreground">{evaluation.type}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">Prazo</p>
                          <p className={`text-sm font-medium ${evaluation.status === 'overdue' ? 'text-destructive' : ''}`}>
                            {evaluation.deadline}
                          </p>
                        </div>
                        {getStatusBadge(evaluation.status)}
                        <Button 
                          size="sm"
                          onClick={() => setSelectedEvaluation({
                            evaluee: {
                              name: evaluation.evaluee,
                              role: evaluation.type,
                              avatar: evaluation.evaluee.split(" ").map(n => n[0]).join("")
                            },
                            type: evaluation.type
                          })}
                        >
                          Avaliar
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PieChart className="h-5 w-5 text-primary" />
                    Competências Médias
                  </CardTitle>
                  <CardDescription>Visão geral das competências avaliadas</CardDescription>
                </CardHeader>
                <CardContent>
                  <PerformanceRadarChart />
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-primary" />
                    Desempenho por Equipe
                  </CardTitle>
                  <CardDescription>Média de notas por departamento</CardDescription>
                </CardHeader>
                <CardContent>
                  <TeamProgressChart />
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
