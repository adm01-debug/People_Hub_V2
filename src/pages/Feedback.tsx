import { 
  MessageSquare, 
  Plus, 
  ThumbsUp,
  Lightbulb,
  HelpCircle,
  Heart,
  Send,
  Filter,
  Search,
  MoreVertical,
  Reply,
  Star,
  TrendingUp,
  Users,
  Calendar
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AppLayout } from "@/components/layout";

const feedbacks = [
  {
    id: 1,
    from: { name: "João Pedro", avatar: "JP", role: "Gerente de Projetos" },
    to: { name: "Maria Silva", avatar: "MS", role: "Desenvolvedora Senior" },
    type: "elogio",
    message: "Excelente trabalho na entrega do módulo de pagamentos! Sua dedicação e atenção aos detalhes fizeram toda a diferença. O cliente elogiou muito a qualidade do código e a rapidez na implementação. Continue assim! 🎉",
    date: "2 horas atrás",
    isPublic: true,
    reactions: 5,
  },
  {
    id: 2,
    from: { name: "Ana Costa", avatar: "AC", role: "Product Manager" },
    to: { name: "Carlos Souza", avatar: "CS", role: "Designer UX" },
    type: "construtivo",
    message: "Carlos, gostaria de sugerir que nas próximas apresentações de design, você inclua mais contexto sobre as decisões tomadas. Isso ajudará o time de desenvolvimento a entender melhor as escolhas e agilizar a implementação. Estou disponível para discutir mais sobre isso!",
    date: "5 horas atrás",
    isPublic: false,
    reactions: 2,
  },
  {
    id: 3,
    from: { name: "Pedro Lima", avatar: "PL", role: "Analista de Vendas" },
    to: { name: "João Pedro", avatar: "JP", role: "Gerente de Projetos" },
    type: "elogio",
    message: "João, muito obrigado pelo suporte na reunião com o cliente ontem. Sua experiência técnica foi fundamental para esclarecer as dúvidas e fechar o contrato. Trabalhar com você é sempre uma experiência positiva!",
    date: "1 dia atrás",
    isPublic: true,
    reactions: 8,
  },
  {
    id: 4,
    from: { name: "Maria Silva", avatar: "MS", role: "Desenvolvedora Senior" },
    to: { name: "Julia Santos", avatar: "JS", role: "Desenvolvedora Junior" },
    type: "sugestao",
    message: "Julia, percebi que você tem crescido muito nas últimas semanas! Uma sugestão: tente participar mais das discussões técnicas nas reuniões de planning. Sua perspectiva como desenvolvedora junior é muito valiosa para identificar pontos que podem não estar claros.",
    date: "2 dias atrás",
    isPublic: false,
    reactions: 3,
  },
];

const feedbackTypes = [
  { value: "elogio", label: "Elogio", icon: ThumbsUp, color: "success", description: "Reconheça conquistas e bons trabalhos" },
  { value: "construtivo", label: "Construtivo", icon: Lightbulb, color: "warning", description: "Sugira melhorias de forma positiva" },
  { value: "sugestao", label: "Sugestão", icon: HelpCircle, color: "info", description: "Dê dicas e recomendações" },
  { value: "agradecimento", label: "Agradecimento", icon: Heart, color: "primary", description: "Agradeça a ajuda recebida" },
];

const getTypeInfo = (type: string) => {
  const typeInfo = feedbackTypes.find(t => t.value === type);
  return typeInfo || feedbackTypes[0];
};

const getTypeBadge = (type: string) => {
  const info = getTypeInfo(type);
  return (
    <Badge className={`bg-${info.color} text-${info.color}-foreground`}>
      <info.icon className="h-3 w-3 mr-1" />
      {info.label}
    </Badge>
  );
};

