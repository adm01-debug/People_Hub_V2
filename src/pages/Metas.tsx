import { 
  Target, 
  Plus, 
  TrendingUp,
  TrendingDown,
  Minus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ChevronRight,
  Calendar,
  Users,
  Filter,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  BarChart3
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AppLayout } from "@/components/layout";
import { OKRProgressChart, TeamProgressChart } from "@/components/charts";

const objectives = [
  {
    id: 1,
    title: "Aumentar receita em 30%",
    type: "OKR",
    owner: "Maria Silva",
    team: "Vendas",
    period: "Q4 2024",
    progress: 75,
    status: "on_track",
    keyResults: [
      { title: "Fechar 50 novos contratos", progress: 80, target: 50, current: 40 },
      { title: "Aumentar ticket médio em 20%", progress: 65, target: 20, current: 13 },
      { title: "Reduzir churn para 5%", progress: 90, target: 5, current: 4.5 },
    ]
  },
  {
    id: 2,
    title: "Melhorar satisfação do cliente",
    type: "OKR",
    owner: "Carlos Souza",
    team: "Produto",
    period: "Q4 2024",
    progress: 45,
    status: "at_risk",
    keyResults: [
      { title: "NPS acima de 70", progress: 50, target: 70, current: 58 },
      { title: "Tempo de resposta < 2h", progress: 80, target: 2, current: 1.8 },
      { title: "Taxa de resolução 95%", progress: 30, target: 95, current: 82 },
    ]
  },
  {
    id: 3,
    title: "Lançar nova funcionalidade de IA",
    type: "Meta",
    owner: "Ana Costa",
    team: "Tecnologia",
    period: "Q4 2024",
    progress: 100,
    status: "completed",
    keyResults: [
      { title: "MVP desenvolvido", progress: 100, target: 1, current: 1 },
      { title: "Testes com 100 usuários", progress: 100, target: 100, current: 100 },
      { title: "Deploy em produção", progress: 100, target: 1, current: 1 },
    ]
  },
  {
    id: 4,
    title: "Reduzir custos operacionais em 15%",
    type: "Meta",
    owner: "Pedro Lima",
    team: "Operações",
    period: "Q4 2024",
    progress: 20,
    status: "behind",
    keyResults: [
      { title: "Automatizar 5 processos", progress: 40, target: 5, current: 2 },
      { title: "Renegociar contratos", progress: 10, target: 10, current: 1 },
      { title: "Reduzir headcount temporário", progress: 15, target: 20, current: 3 },
    ]
  },
];

const teams = [
  { name: "Vendas", objectives: 5, avgProgress: 68, trend: "up" },
  { name: "Tecnologia", objectives: 8, avgProgress: 82, trend: "up" },
  { name: "Produto", objectives: 4, avgProgress: 55, trend: "down" },
  { name: "Operações", objectives: 3, avgProgress: 42, trend: "neutral" },
  { name: "Marketing", objectives: 6, avgProgress: 71, trend: "up" },
];

const getStatusInfo = (status: string) => {
  switch (status) {
    case "on_track":
      return { label: "No caminho", color: "success", icon: TrendingUp };
    case "at_risk":
      return { label: "Em risco", color: "warning", icon: AlertTriangle };
    case "behind":
      return { label: "Atrasado", color: "destructive", icon: TrendingDown };
    case "completed":
      return { label: "Concluído", color: "primary", icon: CheckCircle2 };
    default:
      return { label: status, color: "secondary", icon: Minus };
  }
};

const getTrendIcon = (trend: string) => {
  switch (trend) {
    case "up":
      return <TrendingUp className="h-4 w-4 text-success" />;
    case "down":
      return <TrendingDown className="h-4 w-4 text-destructive" />;
    default:
      return <Minus className="h-4 w-4 text-muted-foreground" />;
  }
};

