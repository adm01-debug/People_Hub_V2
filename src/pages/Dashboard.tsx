import { 
  Users, 
  TrendingUp, 
  Target, 
  MessageSquare, 
  ClipboardCheck,
  Calendar,
  Award,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  PieChart
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { AppLayout } from "@/components/layout";
import { PerformanceRadarChart, FeedbackTrendChart, TeamProgressChart } from "@/components/charts";

const stats = [
  {
    title: "Colaboradores",
    value: "247",
    change: "+12",
    trend: "up",
    icon: Users,
    color: "primary"
  },
  {
    title: "Avaliações Pendentes",
    value: "18",
    change: "-5",
    trend: "down",
    icon: ClipboardCheck,
    color: "warning"
  },
  {
    title: "Metas Concluídas",
    value: "73%",
    change: "+8%",
    trend: "up",
    icon: Target,
    color: "success"
  },
  {
    title: "Feedbacks no Mês",
    value: "156",
    change: "+23",
    trend: "up",
    icon: MessageSquare,
    color: "info"
  },
];

const upcomingOneOnOnes = [
  { name: "Maria Silva", role: "Desenvolvedora Senior", time: "14:00", date: "Hoje", avatar: "MS" },
  { name: "Carlos Souza", role: "Designer UX", time: "10:00", date: "Amanhã", avatar: "CS" },
  { name: "Ana Costa", role: "Product Manager", time: "15:30", date: "Amanhã", avatar: "AC" },
];

const recentFeedbacks = [
  { from: "João Pedro", to: "Maria Silva", type: "Elogio", message: "Excelente trabalho no projeto X!", time: "2h" },
  { from: "Ana Costa", to: "Carlos Souza", type: "Construtivo", message: "Podemos melhorar a comunicação...", time: "5h" },
  { from: "Pedro Lima", to: "João Pedro", type: "Elogio", message: "Ótima apresentação na reunião!", time: "1d" },
];

const cycleProgress = [
  { name: "Avaliação de Desempenho Q4", progress: 65, total: 247, completed: 160 },
  { name: "Pesquisa de Clima 2024", progress: 89, total: 247, completed: 220 },
  { name: "Definição de Metas 2025", progress: 42, total: 50, completed: 21 },
];

const topPerformers = [
  { name: "Maria Silva", score: 98, department: "Tecnologia" },
  { name: "Carlos Souza", score: 95, department: "Design" },
  { name: "Ana Costa", score: 94, department: "Produto" },
  { name: "Pedro Lima", score: 92, department: "Vendas" },
];

const getColorClasses = (color: string) => {
  const colors: Record<string, { bg: string; text: string; icon: string }> = {
    primary: { bg: "bg-primary-light", text: "text-primary", icon: "text-primary" },
    success: { bg: "bg-success-light", text: "text-success", icon: "text-success" },
    warning: { bg: "bg-warning-light", text: "text-warning", icon: "text-warning" },
    info: { bg: "bg-info-light", text: "text-info", icon: "text-info" },
  };
  return colors[color] || colors.primary;
};

export default function Dashboard() {
  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Page Header */}
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Bem-vindo de volta! Aqui está um resumo da sua gestão de pessoas.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, index) => {
            const colors = getColorClasses(stat.color);
            return (
              <Card key={stat.title} className="shadow-card hover:shadow-lg transition-shadow animate-fade-in" style={{ animationDelay: `${index * 0.1}s` }}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className={`p-2 rounded-lg ${colors.bg}`}>
                      <stat.icon className={`h-5 w-5 ${colors.icon}`} />
                    </div>
                    <div className={`flex items-center gap-1 text-sm ${stat.trend === 'up' ? 'text-success' : 'text-destructive'}`}>
                      {stat.trend === 'up' ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                      {stat.change}
                    </div>
                  </div>
                  <div className="mt-4">
                    <p className="text-3xl font-bold">{stat.value}</p>
                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Charts Row */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Feedback Trend Chart */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-primary" />
                Tendência de Feedbacks
              </CardTitle>
              <CardDescription>Evolução mensal por tipo de feedback</CardDescription>
            </CardHeader>
            <CardContent>
              <FeedbackTrendChart />
            </CardContent>
          </Card>

          {/* Team Progress Chart */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                Progresso por Equipe
              </CardTitle>
              <CardDescription>Metas concluídas por departamento</CardDescription>
            </CardHeader>
            <CardContent>
              <TeamProgressChart />
            </CardContent>
          </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Cycle Progress */}
          <Card className="lg:col-span-2 shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                Ciclos em Andamento
              </CardTitle>
              <CardDescription>Acompanhe o progresso dos ciclos ativos</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {cycleProgress.map((cycle) => (
                <div key={cycle.name} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{cycle.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {cycle.completed}/{cycle.total}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Progress value={cycle.progress} className="h-2 flex-1" />
                    <span className="text-sm font-semibold w-12 text-right">{cycle.progress}%</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Upcoming 1:1s */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                Próximas 1:1s
              </CardTitle>
              <CardDescription>Reuniões agendadas</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {upcomingOneOnOnes.map((meeting, index) => (
                <div key={index} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                      {meeting.avatar}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{meeting.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{meeting.role}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{meeting.time}</p>
                    <p className="text-xs text-muted-foreground">{meeting.date}</p>
                  </div>
                </div>
              ))}
              <Button variant="outline" className="w-full mt-2">
                Ver todas as reuniões
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Performance Radar */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChart className="h-5 w-5 text-primary" />
                Competências Médias
              </CardTitle>
              <CardDescription>Visão geral do time</CardDescription>
            </CardHeader>
            <CardContent>
              <PerformanceRadarChart />
            </CardContent>
          </Card>

          {/* Recent Feedbacks */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-primary" />
                Feedbacks Recentes
              </CardTitle>
              <CardDescription>Últimos feedbacks enviados na equipe</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {recentFeedbacks.map((feedback, index) => (
                <div key={index} className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-muted/30 transition-colors">
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{feedback.from}</span>
                      <span className="text-xs text-muted-foreground">→</span>
                      <span className="text-sm font-medium">{feedback.to}</span>
                      <Badge 
                        variant={feedback.type === "Elogio" ? "default" : "secondary"}
                        className={feedback.type === "Elogio" ? "bg-success text-success-foreground" : ""}
                      >
                        {feedback.type}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground truncate">{feedback.message}</p>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">{feedback.time}</span>
                </div>
              ))}
              <Button variant="outline" className="w-full">
                Ver todos os feedbacks
              </Button>
            </CardContent>
          </Card>

          {/* Top Performers */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5 text-primary" />
                Destaques do Mês
              </CardTitle>
              <CardDescription>Colaboradores com melhor desempenho</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {topPerformers.map((performer, index) => (
                <div key={index} className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-muted/30 transition-colors">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary-light text-primary font-bold text-sm">
                    {index + 1}
                  </div>
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-muted text-muted-foreground text-xs">
                      {performer.name.split(" ").map(n => n[0]).join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{performer.name}</p>
                    <p className="text-xs text-muted-foreground">{performer.department}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-primary">{performer.score}</p>
                    <p className="text-[10px] text-muted-foreground">pontos</p>
                  </div>
                </div>
              ))}
              <Button variant="outline" className="w-full">
                Ver ranking completo
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
