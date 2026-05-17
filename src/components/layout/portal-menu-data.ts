import { 
  CreditCard, 
  Clock, 
  Heart, 
  Umbrella, 
  AlertTriangle, 
  Trophy, 
  Bus,
  FileText,
  BadgeDollarSign
} from "lucide-react";

export const portalMenuItems = [
  {
    title: "Financeiro",
    icon: BadgeDollarSign,
    items: [
      { title: "Holerites", url: "/financeiro/holerites", icon: FileText, description: "Recibos de pagamento" },
      { title: "Comprovantes", url: "/financeiro/comprovantes", icon: CreditCard, description: "Pagamentos bancários" },
      { title: "Remuneração Variável", url: "/financeiro/premiações", icon: Trophy, description: "Prêmios e bônus" },
      { title: "Vale Transporte", icon: Bus, url: "/financeiro/vt", description: "Recargas e datas" },
    ]
  },
  {
    title: "Jornada",
    icon: Clock,
    items: [
      { title: "Ponto Eletrônico", url: "/jornada/ponto", icon: Clock, description: "Entradas e saídas" },
      { title: "Banco de Horas", url: "/jornada/banco-horas", icon: Clock, description: "Saldo e extras" },
      { title: "Férias", url: "/jornada/ferias", icon: Umbrella, description: "Saldo e períodos" },
    ]
  },
  {
    title: "Bem-estar & Info",
    icon: Heart,
    items: [
      { title: "Benefícios", url: "/beneficios", icon: Heart, description: "Plano de saúde e outros" },
      { title: "Ocorrências", url: "/ocorrencias", icon: AlertTriangle, description: "Faltas e avisos" },
    ]
  }
];