export default function Metas() {
  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Metas e OKRs</h1>
            <p className="text-muted-foreground">
              Defina, acompanhe e gerencie objetivos e resultados-chave
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline">
              <Calendar className="h-4 w-4 mr-2" />
              Q4 2024
            </Button>
            <Button className="gradient-primary shadow-glow">
              <Plus className="h-4 w-4 mr-2" />
              Novo Objetivo
            </Button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-primary-light">
                <Target className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">26</p>
                <p className="text-sm text-muted-foreground">Objetivos Ativos</p>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-success-light">
                <TrendingUp className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">68%</p>
                <p className="text-sm text-muted-foreground">Progresso Médio</p>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-success-light">
                <CheckCircle2 className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">8</p>
                <p className="text-sm text-muted-foreground">Concluídos</p>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-warning-light">
                <AlertTriangle className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">4</p>
                <p className="text-sm text-muted-foreground">Em Risco</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="objectives" className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="objectives">Objetivos</TabsTrigger>
            <TabsTrigger value="teams">Por Equipe</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          {/* Objectives Tab */}
          <TabsContent value="objectives" className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Buscar objetivos..." className="pl-10" />
              </div>
              <Button variant="outline" size="icon">
                <Filter className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid gap-4">
              {objectives.map((objective) => {
                const statusInfo = getStatusInfo(objective.status);
                return (
                  <Card key={objective.id} className="shadow-card hover:shadow-lg transition-shadow">
                    <CardContent className="p-6">
                      <div className="space-y-4">
                        {/* Header */}
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline">{objective.type}</Badge>
                              <Badge 
                                className={`bg-${statusInfo.color} text-${statusInfo.color}-foreground`}
                              >
                                <statusInfo.icon className="h-3 w-3 mr-1" />
                                {statusInfo.label}
                              </Badge>
                            </div>
                            <h3 className="font-semibold text-lg">{objective.title}</h3>
                            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Avatar className="h-5 w-5">
                                  <AvatarFallback className="text-[8px] bg-muted">
                                    {objective.owner.split(" ").map(n => n[0]).join("")}
                                  </AvatarFallback>
                                </Avatar>
                                {objective.owner}
                              </span>
                              <span className="flex items-center gap-1">
                                <Users className="h-4 w-4" />
                                {objective.team}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="h-4 w-4" />
                                {objective.period}
                              </span>
                            </div>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem>
                                <Eye className="h-4 w-4 mr-2" />
                                Visualizar
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Edit className="h-4 w-4 mr-2" />
                                Editar
                              </DropdownMenuItem>
                              <DropdownMenuItem className="text-destructive">
                                <Trash2 className="h-4 w-4 mr-2" />
                                Excluir
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>

                        {/* Progress Bar */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span>Progresso geral</span>
                            <span className="font-semibold">{objective.progress}%</span>
                          </div>
                          <Progress value={objective.progress} className="h-2" />
                        </div>

                        {/* Key Results */}
                        <div className="space-y-3 pt-2 border-t">
                          <p className="text-sm font-medium text-muted-foreground">Key Results</p>
                          {objective.keyResults.map((kr, index) => (
                            <div key={index} className="flex items-center gap-3">
                              <div className="flex-1">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-sm">{kr.title}</span>
                                  <span className="text-xs text-muted-foreground">
                                    {kr.current}/{kr.target}
                                  </span>
                                </div>
                                <Progress value={kr.progress} className="h-1.5" />
                              </div>
                              <span className="text-sm font-medium w-10 text-right">{kr.progress}%</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* Teams Tab */}
          <TabsContent value="teams" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {teams.map((team) => (
                <Card key={team.name} className="shadow-card hover:shadow-lg transition-all cursor-pointer group">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-lg">{team.name}</h3>
                      {getTrendIcon(team.trend)}
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Objetivos</span>
                        <span className="font-semibold">{team.objectives}</span>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span>Progresso médio</span>
                          <span className="font-semibold">{team.avgProgress}%</span>
                        </div>
                        <Progress value={team.avgProgress} className="h-2" />
                      </div>
                    </div>
                    <Button variant="ghost" className="w-full mt-4 group-hover:bg-muted">
                      Ver objetivos
                      <ChevronRight className="h-4 w-4 ml-2" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-primary" />
                    Progresso por Trimestre
                  </CardTitle>
                  <CardDescription>OKRs concluídos vs em andamento vs atrasados</CardDescription>
                </CardHeader>
                <CardContent>
                  <OKRProgressChart />
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5 text-primary" />
                    Desempenho por Equipe
                  </CardTitle>
                  <CardDescription>Taxa de conclusão de metas por departamento</CardDescription>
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
