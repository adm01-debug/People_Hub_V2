import { lazy, Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ShiftConfigCard } from "@/components/ponto/ShiftConfigCard";
import { MonthlyReportCard } from "@/components/ponto/MonthlyReportCard";
import { MirrorVerifierCard } from "@/components/ponto/MirrorVerifierCard";
import { HolidaysCard } from "@/components/ponto/HolidaysCard";
import { CompensationAlertsHistoryCard } from "@/components/ponto/CompensationAlertsHistoryCard";

// O espelho assinado carrega jsPDF + autotable (~780 kB). Fica fora do
// chunk da rota para nao pesar no primeiro acesso ao Ponto.
const SignedMirrorCard = lazy(() =>
  import("@/components/ponto/SignedMirrorCard").then((m) => ({ default: m.SignedMirrorCard })),
);

export function SettingsTab() {
  return (
    <div className="space-y-8">
      <ShiftConfigCard />
      <MonthlyReportCard />
      <Suspense fallback={<Card><CardContent className="p-6 text-sm text-muted-foreground">Carregando espelho assinado…</CardContent></Card>}>
        <SignedMirrorCard />
      </Suspense>
      <MirrorVerifierCard />
      <HolidaysCard />
      <CompensationAlertsHistoryCard />
      <Card>
        <CardHeader>
          <CardTitle>Preferências pessoais</CardTitle>
          <CardDescription>Ajustes rápidos da sua experiência no ponto</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between p-4 border rounded-xl">
            <div className="space-y-1">
              <p className="font-bold">Notificações Push</p>
              <p className="text-xs text-muted-foreground">Lembretes de entrada e saída</p>
            </div>
            <Badge>Ativado</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
