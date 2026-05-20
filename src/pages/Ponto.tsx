import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Clock, 
  MapPin, 
  Camera, 
  History, 
  Settings as SettingsIcon, 
  CheckCircle2, 
  AlertCircle,
  Timer,
  Coffee,
  LogOut,
  LogIn,
  Calendar,
  ChevronRight,
  UserCheck
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

const Ponto = () => {
  const { profile } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [lastEntry, setLastEntry] = useState<{ type: string; time: string } | null>(null);
  const [status, setStatus] = useState<"outside" | "working" | "break">("outside");

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleAction = (type: "check_in" | "break_start" | "break_end" | "check_out") => {
    const now = new Date();
    setLastEntry({
      type: type === "check_in" ? "Entrada" : type === "break_start" ? "Início Intervalo" : type === "break_end" ? "Fim Intervalo" : "Saída",
      time: format(now, "HH:mm:ss")
    });
    
    if (type === "check_in" || type === "break_end") setStatus("working");
    else if (type === "break_start") setStatus("break");
    else setStatus("outside");

    if ('vibrate' in navigator) navigator.vibrate([50, 30, 50]);
  };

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
                          size="xl" 
                          className="col-span-2 h-24 text-xl font-bold rounded-2xl shadow-lg shadow-primary/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
                          onClick={() => handleAction("check_in")}
                        >
                          <LogIn className="w-6 h-6 mr-3" /> Registrar Entrada
                        </Button>
                      ) : status === "working" ? (
                        <>
                          <Button 
                            variant="secondary" 
                            size="xl" 
                            className="h-24 text-lg font-bold rounded-2xl border-2 border-primary/10 hover:bg-primary/5 transition-all"
                            onClick={() => handleAction("break_start")}
                          >
                            <Coffee className="w-6 h-6 mr-3" /> Pausa
                          </Button>
                          <Button 
                            variant="destructive" 
                            size="xl" 
                            className="h-24 text-lg font-bold rounded-2xl shadow-lg shadow-destructive/20 transition-all hover:scale-[1.02]"
                            onClick={() => handleAction("check_out")}
                          >
                            <LogOut className="w-6 h-6 mr-3" /> Finalizar
                          </Button>
                        </>
                      ) : (
                        <Button 
                          size="xl" 
                          className="col-span-2 h-24 text-xl font-bold rounded-2xl shadow-lg shadow-primary/25 transition-all"
                          onClick={() => handleAction("break_end")}
                        >
                          <Timer className="w-6 h-6 mr-3" /> Retornar ao Trabalho
                        </Button>
                      )}
                    </div>

                    <div className="w-full bg-muted/40 rounded-xl p-4 border border-border/50 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-background flex items-center justify-center border shadow-sm">
                          <MapPin className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-xs font-bold uppercase text-muted-foreground">Localização</p>
                          <p className="text-sm font-medium">Sede Administrativa - São Paulo, SP</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20 gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Em Perímetro
                      </Badge>
                    </div>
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
                        <p className="text-3xl font-bold">06h 45m</p>
                        <p className="text-xs text-muted-foreground">Trabalhado até agora</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-semibold text-muted-foreground">01h 15m</p>
                        <p className="text-xs text-muted-foreground">Restante</p>
                      </div>
                    </div>
                    <div className="w-full h-3 bg-background rounded-full overflow-hidden border">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: "85%" }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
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
                      {[
                        { type: "Entrada", time: "08:02", date: "Hoje", icon: LogIn, color: "text-green-500" },
                        { type: "Início Intervalo", time: "12:05", date: "Hoje", icon: Coffee, color: "text-orange-500" },
                        { type: "Fim Intervalo", time: "13:02", date: "Hoje", icon: Timer, color: "text-blue-500" },
                      ].map((log, idx) => (
                        <div key={idx} className="flex items-center gap-4 px-6 py-4 hover:bg-muted/50 transition-colors border-b last:border-0">
                          <div className={cn("p-2 rounded-lg bg-background border shadow-sm", log.color)}>
                            <log.icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-bold">{log.type}</p>
                            <p className="text-xs text-muted-foreground">{log.date}</p>
                          </div>
                          <p className="text-sm font-mono font-bold">{log.time}</p>
                        </div>
                      ))}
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
             <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle>Histórico Detalhado</CardTitle>
                      <CardDescription>Acompanhe seus registros nos últimos 30 dias</CardDescription>
                    </div>
                    <Button variant="outline" className="gap-2">
                      <Calendar className="w-4 h-4" /> Selecionar Mês
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                   <div className="rounded-xl border overflow-hidden">
                      <table className="w-full text-sm">
                        <thead className="bg-muted/50 border-b">
                          <tr>
                            <th className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs">Data</th>
                            <th className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs">Entrada</th>
                            <th className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs">Intervalo</th>
                            <th className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs">Retorno</th>
                            <th className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs">Saída</th>
                            <th className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs">Total</th>
                            <th className="px-4 py-3 text-right font-bold uppercase tracking-wider text-xs">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {[...Array(5)].map((_, i) => (
                            <tr key={i} className="hover:bg-muted/30 transition-colors">
                              <td className="px-4 py-4 font-medium">2{i}/05/2026</td>
                              <td className="px-4 py-4 font-mono text-muted-foreground">08:00</td>
                              <td className="px-4 py-4 font-mono text-muted-foreground">12:00</td>
                              <td className="px-4 py-4 font-mono text-muted-foreground">13:00</td>
                              <td className="px-4 py-4 font-mono text-muted-foreground">17:00</td>
                              <td className="px-4 py-4">
                                <Badge variant="secondary" className="font-mono">08:00h</Badge>
                              </td>
                              <td className="px-4 py-4 text-right">
                                <Button variant="ghost" size="sm">Detalhes</Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                   </div>
                </CardContent>
             </Card>
          </TabsContent>

          <TabsContent value="adjustments">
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
                     <Button className="w-full">Nova Solicitação</Button>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Ajustes Pendentes</CardTitle>
                    <CardDescription>Status das suas solicitações</CardDescription>
                  </CardHeader>
                  <CardContent>
                     <div className="flex flex-col items-center justify-center py-8 text-center">
                        <CheckCircle2 className="w-12 h-12 text-muted-foreground/30 mb-2" />
                        <p className="text-sm font-medium text-muted-foreground">Nenhuma solicitação pendente.</p>
                     </div>
                  </CardContent>
                </Card>
             </div>
          </TabsContent>

          <TabsContent value="settings">
             <Card>
                <CardHeader>
                  <CardTitle>Configurações de Jornada</CardTitle>
                  <CardDescription>Gerencie suas preferências e visualização</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                   <div className="flex items-center justify-between p-4 border rounded-xl">
                      <div className="space-y-1">
                        <p className="font-bold">Notificações Push</p>
                        <p className="text-xs text-muted-foreground">Lembretes de entrada e saída</p>
                      </div>
                      <Badge>Ativado</Badge>
                   </div>
                   <div className="flex items-center justify-between p-4 border rounded-xl">
                      <div className="space-y-1">
                        <p className="font-bold">Foto Obrigatória</p>
                        <p className="text-xs text-muted-foreground">Exigir selfie no registro de ponto</p>
                      </div>
                      <Badge variant="outline">Desativado</Badge>
                   </div>
                </CardContent>
             </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
};

export default Ponto;
