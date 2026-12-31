import { lazy, Suspense } from "react";
import { useSearchParams } from "react-router-dom";
import { Shield } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppLayout } from "@/components/layout";
import { useAuth } from "@/hooks/useAuth";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

// Feature Tabs
import { ProfileTab } from "@/components/configuracoes/ProfileTab";
import { FavoritesTab } from "@/components/configuracoes/FavoritesTab";
import { NotificationsTab } from "@/components/configuracoes/NotificationsTab";
import { AccessibilityTab } from "@/components/configuracoes/AccessibilityTab";
import { OrganizationTab } from "@/components/configuracoes/OrganizationTab";
import { SecurityTab } from "@/components/configuracoes/SecurityTab";
import { DataPrivacyTab } from "@/components/configuracoes/DataPrivacyTab";


// Audit Tabs (Lazy)
const AuditLogTab = lazy(() => import("@/components/audit/AuditLogTab").then(m => ({ default: m.AuditLogTab })));
const SecurityAlertSettingsCard = lazy(() => import("@/components/audit/SecurityAlertSettingsCard").then(m => ({ default: m.SecurityAlertSettingsCard })));
const RateLimitHitsTab = lazy(() => import("@/components/audit/RateLimitHitsTab").then(m => ({ default: m.RateLimitHitsTab })));
const CronRunsTab = lazy(() => import("@/components/audit/CronRunsTab").then(m => ({ default: m.CronRunsTab })));
const CronJobsTab = lazy(() => import("@/components/audit/CronJobsTab").then(m => ({ default: m.CronJobsTab })));
const JobHistoryView = lazy(() => import("@/components/audit/JobHistoryView").then(m => ({ default: m.JobHistoryView })));
const CleanupDiagnosticsView = lazy(() => import("@/components/audit/CleanupDiagnosticsView").then(m => ({ default: m.CleanupDiagnosticsView })));
const SurveyDateDiagnosticsView = lazy(() => import("@/components/audit/SurveyDateDiagnosticsView").then(m => ({ default: m.SurveyDateDiagnosticsView })));

const VALID_TABS = new Set(["profile", "notifications", "accessibility", "organization", "audit", "favoritos", "security", "privacy"]);

export function Configuracoes() {
  const { roles } = useAuth();
  const isAdmin = roles.includes("admin");
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const initialTab = tabParam && VALID_TABS.has(tabParam) ? tabParam : "profile";
  const auditView = searchParams.get("view") ?? "runs";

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
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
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
            <TabsTrigger value="security">Segurança</TabsTrigger>
            <TabsTrigger value="privacy">Privacidade</TabsTrigger>

            {isAdmin && (
              <TabsTrigger value="audit">
                <Shield className="h-4 w-4 mr-1" />
                Auditoria
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="favoritos">
            <FavoritesTab />
          </TabsContent>

          <TabsContent value="profile">
            <ProfileTab />
          </TabsContent>

          <TabsContent value="notifications">
            <NotificationsTab />
          </TabsContent>

          <TabsContent value="accessibility">
            <AccessibilityTab />
          </TabsContent>

          <TabsContent value="organization">
            <OrganizationTab />
          </TabsContent>

          <TabsContent value="security">
            <SecurityTab />
          </TabsContent>

          <TabsContent value="privacy">
            <DataPrivacyTab />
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
