import { 
  BarChart3, 
  Plus, 
  TrendingUp,
  TrendingDown,
  Users,
  Calendar,
  Download,
  Filter,
  Search,
  Smile,
  Meh,
  Frown,
  ThumbsUp,
  AlertTriangle
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppLayout } from "@/components/layout";
import { ENPSTrendChart, EngagementPieChart } from "@/components/charts";

const surveys = [
  { id: 1, name: "Pesquisa de Clima 2024", status: "active", responses: 220, total: 247, endDate: "31/12/2024" },
  { id: 2, name: "Pulse Check Q4", status: "completed", responses: 235, total: 235, endDate: "15/12/2024" },
];

const metrics = [
  { label: "eNPS", value: 72, change: "+5", trend: "up", icon: ThumbsUp },
  { label: "Satisfação Geral", value: 4.2, change: "+0.3", trend: "up", icon: Smile },
  { label: "Engajamento", value: 78, change: "-2", trend: "down", icon: Users },
  { label: "Recomendação", value: 85, change: "+8", trend: "up", icon: TrendingUp },
];

const dimensionScores = [
  { name: "Liderança", score: 82, benchmark: 75 },
  { name: "Cultura", score: 78, benchmark: 72 },
  { name: "Comunicação", score: 71, benchmark: 70 },
  { name: "Benefícios", score: 85, benchmark: 68 },
  { name: "Desenvolvimento", score: 68, benchmark: 65 },
  { name: "Ambiente", score: 89, benchmark: 80 },
];

export default function Clima() {
  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Pesquisa de Clima</h1>
            <p className="text-muted-foreground">Acompanhe o engajamento e satisfação da equipe</p>
          </div>
          <Button className="gradient-primary shadow-glow">
            <Plus className="h-4 w-4 mr-2" />
            Nova Pesquisa
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          {metrics.map((metric) => (
            <Card key={metric.label} className="shadow-card">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="p-2 rounded-lg bg-primary-light">
                  <metric.icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-2xl font-bold">{metric.value}</p>
                    <span className={`text-sm ${metric.trend === 'up' ? 'text-success' : 'text-destructive'}`}>
                      {metric.change}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{metric.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="surveys">Pesquisas</TabsTrigger>
            <TabsTrigger value="dimensions">Dimensões</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* eNPS Trend */}
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-primary" />
                    Evolução do eNPS
                  </CardTitle>
                  <CardDescription>Tendência anual do Employee Net Promoter Score</CardDescription>
                </CardHeader>
                <CardContent>
                  <ENPSTrendChart />
                </CardContent>
              </Card>

              {/* Engagement Distribution */}
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-primary" />
                    Distribuição de Satisfação
                  </CardTitle>
                  <CardDescription>Nível de satisfação dos colaboradores</CardDescription>
                </CardHeader>
                <CardContent>
                  <EngagementPieChart />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="surveys" className="space-y-4">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>Pesquisas</CardTitle>
                <CardDescription>Gerencie suas pesquisas de clima</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {surveys.map((survey) => (
                    <div key={survey.id} className="flex items-center justify-between p-4 rounded-lg border">
                      <div>
                        <h3 className="font-semibold">{survey.name}</h3>
                        <p className="text-sm text-muted-foreground">Término: {survey.endDate}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="font-semibold">{survey.responses}/{survey.total}</p>
                          <Progress value={(survey.responses/survey.total)*100} className="h-2 w-24" />
                        </div>
                        <Badge className={survey.status === 'active' ? 'bg-success' : ''}>
                          {survey.status === 'active' ? 'Ativa' : 'Concluída'}
                        </Badge>
                        <Button variant="outline" size="sm">Ver resultados</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="dimensions" className="space-y-4">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>Pontuação por Dimensão</CardTitle>
                <CardDescription>Comparativo com benchmark do mercado</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {dimensionScores.map((dim) => (
                  <div key={dim.name} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{dim.name}</span>
                      <div className="flex items-center gap-4">
                        <span className="text-xs text-muted-foreground">Benchmark: {dim.benchmark}</span>
                        <span className={`text-sm font-semibold ${dim.score >= dim.benchmark ? 'text-success' : 'text-warning'}`}>
                          {dim.score}
                        </span>
                      </div>
                    </div>
                    <div className="relative">
                      <Progress value={dim.score} className="h-3" />
                      <div 
                        className="absolute top-0 h-3 w-0.5 bg-foreground/50"
                        style={{ left: `${dim.benchmark}%` }}
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
