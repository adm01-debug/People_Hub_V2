import * as React from "react";
// Usando React para evitar erro de TS6133
const _forceReact = React.version;
import { AppLayout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  FileText, 
  CreditCard, 
  Trophy, 
  Bus, 
  ArrowRight,
  BadgeDollarSign
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const financeCards = [
  {
    title: "Holerites",
    description: "Visualize e baixe seus recibos de pagamento mensais.",
    icon: FileText,
    url: "/financeiro/holerites",
    color: "text-blue-500",
    bg: "bg-blue-50"
  },
  {
    title: "Comprovantes",
    description: "Acesse os comprovantes de depósitos e transferências bancárias.",
    icon: CreditCard,
    url: "/financeiro/comprovantes",
    color: "text-purple-500",
    bg: "bg-purple-50"
  },
  {
    title: "Remuneração Variável",
    description: "Acompanhe suas premiações, bônus e metas financeiras.",
    icon: Trophy,
    url: "/financeiro/premiacoes",
    color: "text-yellow-500",
    bg: "bg-yellow-50"
  },
  {
    title: "Vale Transporte",
    description: "Datas de recarga, valores e histórico de utilização.",
    icon: Bus,
    url: "/financeiro/vt",
    color: "text-green-500",
    bg: "bg-green-50"
  }
];

export default function FinanceiroPage() {
  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <BadgeDollarSign className="h-6 w-6" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Financeiro</h1>
          </div>
          <p className="text-muted-foreground">
            Sua vida financeira na empresa em um só lugar.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2">
          {financeCards.map((card) => (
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
                    Última atualização hoje
                  </div>
                  <Button variant="ghost" size="sm" asChild className="group-hover:translate-x-1 transition-transform">
                    <Link to={card.url} className="flex items-center gap-1">
                      Acessar <ArrowRight className="h-4 w-4" />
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
