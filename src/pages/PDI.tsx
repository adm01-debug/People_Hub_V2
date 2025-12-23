import { 
  TrendingUp, 
  Plus, 
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  ChevronRight,
  Filter,
  Search,
  BookOpen,
  Target,
  Award,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  Play,
  Pause
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AppLayout } from "@/components/layout";

const pdiPlans = [
  {
    id: 1,
    employee: "Maria Silva",
    role: "Desenvolvedora Senior",
    avatar: "MS",
    focus: "Liderança Técnica",
    progress: 65,
    status: "in_progress",
    startDate: "01/09/2024",
    endDate: "28/02/2025",
    actions: [
      { title: "Completar curso de liderança", completed: true, dueDate: "15/10/2024" },
      { title: "Mentorar 2 desenvolvedores junior", completed: true, dueDate: "30/11/2024" },
      { title: "Liderar projeto de arquitetura", completed: false, dueDate: "31/01/2025" },
      { title: "Apresentar tech talk mensal", completed: false, dueDate: "28/02/2025" },
    ],
    competencies: ["Liderança", "Comunicação", "Arquitetura de Software"]
  },
  {
    id: 2,
    employee: "Carlos Souza",
    role: "Designer UX",
    avatar: "CS",
    focus: "Design System",
    progress: 40,
    status: "in_progress",
    startDate: "01/10/2024",
    endDate: "31/03/2025",
    actions: [
      { title: "Estudar Figma avançado", completed: true, dueDate: "30/10/2024" },
      { title: "Criar documentação do DS", completed: false, dueDate: "30/11/2024" },
      { title: "Implementar tokens de design", completed: false, dueDate: "31/01/2025" },
      { title: "Treinar equipe no DS", completed: false, dueDate: "31/03/2025" },
    ],
    competencies: ["Design System", "Documentação", "Treinamento"]
  },
  {
    id: 3,
    employee: "Ana Costa",
    role: "Product Manager",
    avatar: "AC",
    focus: "Gestão de Stakeholders",
    progress: 100,
    status: "completed",
    startDate: "01/06/2024",
    endDate: "30/11/2024",
    actions: [
      { title: "Curso de negociação", completed: true, dueDate: "30/07/2024" },
      { title: "Mapear stakeholders", completed: true, dueDate: "31/08/2024" },
      { title: "Criar playbook de comunicação", completed: true, dueDate: "30/09/2024" },
      { title: "Aplicar em 3 projetos", completed: true, dueDate: "30/11/2024" },
    ],
    competencies: ["Negociação", "Comunicação", "Gestão de Conflitos"]
  },
];

const suggestedActions = [
  { title: "Curso de Comunicação Assertiva", type: "Curso", duration: "8h", provider: "Alura" },
  { title: "Mentoria com líder sênior", type: "Mentoria", duration: "3 meses", provider: "Interno" },
  { title: "Leitura: O Gerente Minuto", type: "Leitura", duration: "4h", provider: "Livro" },
  { title: "Workshop de Feedback", type: "Workshop", duration: "4h", provider: "RH" },
];

