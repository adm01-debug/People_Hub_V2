import * as React from "react";
// Usando React para evitar erro de TS6133
const _forceReact = React.version;
import { AppLayout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Clock, 
  Umbrella, 
  ArrowRight,
  History,
  CalendarDays
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const jornadaCards = [
  {
    title: "Ponto Eletrônico",
    description: "Registre suas entradas, saídas e acompanhe seu espelho de ponto.",
    icon: Clock,
    url: "/jornada/ponto",
    color: "text-blue-500",
    bg: "bg-blue-50"
  },
  {
    title: "Banco de Horas",
    description: "Saldo de horas extras, compensações e extrato detalhado.",
    icon: History,
    url: "/jornada/banco-horas",
    color: "text-orange-500",
    bg: "bg-orange-50"
  },
  {
    title: "Férias",
    description: "Consulte seu saldo, períodos aquisitos e solicite agendamentos.",
    icon: Umbrella,
    url: "/jornada/ferias",
    color: "text-cyan-500",
    bg: "bg-cyan-50"
  },
  {
    title: "Calendário",
    description: "Escalas de trabalho, feriados e eventos do departamento.",
    icon: CalendarDays,
    url: "/jornada/calendario",
    color: "text-emerald-500",
    bg: "bg-emerald-50"
  }
];

export default function JornadaPage() {
  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Clock className="h-6 w-6" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Minha Jornada</h1>
          </div>
          <p className="text-muted-foreground">
            Acompanhe seu tempo, saldo de horas e planejamento de descanso.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2">
          {jornadaCards.map((card) => (
            <Card key={card.title} className="group hover:shadow-lg transition-all duration-300 border-border/50 overflow-hidden">
              <CardHeader className="flex flex-row items-center gap-4 pb-2">
                <div className={`p-3 rounded-xl ${card.bg} ${card.color} group-hover:scale-110 transition-transform`}>
                  <card.icon className="h-6 w-6" />
                </div>
                <div className="flex-1">
                  <CardTitle className="text-xl">{card.title}</CardTitle>
                  <CardDescription className="line-clamp-1">{card.description}</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex justify-between items-center mt-4">
                  <div className="text-sm text-muted-foreground">
                    Saldo atual: <strong>+4h 20m</strong>
                  </div>
                  <Button variant="ghost" size="sm" asChild className="group-hover:translate-x-1 transition-transform">
                    <Link to={card.url} className="flex items-center gap-1">
                      Ver detalhes <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
