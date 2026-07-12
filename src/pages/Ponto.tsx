import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Clock,
  History,
  Settings as SettingsIcon,
  CheckCircle2,
  AlertCircle,
  Timer,
  Coffee,
  LogOut,
  LogIn,
  ShieldCheck,
} from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { usePonto } from "@/hooks/ponto/usePonto";
import { useTimeAdjustments } from "@/hooks/ponto/useTimeAdjustments";
import { PontoHistoryTable } from "@/components/ponto/PontoHistoryTable";
import { AdjustmentsList } from "@/components/ponto/AdjustmentsList";
import { NewAdjustmentDialog } from "@/components/ponto/NewAdjustmentDialog";
import { ManagerAdjustmentsQueue } from "@/components/ponto/ManagerAdjustmentsQueue";
import { ManagerAbsencesQueue } from "@/components/ponto/ManagerAbsencesQueue";
import { MonthlyReportCard } from "@/components/ponto/MonthlyReportCard";
import { SignedMirrorCard } from "@/components/ponto/SignedMirrorCard";
import { MirrorVerifierCard } from "@/components/ponto/MirrorVerifierCard";
import { CompensationAlertsHistoryCard } from "@/components/ponto/CompensationAlertsHistoryCard";
import { TeamAttendanceHeatmap } from "@/components/ponto/TeamAttendanceHeatmap";
import { HoursBankCard } from "@/components/ponto/HoursBankCard";
import { CompensationRulesCard } from "@/components/ponto/CompensationRulesCard";
import { AnalyticsCard } from "@/components/ponto/AnalyticsCard";
import { AiInsightsCard } from "@/components/ponto/AiInsightsCard";
import { CltComplianceCard } from "@/components/ponto/CltComplianceCard";
import { ShiftConfigCard } from "@/components/ponto/ShiftConfigCard";
import { HolidaysCard } from "@/components/ponto/HolidaysCard";
import { AbsencesCard } from "@/components/ponto/AbsencesCard";
import { LocationCard } from "@/components/ponto/LocationCard";
import { useAuth } from "@/hooks/useAuth";
import { useGeolocation } from "@/hooks/useGeolocation";
import { usePerimeterConfig } from "@/hooks/ponto/usePerimeterConfig";
import { evaluatePerimeter } from "@/lib/ponto/perimeter";
import { evaluatePontoGuard } from "@/lib/ponto/pontoGuard";
import { toast } from "@/hooks/use-toast";
import type { PontoActionType } from "@/hooks/ponto/usePonto";

const EVENT_META = {
  check_in: { label: "Entrada", icon: LogIn, color: "text-green-500" },
  break_start: { label: "Início Intervalo", icon: Coffee, color: "text-orange-500" },
  break_end: { label: "Fim Intervalo", icon: Timer, color: "text-blue-500" },
  check_out: { label: "Saída", icon: LogOut, color: "text-red-500" },
} as const;

import { todaysWorkedMinutes } from "@/lib/ponto/workedMinutes";

const DAILY_TARGET_MIN = 480; // 8h

function fmtHM(min: number): string {
  const m = Math.max(0, Math.round(min));
  return `${String(Math.floor(m / 60)).padStart(2, "0")}h ${String(m % 60).padStart(2, "0")}m`;
}

