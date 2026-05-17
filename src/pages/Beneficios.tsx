import * as React from "react";
// Usando React para evitar erro de TS6133
const _forceReact = React.version;
import { AppLayout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Heart, 
  Stethoscope, 
  ShieldCheck, 
  ArrowRight,
  AlertTriangle,
  Info
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const beneficioCards = [
  {
    title: "Plano de Saúde",
    description: "Detalhes da apólice, rede credenciada e extrato de utilização.",
    icon: Stethoscope,
    url: "/beneficios/saude",
    color: "text-red-500",
    bg: "bg-red-50"
  },
  {
    title: "Seguro de Vida",
    description: "Coberturas, beneficiários e certificados do seu plano.",
    icon: ShieldCheck,
    url: "/beneficios/seguro",
    color: "text-blue-500",
    bg: "bg-blue-50"
  },
  {
    title: "Ocorrências",
    description: "Acompanhe faltas, advertências ou suspensões registradas.",
    icon: AlertTriangle,
    url: "/ocorrencias",
    color: "text-yellow-600",
    bg: "bg-yellow-50"
  },
  {
    title: "Políticas Internas",
    description: "Manuais do colaborador e normas da organização.",
    icon: Info,
    url: "/politicas",
    color: "text-slate-500",
    bg: "bg-slate-50"
  }
];

export default function BeneficiosPage() {
  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Heart className="h-6 w-6" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Benefícios & Ocorrências</h1>
          </div>
          <p className="text-muted-foreground">
            Tudo sobre seu bem-estar e histórico funcional na empresa.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2">
          {beneficioCards.map((card) => (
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
                  <div className="text-sm text-muted-foreground italic">
                    {card.title === "Ocorrências" ? "Nenhuma ocorrência este mês" : "Plano ativo"}
                  </div>
                  <Button variant="ghost" size="sm" asChild className="group-hover:translate-x-1 transition-transform">
                    <Link to={card.url} className="flex items-center gap-1">
                      Explorar <ArrowRight className="h-4 w-4" />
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