export default function Feedback() {
  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Feedback</h1>
            <p className="text-muted-foreground">
              Envie e receba feedbacks contínuos para o desenvolvimento da equipe
            </p>
          </div>
          <Button className="gradient-primary shadow-glow">
            <Plus className="h-4 w-4 mr-2" />
            Enviar Feedback
          </Button>
        </div>

        {/* Quick Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-success-light">
                <ThumbsUp className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">156</p>
                <p className="text-sm text-muted-foreground">Feedbacks no Mês</p>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-primary-light">
                <Send className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">12</p>
                <p className="text-sm text-muted-foreground">Enviados por Você</p>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-info-light">
                <MessageSquare className="h-5 w-5 text-info" />
              </div>
              <div>
                <p className="text-2xl font-bold">8</p>
                <p className="text-sm text-muted-foreground">Recebidos por Você</p>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-lg bg-warning-light">
                <Star className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">85%</p>
                <p className="text-sm text-muted-foreground">Elogios</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Feedback Form */}
          <Card className="shadow-card lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="h-5 w-5 text-primary" />
                Enviar Feedback
              </CardTitle>
              <CardDescription>Compartilhe seu feedback com um colega</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Para quem?</label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma pessoa" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="maria">Maria Silva</SelectItem>
                    <SelectItem value="carlos">Carlos Souza</SelectItem>
                    <SelectItem value="ana">Ana Costa</SelectItem>
                    <SelectItem value="pedro">Pedro Lima</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Tipo de feedback</label>
                <div className="grid grid-cols-2 gap-2">
                  {feedbackTypes.map((type) => (
                    <Button
                      key={type.value}
                      variant="outline"
                      className="justify-start h-auto py-3 hover:border-primary"
                    >
                      <type.icon className={`h-4 w-4 mr-2 text-${type.color}`} />
                      <span className="text-sm">{type.label}</span>
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Mensagem</label>
                <Textarea 
                  placeholder="Escreva seu feedback aqui..." 
                  className="min-h-[120px] resize-none"
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" className="rounded" />
                  Feedback público
                </label>
                <Button className="gradient-primary">
                  <Send className="h-4 w-4 mr-2" />
                  Enviar
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Feed */}
          <div className="lg:col-span-2 space-y-4">
            <Tabs defaultValue="all" className="space-y-4">
              <div className="flex items-center justify-between">
                <TabsList className="bg-muted/50">
                  <TabsTrigger value="all">Todos</TabsTrigger>
                  <TabsTrigger value="received">Recebidos</TabsTrigger>
                  <TabsTrigger value="sent">Enviados</TabsTrigger>
                </TabsList>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="icon">
                    <Filter className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <TabsContent value="all" className="space-y-4 mt-0">
                {feedbacks.map((feedback) => (
                  <Card key={feedback.id} className="shadow-card hover:shadow-lg transition-shadow">
                    <CardContent className="p-5">
                      <div className="space-y-4">
                        {/* Header */}
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-10 w-10">
                              <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                                {feedback.from.avatar}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{feedback.from.name}</span>
                                <span className="text-muted-foreground">→</span>
                                <span className="font-medium">{feedback.to.name}</span>
                              </div>
                              <p className="text-xs text-muted-foreground">{feedback.from.role}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {getTypeBadge(feedback.type)}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem>
                                  <Reply className="h-4 w-4 mr-2" />
                                  Responder
                                </DropdownMenuItem>
                                <DropdownMenuItem>
                                  <Star className="h-4 w-4 mr-2" />
                                  Destacar
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>

                        {/* Message */}
                        <p className="text-sm leading-relaxed">{feedback.message}</p>

                        {/* Footer */}
                        <div className="flex items-center justify-between pt-2 border-t">
                          <div className="flex items-center gap-4">
                            <span className="text-xs text-muted-foreground">{feedback.date}</span>
                            {feedback.isPublic ? (
                              <Badge variant="outline" className="text-xs">Público</Badge>
                            ) : (
                              <Badge variant="outline" className="text-xs">Privado</Badge>
                            )}
                          </div>
                          <Button variant="ghost" size="sm" className="text-muted-foreground">
                            <Heart className="h-4 w-4 mr-1" />
                            {feedback.reactions}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              <TabsContent value="received" className="space-y-4 mt-0">
                <div className="text-center py-8 text-muted-foreground">
                  <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Feedbacks recebidos aparecerão aqui</p>
                </div>
              </TabsContent>

              <TabsContent value="sent" className="space-y-4 mt-0">
                <div className="text-center py-8 text-muted-foreground">
                  <Send className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Feedbacks enviados aparecerão aqui</p>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