const Ponto = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const { status, lastEntry, handleAction, entries, loading: loadingEntries } = usePonto();
  const geo = useGeolocation(true);
  const geoPayload =
    geo.status === "granted" && geo.position
      ? {
          latitude: geo.position.latitude,
          longitude: geo.position.longitude,
          accuracy: geo.position.accuracy,
        }
      : null;
  const { adjustments, isLoading: loadingAdjustments } = useTimeAdjustments();
  const { user, hasRole } = useAuth();
  const canReview = hasRole("admin") || hasRole("gestor");
  const { config: perimeterConfig } = usePerimeterConfig(user?.id);

  const perimeter = evaluatePerimeter({
    position: geo.position ?? null,
    office:
      perimeterConfig?.officeLatitude != null && perimeterConfig?.officeLongitude != null
        ? {
            latitude: perimeterConfig.officeLatitude,
            longitude: perimeterConfig.officeLongitude,
          }
        : null,
    radiusMeters: perimeterConfig?.radiusMeters ?? null,
  });

  /**
   * Guarda o ponto quando a política exige geolocalização. Bloqueia o INSERT
   * se: (a) require_location=true e sem sinal GPS, ou (b) usuário claramente
   * fora do perímetro. `unknown` (sem sede configurada) NÃO bloqueia — deixa
   * o admin configurar depois sem travar o time.
   */
  const guardedHandleAction = async (
    type: PontoActionType,
    payload: typeof geoPayload,
  ) => {
    const guard = evaluatePontoGuard({
      requireLocation: perimeterConfig?.requireLocation ?? false,
      hasGpsSignal: payload !== null,
      perimeter: perimeter.status,
      distanceMeters: perimeter.distanceMeters,
    });
    if (!guard.ok) {
      toast({
        title:
          guard.reason === "missing_location"
            ? "Localização obrigatória"
            : "Fora do perímetro da sede",
        description: guard.message,
        variant: "destructive",
      });
      return;
    }
    await handleAction(type, payload, {
      status: perimeter.status,
      distanceMeters: perimeter.distanceMeters,
    });
  };

  const workedMin = todaysWorkedMinutes(entries, currentTime);
  const remainingMin = Math.max(0, DAILY_TARGET_MIN - workedMin);
  const progressPct = Math.min(100, Math.round((workedMin / DAILY_TARGET_MIN) * 100));

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);


  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-8 pb-20">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline" className="px-2 py-0.5 border-primary/20 bg-primary/5 text-primary animate-pulse">
                Sistema de Ponto em Tempo Real
              </Badge>
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-foreground lg:text-5xl">
              Ponto <span className="text-primary">Eletrônico</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl">
              Registre sua jornada com geolocalização e inteligência, garantindo transparência e precisão em cada segundo.
            </p>
          </div>
          
          <div className="bg-card/50 backdrop-blur-sm border rounded-2xl p-6 shadow-sm min-w-[240px] flex flex-col items-center justify-center">
            <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-1">Hora Atual</span>
            <span className="text-4xl font-mono font-bold text-primary tabular-nums">
              {format(currentTime, "HH:mm:ss")}
            </span>
            <span className="text-xs text-muted-foreground mt-1 font-medium">
              {format(currentTime, "EEEE, dd 'de' MMMM", { locale: ptBR })}
            </span>
          </div>
        </div>

        <Tabs defaultValue="register" className="w-full">
          <div className="flex items-center justify-between mb-6 overflow-x-auto pb-2 scrollbar-none">
            <TabsList className="bg-muted/50 p-1">
              <TabsTrigger value="register" className="gap-2">
                <Clock className="w-4 h-4" /> Registrar
              </TabsTrigger>
              <TabsTrigger value="history" className="gap-2">
                <History className="w-4 h-4" /> Histórico
              </TabsTrigger>
              <TabsTrigger value="adjustments" className="gap-2">
                <AlertCircle className="w-4 h-4" /> Ajustes
              </TabsTrigger>
              {canReview && (
                <TabsTrigger value="manager" className="gap-2">
                  <ShieldCheck className="w-4 h-4" /> Aprovações
                </TabsTrigger>
              )}
              <TabsTrigger value="settings" className="gap-2">
                <SettingsIcon className="w-4 h-4" /> Configurações
              </TabsTrigger>
            </TabsList>
            
            <div className="hidden md:flex items-center gap-4 text-sm font-medium">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span>Geolocalização Ativa</span>
              </div>
            </div>
          </div>

          <TabsContent value="register" className="mt-0 outline-none">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Main Punch Card */}
              <Card className="lg:col-span-2 overflow-hidden border-2 border-primary/10 shadow-xl shadow-primary/5">
                <CardHeader className="border-b bg-muted/30 pb-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle className="text-2xl">Bater Ponto</CardTitle>
                      <CardDescription>Confirme sua localização para registrar</CardDescription>
                    </div>
                    <Badge variant={status === "working" ? "default" : status === "break" ? "secondary" : "outline"} className="px-4 py-1 text-sm font-bold">
                      {status === "working" ? "EM JORNADA" : status === "break" ? "EM INTERVALO" : "FORA DE TURNO"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-8">
                  <div className="flex flex-col items-center justify-center space-y-10">
                    <div className="relative">
                      <div className="absolute inset-0 bg-primary/20 rounded-full blur-3xl scale-150 animate-pulse" />
                      <div className="relative w-48 h-48 rounded-full border-8 border-background bg-card flex flex-col items-center justify-center shadow-inner z-10 overflow-hidden">
                         <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary via-transparent to-transparent" />
                         <Timer className="w-12 h-12 text-primary mb-2 animate-bounce" />
                         <span className="text-3xl font-mono font-bold tracking-tight">08:00</span>
                         <span className="text-[10px] uppercase font-bold text-muted-foreground">Meta Diária</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 w-full max-w-md">
                      {status === "outside" ? (
                        <Button 
                          size="lg" 
                          className="col-span-2 h-24 text-xl font-bold rounded-2xl shadow-lg shadow-primary/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
                          onClick={() => guardedHandleAction("check_in", geoPayload)}
                        >
                          <LogIn className="w-6 h-6 mr-3" /> Registrar Entrada
                        </Button>
                      ) : status === "working" ? (
                        <>
                          <Button 
                            variant="secondary" 
                            size="lg" 
                            className="h-24 text-lg font-bold rounded-2xl border-2 border-primary/10 hover:bg-primary/5 transition-all"
                            onClick={() => guardedHandleAction("break_start", geoPayload)}
                          >
                            <Coffee className="w-6 h-6 mr-3" /> Pausa
                          </Button>
                          <Button 
                            variant="destructive" 
                            size="lg" 
                            className="h-24 text-lg font-bold rounded-2xl shadow-lg shadow-destructive/20 transition-all hover:scale-[1.02]"
                            onClick={() => guardedHandleAction("check_out", geoPayload)}
                          >
                            <LogOut className="w-6 h-6 mr-3" /> Finalizar
                          </Button>
                        </>
                      ) : (
                        <Button 
                          size="lg" 
                          className="col-span-2 h-24 text-xl font-bold rounded-2xl shadow-lg shadow-primary/25 transition-all"
                          onClick={() => guardedHandleAction("break_end", geoPayload)}
                        >
                          <Timer className="w-6 h-6 mr-3" /> Retornar ao Trabalho
                        </Button>
                      )}
                    </div>

                    <LocationCard geo={geo} />

                  </div>
                </CardContent>
              </Card>

              {/* Side Stats */}
              <div className="space-y-6">
                <Card className="overflow-hidden border-none bg-gradient-to-br from-primary/10 to-transparent">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold uppercase text-primary tracking-wider">Status de Hoje</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between items-end">
                      <div>
                        <p className="text-3xl font-bold tabular-nums">{fmtHM(workedMin)}</p>
                        <p className="text-xs text-muted-foreground">Trabalhado até agora</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-semibold text-muted-foreground tabular-nums">{fmtHM(remainingMin)}</p>
                        <p className="text-xs text-muted-foreground">Restante</p>
                      </div>
                    </div>
                    <div
                      className="w-full h-3 bg-background rounded-full overflow-hidden border"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={progressPct}
                      aria-label="Progresso da jornada diária"
                    >
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${progressPct}%` }}
                        transition={{ duration: 1.2, ease: "easeOut" }}
                        className="h-full bg-primary"
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2 border-b">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <History className="w-5 h-5 text-primary" /> Últimos Eventos
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 px-0">
                    <div className="space-y-0">
                      {loadingEntries && entries.length === 0 ? (
                        <p className="px-6 py-8 text-sm text-muted-foreground text-center">
                          Carregando eventos…
                        </p>
                      ) : entries.length === 0 ? (
                        <p className="px-6 py-8 text-sm text-muted-foreground text-center">
                          Nenhum evento registrado ainda hoje.
                        </p>
                      ) : (
                        entries.slice(0, 5).map((e) => {
                          const meta = EVENT_META[e.type as keyof typeof EVENT_META] ?? {
                            label: e.type,
                            icon: Clock,
                            color: "text-muted-foreground",
                          };
                          const d = new Date(e.entry_at);
                          const isToday =
                            d.toDateString() === new Date().toDateString();
                          const Icon = meta.icon;
                          return (
                            <div
                              key={e.id}
                              className="flex items-center gap-4 px-6 py-4 hover:bg-muted/50 transition-colors border-b last:border-0"
                            >
                              <div
                                className={cn(
                                  "p-2 rounded-lg bg-background border shadow-sm",
                                  meta.color,
                                )}
                              >
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="flex-1">
                                <p className="text-sm font-bold">{meta.label}</p>
                                <p className="text-xs text-muted-foreground">
                                  {isToday ? "Hoje" : d.toLocaleDateString("pt-BR")}
                                </p>
                              </div>
                              <p className="text-sm font-mono font-bold">
                                {d.toLocaleTimeString("pt-BR", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </p>
                            </div>
                          );
                        })
                      )}
                      {lastEntry && (
                        <motion.div 
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          className="flex items-center gap-4 px-6 py-4 bg-primary/5 border-b last:border-0"
                        >
                          <div className="p-2 rounded-lg bg-primary text-white shadow-sm">
                            <CheckCircle2 className="w-4 h-4" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-bold">{lastEntry.type}</p>
                            <p className="text-xs text-muted-foreground">Agora</p>
                          </div>
                          <p className="text-sm font-mono font-bold text-primary">{lastEntry.time}</p>
                        </motion.div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="history">
             <div className="space-y-8">
              <HoursBankCard entries={entries} />
              <CompensationRulesCard entries={entries} />
               <AnalyticsCard entries={entries} />
               <AiInsightsCard entries={entries} />
               <CltComplianceCard entries={entries} />
               <Card>
                  <CardHeader>
                    <CardTitle>Histórico Detalhado</CardTitle>
                    <CardDescription>Acompanhe seus registros mais recentes agrupados por dia.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <PontoHistoryTable entries={entries} loading={loadingEntries} adjustments={adjustments} />
                  </CardContent>
               </Card>
             </div>
          </TabsContent>

          <TabsContent value="adjustments">
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <Card>
                  <CardHeader>
                    <CardTitle>Solicitar Ajuste</CardTitle>
                    <CardDescription>Esqueceu de bater o ponto? Solicite a correção aqui.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground bg-muted/30 p-4 rounded-lg border border-dashed">
                      Selecione o registro ou a data ausente para enviar uma justificativa ao seu gestor.
                    </p>
                    <NewAdjustmentDialog />
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Minhas solicitações</CardTitle>
                    <CardDescription>Status das suas solicitações de ajuste</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <AdjustmentsList adjustments={adjustments} isLoading={loadingAdjustments} />
                  </CardContent>
                </Card>
              </div>
              <AbsencesCard />
            </div>
          </TabsContent>

          {canReview && (
            <TabsContent value="manager">
              <div className="space-y-8">
                <TeamAttendanceHeatmap />
                <ManagerAdjustmentsQueue />
                <ManagerAbsencesQueue />
              </div>
            </TabsContent>
          )}



          <TabsContent value="settings">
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
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
};

export default Ponto;
