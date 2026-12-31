import { lazy, Suspense } from "react";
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
    </div>
  );
}
