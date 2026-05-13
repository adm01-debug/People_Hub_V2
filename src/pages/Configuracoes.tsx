import { useEffect, useState, lazy, Suspense } from "react";
import { useSearchParams } from "react-router-dom";
import {
  User,
  Bell,
  Building,
  Eye,
  Shield,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppLayout } from "@/components/layout";
import { cn } from "@/lib/utils";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { Skeleton } from "@/components/ui/skeleton";

// Lazy loading audit components
const AuditLogTab = lazy(() => import("@/components/audit/AuditLogTab").then(m => ({ default: m.AuditLogTab })));
const SecurityAlertSettingsCard = lazy(() => import("@/components/audit/SecurityAlertSettingsCard").then(m => ({ default: m.SecurityAlertSettingsCard })));
const RateLimitHitsTab = lazy(() => import("@/components/audit/RateLimitHitsTab").then(m => ({ default: m.RateLimitHitsTab })));
const CronRunsTab = lazy(() => import("@/components/audit/CronRunsTab").then(m => ({ default: m.CronRunsTab })));
const CronJobsTab = lazy(() => import("@/components/audit/CronJobsTab").then(m => ({ default: m.CronJobsTab })));
const JobHistoryView = lazy(() => import("@/components/audit/JobHistoryView").then(m => ({ default: m.JobHistoryView })));
const CleanupDiagnosticsView = lazy(() => import("@/components/audit/CleanupDiagnosticsView").then(m => ({ default: m.CleanupDiagnosticsView })));
const SurveyDateDiagnosticsView = lazy(() => import("@/components/audit/SurveyDateDiagnosticsView").then(m => ({ default: m.SurveyDateDiagnosticsView })));

import { PinnedSearchesContent } from "./PinnedSearches";

const VALID_TABS = new Set(["profile", "notifications", "accessibility", "organization", "audit", "favoritos"]);