const getStatusBadge = (status: string) => {
  switch (status) {
    case "in_progress":
      return <Badge className="bg-info text-info-foreground">Em andamento</Badge>;
    case "completed":
      return <Badge className="bg-success text-success-foreground">Concluído</Badge>;
    case "paused":
      return <Badge variant="secondary">Pausado</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
};

export default function PDI() {
  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">PDI</h1>
            <p className="text-muted-foreground">
              Plano de Desenvolvimento Individual - Acompanhe o crescimento da equipe
            </p>
          </div>
          <Button className="gradient-primary shadow-glow">
            <Plus className="h-4 w-4 mr-2" />
            Novo PDI
          </Button>
        </div>

        {/* Quick Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-primary-light">
                <TrendingUp className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">45</p>
                <p className="text-sm text-muted-foreground">PDIs Ativos</p>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-success-light">
                <CheckCircle2 className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">128</p>
                <p className="text-sm text-muted-foreground">Ações Concluídas</p>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-warning-light">
                <Clock className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">32</p>
                <p className="text-sm text-muted-foreground">Ações Pendentes</p>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-info-light">
                <Award className="h-5 w-5 text-info" />
              </div>
              <div>
                <p className="text-2xl font-bold">67%</p>
                <p className="text-sm text-muted-foreground">Taxa de Conclusão</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="plans" className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="plans">Planos de Desenvolvimento</TabsTrigger>
            <TabsTrigger value="actions">Ações Sugeridas</TabsTrigger>
            <TabsTrigger value="competencies">Competências</TabsTrigger>
          </TabsList>

          {/* Plans Tab */}
          <TabsContent value="plans" className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Buscar colaboradores..." className="pl-10" />
              </div>
              <Button variant="outline" size="icon">
                <Filter className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid gap-4">
              {pdiPlans.map((plan) => (
                <Card key={plan.id} className="shadow-card hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex flex-col lg:flex-row gap-6">
                      {/* Employee Info */}
                      <div className="flex items-start gap-4 lg:w-64 flex-shrink-0">
                        <Avatar className="h-12 w-12">
                          <AvatarFallback className="bg-primary text-primary-foreground">
                            {plan.avatar}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h3 className="font-semibold">{plan.employee}</h3>
                          <p className="text-sm text-muted-foreground">{plan.role}</p>
                          <div className="flex items-center gap-2 mt-2">
                            {getStatusBadge(plan.status)}
                          </div>
                        </div>
                      </div>

                      {/* Plan Details */}
                      <div className="flex-1 space-y-4">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <Target className="h-4 w-4 text-primary" />
                            <span className="font-medium">Foco: {plan.focus}</span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              {plan.startDate} - {plan.endDate}
                            </span>
                          </div>
                        </div>

                        {/* Progress */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span>Progresso do PDI</span>
                            <span className="font-semibold">{plan.progress}%</span>
                          </div>
                          <Progress value={plan.progress} className="h-2" />
                        </div>

                        {/* Competencies */}
                        <div className="flex flex-wrap gap-2">
                          {plan.competencies.map((comp, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {comp}
                            </Badge>
                          ))}
                        </div>

                        {/* Actions */}
                        <div className="space-y-2 pt-2 border-t">
                          <p className="text-sm font-medium text-muted-foreground">Ações</p>
                          {plan.actions.slice(0, 3).map((action, idx) => (
                            <div key={idx} className="flex items-center gap-3">
                              <Checkbox checked={action.completed} disabled />
                              <span className={`text-sm flex-1 ${action.completed ? 'line-through text-muted-foreground' : ''}`}>
                                {action.title}
                              </span>
                              <span className="text-xs text-muted-foreground">{action.dueDate}</span>
                            </div>
                          ))}
                          {plan.actions.length > 3 && (
                            <Button variant="ghost" size="sm" className="text-xs">
                              Ver mais {plan.actions.length - 3} ações
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Actions Menu */}
                      <div className="flex lg:flex-col gap-2">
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
                            <DropdownMenuItem>
                              <Pause className="h-4 w-4 mr-2" />
                              Pausar
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive">
                              <Trash2 className="h-4 w-4 mr-2" />
                              Excluir
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Actions Tab */}
          <TabsContent value="actions" className="space-y-4">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-primary" />
                  Ações Sugeridas
                </CardTitle>
                <CardDescription>
                  Ações recomendadas baseadas nas competências a desenvolver
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  {suggestedActions.map((action, idx) => (
                    <Card key={idx} className="border hover:border-primary transition-colors cursor-pointer">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <h4 className="font-medium">{action.title}</h4>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-xs">{action.type}</Badge>
                              <span className="text-xs text-muted-foreground">{action.duration}</span>
                            </div>
                            <p className="text-xs text-muted-foreground">{action.provider}</p>
                          </div>
                          <Button size="sm" variant="outline">
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Competencies Tab */}
          <TabsContent value="competencies" className="space-y-4">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>Mapa de Competências</CardTitle>
                <CardDescription>Visualize as competências em desenvolvimento na organização</CardDescription>
              </CardHeader>
              <CardContent className="h-64 flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <Award className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Mapa de competências será exibido aqui</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
