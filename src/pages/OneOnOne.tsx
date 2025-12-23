import { 
  Users, 
  Plus, 
  Calendar,
  Clock,
  CheckCircle2,
  MessageSquare,
  Video,
  ChevronRight,
  Filter,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Play,
  FileText,
  AlertCircle,
  ArrowRight
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AppLayout } from "@/components/layout";

const upcomingMeetings = [
  {
    id: 1,
    with: "Maria Silva",
    role: "Desenvolvedora Senior",
    avatar: "MS",
    date: "23/12/2024",
    time: "14:00",
    duration: "30min",
    status: "scheduled",
    topics: ["Progresso do projeto X", "PDI - revisão trimestral", "Feedback sobre liderança"]
  },
  {
    id: 2,
    with: "Carlos Souza",
    role: "Designer UX",
    avatar: "CS",
    date: "24/12/2024",
    time: "10:00",
    duration: "45min",
    status: "scheduled",
    topics: ["Design system update", "Alinhamento com produto"]
  },
  {
    id: 3,
    with: "Ana Costa",
    role: "Product Manager",
    avatar: "AC",
    date: "24/12/2024",
    time: "15:30",
    duration: "30min",
    status: "scheduled",
    topics: ["Roadmap Q1 2025", "Priorização de backlog"]
  },
];

const pastMeetings = [
  {
    id: 4,
    with: "Pedro Lima",
    role: "Analista de Vendas",
    avatar: "PL",
    date: "20/12/2024",
    time: "11:00",
    duration: "30min",
    status: "completed",
    topics: ["Metas de vendas", "Treinamento técnico"],
    notes: "Discutimos as metas de Q4, Pedro está no caminho certo. Sugerido curso de negociação.",
    actions: [
      { title: "Inscrever Pedro no curso de negociação", completed: true },
      { title: "Revisar pipeline de vendas", completed: false },
    ]
  },
  {
    id: 5,
    with: "Julia Santos",
    role: "Desenvolvedora Junior",
    avatar: "JS",
    date: "18/12/2024",
    time: "09:00",
    duration: "45min",
    status: "completed",
    topics: ["Onboarding", "Primeiras semanas"],
    notes: "Julia está se adaptando bem. Precisa de mais suporte em Git.",
    actions: [
      { title: "Agendar sessão de Git com senior", completed: true },
      { title: "Preparar material de estudos", completed: true },
    ]
  },
];

const directReports = [
  { name: "Maria Silva", role: "Desenvolvedora Senior", avatar: "MS", lastMeeting: "5 dias atrás", frequency: "Semanal" },
  { name: "Carlos Souza", role: "Designer UX", avatar: "CS", lastMeeting: "12 dias atrás", frequency: "Quinzenal" },
  { name: "Ana Costa", role: "Product Manager", avatar: "AC", lastMeeting: "3 dias atrás", frequency: "Semanal" },
  { name: "Pedro Lima", role: "Analista de Vendas", avatar: "PL", lastMeeting: "3 dias atrás", frequency: "Semanal" },
  { name: "Julia Santos", role: "Desenvolvedora Junior", avatar: "JS", lastMeeting: "5 dias atrás", frequency: "Semanal" },
];

