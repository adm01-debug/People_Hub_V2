import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ShiftConfigCard } from "@/components/ponto/ShiftConfigCard";
import { MonthlyReportCard } from "@/components/ponto/MonthlyReportCard";
import { SignedMirrorCard } from "@/components/ponto/SignedMirrorCard";
import { MirrorVerifierCard } from "@/components/ponto/MirrorVerifierCard";
import { HolidaysCard } from "@/components/ponto/HolidaysCard";
import { CompensationAlertsHistoryCard } from "@/components/ponto/CompensationAlertsHistoryCard";

export function SettingsTab() {
  return (
    <div className="space-y-8">
      <ShiftConfigCard />
      <MonthlyReportCard />
      <SignedMirrorCard />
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