export default function Configuracoes() {
  const { highContrast, toggleHighContrast } = useTheme();
  const { user, profile, roles, refreshProfile } = useAuth();
  const isAdmin = roles.includes("admin");
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const initialTab = tabParam && VALID_TABS.has(tabParam) ? tabParam : "profile";
  const auditView = searchParams.get("view") ?? "runs";

  const [name, setName] = useState("");
  const [department, setDepartment] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.full_name ?? "");
      setDepartment(profile.department ?? "");
      setJobTitle(profile.job_title ?? "");
    }
  }, [profile]);

  const handleSaveProfile = async () => {
    if (!user) return;
    setSavingProfile(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: name,
          department,
          job_title: jobTitle,
        })
        .eq("id", user.id);

      if (error) throw error;
      await refreshProfile();
      toast.success("Perfil atualizado com sucesso!");
    } catch (error: any) {
      toast.error("Erro ao atualizar perfil: " + error.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleTabChange = (value: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", value);
    if (value !== "audit") {
      next.delete("runid");
      next.delete("view");
      next.delete("jobid");
      next.delete("minutes");
    }
    setSearchParams(next, { replace: true });
  };

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
          <p className="text-muted-foreground">Gerencie seu perfil, preferências e diagnóstico do sistema</p>
        </div>

        <Tabs value={initialTab} onValueChange={handleTabChange} className="space-y-6">
          <TabsList className="bg-muted/50 overflow-x-auto flex-nowrap w-full justify-start md:justify-center">
            <TabsTrigger value="profile">Perfil</TabsTrigger>
            <TabsTrigger value="favoritos">Favoritos</TabsTrigger>
            <TabsTrigger value="notifications">Notificações</TabsTrigger>
            <TabsTrigger value="accessibility">Acessibilidade</TabsTrigger>
            <TabsTrigger value="organization">Organização</TabsTrigger>
            {isAdmin && (
              <TabsTrigger value="audit">
                <Shield className="h-4 w-4 mr-1" />
                Auditoria
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="favoritos">
            <PinnedSearchesContent hideLayout />
          </TabsContent>

          <TabsContent value="profile">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Perfil do Usuário
                </CardTitle>
                <CardDescription>Atualize suas informações pessoais</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Nome Completo</label>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Seu nome"
                    />
                  </div>
                  <div className="space-y-2 opacity-70">
                    <label className="text-sm font-medium">Email (vinculado à conta)</label>
                    <Input value={user?.email ?? ""} disabled className="bg-muted cursor-not-allowed" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Cargo</label>
                    <Input
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="Ex: Desenvolvedor Senior"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Departamento</label>
                    <Input
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="Ex: Engenharia"
                    />
                  </div>
                </div>
                <div className="flex justify-end pt-2">
                  <Button
                    onClick={handleSaveProfile}
                    disabled={savingProfile || !name.trim()}
                    className="gradient-primary min-w-[140px]"
                  >
                    {savingProfile ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Salvando...
                      </>
                    ) : (
                      "Salvar Alterações"
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Notificações
                </CardTitle>
                <CardDescription>Configure suas preferências de notificação</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  { label: "Novas avaliações", desc: "Receber notificação quando houver novas avaliações" },
                  { label: "Feedbacks recebidos", desc: "Notificar quando receber um feedback" },
                  { label: "Lembretes de 1:1", desc: "Lembrar sobre reuniões agendadas" },
                  { label: "Prazos de PDI", desc: "Alertar sobre prazos próximos" },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/5 transition-all">
                    <div className="space-y-0.5">
                      <p className="font-medium text-sm">{item.label}</p>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="accessibility">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="h-5 w-5" />
                  Acessibilidade
                </CardTitle>
                <CardDescription>
                  Ajustes visuais para melhor legibilidade e conforto.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start justify-between gap-4 p-4 rounded-lg border bg-card hover:bg-muted/5 transition-all">
                  <div className="space-y-1">
                    <p className="font-medium text-sm">Modo de alto contraste</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Aplica cores com contraste AAA (7:1) em todos os textos para melhor
                      legibilidade. Pode ser combinado com o tema claro ou escuro. Atalho:{" "}
                      <kbd className="px-1.5 py-0.5 rounded border bg-muted text-[10px] font-mono">Alt+Shift+H</kbd>.
                    </p>
                    <div className="flex items-center gap-1.5 pt-2">
                      <div className={cn(
                        "h-2 w-2 rounded-full",
                        highContrast ? "bg-success" : "bg-muted-foreground/30"
                      )} />
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        {highContrast ? "Ativado" : "Desativado"}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={highContrast}
                    onCheckedChange={toggleHighContrast}
                    aria-label="Alternar modo de alto contraste"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="organization">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building className="h-5 w-5" />
                  Organização
                </CardTitle>
                <CardDescription>Configurações globais da organização (apenas administradores)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Nome da Empresa</label>
                  <Input defaultValue="Empresa LTDA" disabled={!isAdmin} className={!isAdmin ? "bg-muted cursor-not-allowed" : ""} />
                </div>
                {isAdmin && (
                  <div className="flex justify-end">
                    <Button className="gradient-primary" onClick={() => toast.info("Configuração de organização em breve!")}>Salvar Organização</Button>
                  </div>
                )}
                {!isAdmin && (
                  <p className="text-xs text-muted-foreground italic">Somente administradores podem alterar os dados da organização.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {isAdmin && (
            <TabsContent value="audit" className="space-y-6">
              <Suspense fallback={<Skeleton className="h-96 w-full" />}>
                {auditView === "job-history" ? (
                  <JobHistoryView />
                ) : auditView === "cleanup-diagnostics" ? (
                  <CleanupDiagnosticsView />
                ) : auditView === "survey-dates" ? (
                  <SurveyDateDiagnosticsView />
                ) : (
                  <>
                    <SecurityAlertSettingsCard />
                    <Card className="shadow-card">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Shield className="h-5 w-5" />
                          Diagnósticos
                        </CardTitle>
                        <CardDescription>Inspeções de integridade de dados.</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <Button
                          variant="outline"
                          onClick={() => {
                            const next = new URLSearchParams(searchParams);
                            next.set("tab", "audit");
                            next.set("view", "survey-dates");
                            setSearchParams(next, { replace: true });
                          }}
                        >
                          Datas de Pesquisas de Clima
                        </Button>
                      </CardContent>
                    </Card>
                    <AuditLogTab />
                    <RateLimitHitsTab />
                    <CronJobsTab />
                    <CronRunsTab />
                  </>
                )}
              </Suspense>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </AppLayout>
  );
}
