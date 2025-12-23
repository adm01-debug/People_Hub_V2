import { useState } from "react";
import { 
  ChevronLeft, 
  ChevronRight, 
  Save, 
  Send,
  Star,
  MessageSquare,
  User,
  CheckCircle2
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

interface Question {
  id: string;
  text: string;
  helpText?: string;
}

interface Competency {
  id: string;
  name: string;
  description: string;
  icon: string;
  questions: Question[];
}

const competencies: Competency[] = [
  {
    id: "communication",
    name: "Comunicação",
    description: "Capacidade de se expressar de forma clara e eficaz",
    icon: "💬",
    questions: [
      { id: "comm1", text: "Comunica-se de forma clara e objetiva em reuniões e apresentações", helpText: "Considere a clareza, objetividade e capacidade de síntese" },
      { id: "comm2", text: "Pratica a escuta ativa e demonstra interesse genuíno nas opiniões dos outros", helpText: "Avalie a atenção dada às contribuições de colegas" },
      { id: "comm3", text: "Adapta sua comunicação ao público e contexto apropriado", helpText: "Considere a flexibilidade de linguagem e tom" },
      { id: "comm4", text: "Fornece feedbacks construtivos de maneira respeitosa e empática", helpText: "Avalie a qualidade e frequência dos feedbacks" },
    ]
  },
  {
    id: "teamwork",
    name: "Trabalho em Equipe",
    description: "Colaboração e contribuição para objetivos coletivos",
    icon: "🤝",
    questions: [
      { id: "team1", text: "Colabora ativamente com colegas para alcançar objetivos comuns", helpText: "Considere a disponibilidade e proatividade" },
      { id: "team2", text: "Compartilha conhecimento e informações relevantes com a equipe", helpText: "Avalie a abertura e disposição para ensinar" },
      { id: "team3", text: "Demonstra respeito e valoriza a diversidade de opiniões", helpText: "Considere a inclusão e respeito às diferenças" },
      { id: "team4", text: "Contribui para um ambiente de trabalho positivo e motivador", helpText: "Avalie o impacto no clima da equipe" },
    ]
  },
  {
    id: "results",
    name: "Orientação para Resultados",
    description: "Foco em entregar resultados de qualidade",
    icon: "🎯",
    questions: [
      { id: "res1", text: "Entrega tarefas e projetos dentro dos prazos estabelecidos", helpText: "Considere pontualidade e gestão do tempo" },
      { id: "res2", text: "Mantém alto padrão de qualidade em suas entregas", helpText: "Avalie a atenção aos detalhes e excelência" },
      { id: "res3", text: "Demonstra proatividade na resolução de problemas", helpText: "Considere a iniciativa e autonomia" },
      { id: "res4", text: "Busca continuamente melhorar processos e resultados", helpText: "Avalie a mentalidade de melhoria contínua" },
    ]
  },
  {
    id: "leadership",
    name: "Liderança",
    description: "Capacidade de influenciar e inspirar outros",
    icon: "⭐",
    questions: [
      { id: "lead1", text: "Inspira e motiva colegas a alcançarem seu potencial", helpText: "Considere o impacto positivo nos outros" },
      { id: "lead2", text: "Assume responsabilidade por decisões e resultados", helpText: "Avalie a accountability e ownership" },
      { id: "lead3", text: "Desenvolve e mentora outros membros da equipe", helpText: "Considere investimento no crescimento alheio" },
      { id: "lead4", text: "Demonstra inteligência emocional em situações desafiadoras", helpText: "Avalie equilíbrio e maturidade emocional" },
    ]
  },
  {
    id: "innovation",
    name: "Inovação e Criatividade",
    description: "Busca por soluções criativas e melhorias",
    icon: "💡",
    questions: [
      { id: "inn1", text: "Propõe ideias e soluções inovadoras para desafios", helpText: "Considere a criatividade e originalidade" },
      { id: "inn2", text: "Está aberto a experimentar novas abordagens e tecnologias", helpText: "Avalie a adaptabilidade e curiosidade" },
      { id: "inn3", text: "Questiona o status quo de forma construtiva", helpText: "Considere a capacidade de desafiar padrões" },
      { id: "inn4", text: "Aprende rapidamente com erros e fracassos", helpText: "Avalie a resiliência e aprendizado contínuo" },
    ]
  },
];

const ratingLabels = [
  { value: 1, label: "Insuficiente", description: "Precisa de desenvolvimento significativo", color: "destructive" },
  { value: 2, label: "Em Desenvolvimento", description: "Abaixo das expectativas", color: "warning" },
  { value: 3, label: "Atende", description: "Atende às expectativas", color: "info" },
  { value: 4, label: "Supera", description: "Acima das expectativas", color: "success" },
  { value: 5, label: "Excepcional", description: "Referência na competência", color: "primary" },
];

interface EvaluationFormProps {
  evaluee: {
    name: string;
    role: string;
    avatar: string;
  };
  evaluationType: string;
  onClose: () => void;
}

export function EvaluationForm({ evaluee, evaluationType, onClose }: EvaluationFormProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [generalComments, setGeneralComments] = useState("");

  const totalSteps = competencies.length + 1; // competencies + final review
  const progress = ((currentStep + 1) / totalSteps) * 100;

  const currentCompetency = competencies[currentStep];
  const isReviewStep = currentStep === competencies.length;

  const getCompetencyScore = (competencyId: string) => {
    const competency = competencies.find(c => c.id === competencyId);
    if (!competency) return 0;
    
    const questionRatings = competency.questions
      .map(q => ratings[q.id])
      .filter(r => r !== undefined);
    
    if (questionRatings.length === 0) return 0;
    return questionRatings.reduce((a, b) => a + b, 0) / questionRatings.length;
  };

  const getOverallScore = () => {
    const scores = competencies.map(c => getCompetencyScore(c.id)).filter(s => s > 0);
    if (scores.length === 0) return 0;
    return scores.reduce((a, b) => a + b, 0) / scores.length;
  };

  const isCompetencyComplete = (competencyId: string) => {
    const competency = competencies.find(c => c.id === competencyId);
    if (!competency) return false;
    return competency.questions.every(q => ratings[q.id] !== undefined);
  };

  const canProceed = () => {
    if (isReviewStep) return true;
    return isCompetencyComplete(currentCompetency.id);
  };

  const handleRating = (questionId: string, value: number) => {
    setRatings(prev => ({ ...prev, [questionId]: value }));
  };

  const handleComment = (competencyId: string, value: string) => {
    setComments(prev => ({ ...prev, [competencyId]: value }));
  };

  const handleSubmit = () => {
    toast({
      title: "Avaliação enviada!",
      description: `Sua avaliação de ${evaluee.name} foi registrada com sucesso.`,
    });
    onClose();
  };

  const handleSaveDraft = () => {
    toast({
      title: "Rascunho salvo",
      description: "Você pode continuar esta avaliação depois.",
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onClose}>
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              <AvatarFallback className="bg-primary text-primary-foreground">
                {evaluee.avatar}
              </AvatarFallback>
            </Avatar>
            <div>
              <h2 className="font-semibold text-lg">{evaluee.name}</h2>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">{evaluee.role}</span>
                <Badge variant="outline">{evaluationType}</Badge>
              </div>
            </div>
          </div>
        </div>
        <Button variant="outline" onClick={handleSaveDraft}>
          <Save className="h-4 w-4 mr-2" />
          Salvar Rascunho
        </Button>
      </div>

      {/* Progress */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">
            {isReviewStep ? "Revisão Final" : `${currentStep + 1}. ${currentCompetency.name}`}
          </span>
          <span className="text-muted-foreground">
            Etapa {currentStep + 1} de {totalSteps}
          </span>
        </div>
        <Progress value={progress} className="h-2" />
        <div className="flex justify-between">
          {competencies.map((comp, idx) => (
            <button
              key={comp.id}
              onClick={() => setCurrentStep(idx)}
              className={cn(
                "flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition-all",
                idx === currentStep && "bg-primary text-primary-foreground",
                idx < currentStep && isCompetencyComplete(comp.id) && "bg-success text-success-foreground",
                idx < currentStep && !isCompetencyComplete(comp.id) && "bg-warning text-warning-foreground",
                idx > currentStep && "bg-muted text-muted-foreground"
              )}
            >
              {idx < currentStep && isCompetencyComplete(comp.id) ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                comp.icon
              )}
            </button>
          ))}
          <button
            onClick={() => setCurrentStep(competencies.length)}
            className={cn(
              "flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition-all",
              isReviewStep && "bg-primary text-primary-foreground",
              !isReviewStep && "bg-muted text-muted-foreground"
            )}
          >
            📋
          </button>
        </div>
      </div>

      {/* Content */}
      {!isReviewStep ? (
        <Card className="shadow-card">
          <CardHeader>
            <div className="flex items-center gap-3">
              <span className="text-3xl">{currentCompetency.icon}</span>
              <div>
                <CardTitle>{currentCompetency.name}</CardTitle>
                <CardDescription>{currentCompetency.description}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {currentCompetency.questions.map((question, idx) => (
              <div key={question.id} className="space-y-3 p-4 rounded-lg bg-muted/30">
                <div className="space-y-1">
                  <p className="font-medium">
                    {idx + 1}. {question.text}
                  </p>
                  {question.helpText && (
                    <p className="text-sm text-muted-foreground">{question.helpText}</p>
                  )}
                </div>
                
                {/* Rating Scale */}
                <div className="flex flex-wrap gap-2">
                  {ratingLabels.map((rating) => (
                    <button
                      key={rating.value}
                      onClick={() => handleRating(question.id, rating.value)}
                      className={cn(
                        "flex flex-col items-center p-3 rounded-lg border-2 transition-all min-w-[100px]",
                        ratings[question.id] === rating.value
                          ? `border-${rating.color} bg-${rating.color}-light`
                          : "border-transparent bg-muted/50 hover:bg-muted"
                      )}
                    >
                      <div className="flex items-center gap-1 mb-1">
                        {[...Array(rating.value)].map((_, i) => (
                          <Star
                            key={i}
                            className={cn(
                              "h-3 w-3",
                              ratings[question.id] === rating.value
                                ? "text-warning fill-warning"
                                : "text-muted-foreground"
                            )}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-medium">{rating.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {/* Competency Comment */}
            <div className="space-y-2 pt-4 border-t">
              <label className="flex items-center gap-2 text-sm font-medium">
                <MessageSquare className="h-4 w-4" />
                Comentários sobre {currentCompetency.name} (opcional)
              </label>
              <Textarea
                placeholder={`Adicione observações específicas sobre ${currentCompetency.name}...`}
                value={comments[currentCompetency.id] || ""}
                onChange={(e) => handleComment(currentCompetency.id, e.target.value)}
                className="min-h-[100px] resize-none"
              />
            </div>
          </CardContent>
        </Card>
      ) : (
        /* Review Step */
        <div className="space-y-6">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5 text-warning" />
                Resumo da Avaliação
              </CardTitle>
              <CardDescription>Revise suas notas antes de enviar</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg bg-primary-light">
                <span className="font-medium">Nota Geral</span>
                <div className="flex items-center gap-2">
                  <span className="text-3xl font-bold text-primary">
                    {getOverallScore().toFixed(1)}
                  </span>
                  <span className="text-sm text-muted-foreground">/ 5.0</span>
                </div>
              </div>

              <div className="grid gap-3">
                {competencies.map((comp) => {
                  const score = getCompetencyScore(comp.id);
                  const isComplete = isCompetencyComplete(comp.id);
                  return (
                    <div
                      key={comp.id}
                      className="flex items-center justify-between p-3 rounded-lg border"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{comp.icon}</span>
                        <div>
                          <p className="font-medium">{comp.name}</p>
                          {comments[comp.id] && (
                            <p className="text-xs text-muted-foreground truncate max-w-[300px]">
                              💬 {comments[comp.id]}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {isComplete ? (
                          <>
                            <div className="flex items-center">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={cn(
                                    "h-4 w-4",
                                    i < Math.round(score)
                                      ? "text-warning fill-warning"
                                      : "text-muted"
                                  )}
                                />
                              ))}
                            </div>
                            <span className="font-semibold w-8 text-right">
                              {score.toFixed(1)}
                            </span>
                          </>
                        ) : (
                          <Badge variant="outline" className="text-warning border-warning">
                            Incompleto
                          </Badge>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setCurrentStep(competencies.indexOf(comp))}
                        >
                          Editar
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Comentários Gerais
              </CardTitle>
              <CardDescription>
                Adicione observações gerais sobre o desempenho
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Escreva seus comentários gerais sobre o avaliado, pontos fortes, oportunidades de melhoria, sugestões de desenvolvimento..."
                value={generalComments}
                onChange={(e) => setGeneralComments(e.target.value)}
                className="min-h-[150px] resize-none"
              />
            </CardContent>
          </Card>
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between pt-4 border-t">
        <Button
          variant="outline"
          onClick={() => setCurrentStep(prev => prev - 1)}
          disabled={currentStep === 0}
        >
          <ChevronLeft className="h-4 w-4 mr-2" />
          Anterior
        </Button>

        {isReviewStep ? (
          <Button 
            className="gradient-primary shadow-glow"
            onClick={handleSubmit}
          >
            <Send className="h-4 w-4 mr-2" />
            Enviar Avaliação
          </Button>
        ) : (
          <Button
            onClick={() => setCurrentStep(prev => prev + 1)}
            disabled={!canProceed()}
          >
            Próximo
            <ChevronRight className="h-4 w-4 ml-2" />
          </Button>
        )}
      </div>
    </div>
  );
}