const getStatusBadge = (status: string) => {
  switch (status) {
    case "scheduled":
      return <Badge className="bg-info text-info-foreground">Agendada</Badge>;
    case "completed":
      return <Badge className="bg-success text-success-foreground">Realizada</Badge>;
    case "cancelled":
      return <Badge variant="secondary">Cancelada</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
};

export default function OneOnOne() {
  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">1:1</h1>
            <p className="text-muted-foreground">
              Reuniões individuais - Fortaleça o relacionamento com sua equipe
            </p>
          </div>
          <Button className="gradient-primary shadow-glow">
            <Plus className="h-4 w-4 mr-2" />
            Agendar 1:1
          </Button>
        </div>

        {/* Quick Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-info-light">
                <Calendar className="h-5 w-5 text-info" />
              </div>
              <div>
                <p className="text-2xl font-bold">3</p>
                <p className="text-sm text-muted-foreground">Agendadas</p>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-success-light">
                <CheckCircle2 className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">24</p>
                <p className="text-sm text-muted-foreground">Realizadas no Mês</p>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-primary-light">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">5</p>
                <p className="text-sm text-muted-foreground">Liderados Diretos</p>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-warning-light">
                <AlertCircle className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">1</p>
                <p className="text-sm text-muted-foreground">Atrasada</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="upcoming" className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="upcoming">Próximas</TabsTrigger>
            <TabsTrigger value="past">Histórico</TabsTrigger>
            <TabsTrigger value="team">Minha Equipe</TabsTrigger>
          </TabsList>

          {/* Upcoming Tab */}
          <TabsContent value="upcoming" className="space-y-4">
            <div className="grid gap-4">
              {upcomingMeetings.map((meeting) => (
                <Card key={meeting.id} className="shadow-card hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                      {/* Meeting Info */}
                      <div className="flex items-center gap-4 lg:w-72 flex-shrink-0">
                        <Avatar className="h-12 w-12">
                          <AvatarFallback className="bg-primary text-primary-foreground">
                            {meeting.avatar}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h3 className="font-semibold">{meeting.with}</h3>
                          <p className="text-sm text-muted-foreground">{meeting.role}</p>
                        </div>
                      </div>

                      {/* Date/Time */}
                      <div className="flex items-center gap-6 lg:w-48">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">{meeting.date}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">{meeting.time} ({meeting.duration})</span>
                        </div>
                      </div>

                      {/* Topics */}
                      <div className="flex-1">
                        <div className="flex flex-wrap gap-2">
                          {meeting.topics.map((topic, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {topic}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      {/* Status & Actions */}
                      <div className="flex items-center gap-3">
                        {getStatusBadge(meeting.status)}
                        <Button size="sm" variant="outline">
                          <Video className="h-4 w-4 mr-2" />
                          Iniciar
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>
                              <Edit className="h-4 w-4 mr-2" />
                              Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <FileText className="h-4 w-4 mr-2" />
                              Adicionar pauta
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive">
                              <Trash2 className="h-4 w-4 mr-2" />
                              Cancelar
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

          {/* Past Tab */}
          <TabsContent value="past" className="space-y-4">
            <div className="flex items-center gap-4 mb-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Buscar reuniões..." className="pl-10" />
              </div>
              <Button variant="outline" size="icon">
                <Filter className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid gap-4">
              {pastMeetings.map((meeting) => (
                <Card key={meeting.id} className="shadow-card">
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      {/* Header */}
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-4">
                          <Avatar className="h-12 w-12">
                            <AvatarFallback className="bg-muted text-muted-foreground">
                              {meeting.avatar}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <h3 className="font-semibold">{meeting.with}</h3>
                            <p className="text-sm text-muted-foreground">{meeting.role}</p>
                            <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                              <span>{meeting.date} às {meeting.time}</span>
                              <span>{meeting.duration}</span>
                            </div>
                          </div>
                        </div>
                        {getStatusBadge(meeting.status)}
                      </div>

                      {/* Topics */}
                      <div className="flex flex-wrap gap-2">
                        {meeting.topics.map((topic, idx) => (
                          <Badge key={idx} variant="outline" className="text-xs">
                            {topic}
                          </Badge>
                        ))}
                      </div>

                      {/* Notes */}
                      <div className="p-3 rounded-lg bg-muted/50">
                        <p className="text-sm font-medium mb-1">Anotações</p>
                        <p className="text-sm text-muted-foreground">{meeting.notes}</p>
                      </div>

                      {/* Actions */}
                      <div className="space-y-2">
                        <p className="text-sm font-medium">Ações definidas</p>
                        {meeting.actions.map((action, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            {action.completed ? (
                              <CheckCircle2 className="h-4 w-4 text-success" />
                            ) : (
                              <div className="h-4 w-4 rounded-full border-2" />
                            )}
                            <span className={`text-sm ${action.completed ? 'line-through text-muted-foreground' : ''}`}>
                              {action.title}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Team Tab */}
          <TabsContent value="team" className="space-y-4">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>Minha Equipe</CardTitle>
                <CardDescription>Visão geral dos liderados diretos e frequência de 1:1s</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {directReports.map((person, idx) => (
                    <div 
                      key={idx} 
                      className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/30 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-primary-light text-primary">
                            {person.avatar}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{person.name}</p>
                          <p className="text-sm text-muted-foreground">{person.role}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">Última 1:1</p>
                          <p className="text-sm font-medium">{person.lastMeeting}</p>
                        </div>
                        <Badge variant="outline">{person.frequency}</Badge>
                        <Button size="sm" variant="outline">
                          Agendar
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
