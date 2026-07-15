import { AppLayout } from "@/components/layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useVisaoGeralData } from "./treinamentos-visao-geral/useVisaoGeralData";
import { useFireAlerts } from "./treinamentos-visao-geral/useFireAlerts";
import { VisaoGeralHeader } from "./treinamentos-visao-geral/VisaoGeralHeader";
import { SummaryGrid } from "./treinamentos-visao-geral/SummaryGrid";
import { PersonalTab } from "./treinamentos-visao-geral/PersonalTab";
import { OrgTab } from "./treinamentos-visao-geral/OrgTab";

/**
 * `/treinamentos/visao-geral` — orquestrador enxuto.
 * UI foi extraída para `./treinamentos-visao-geral/*`.
 */
export default function TreinamentosVisaoGeral() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const isManager = hasRole("gestor");
  const data = useVisaoGeralData();
  const { firing, run } = useFireAlerts();

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <VisaoGeralHeader isAdmin={isAdmin} firing={firing} onFire={run} />

        <SummaryGrid
          totalCourses={data.stats.totalCourses}
          myInProgress={data.myInProgress}
          myAlertsCount={data.myAlerts.length}
          totalOrgAlerts={data.totalOrgAlerts}
        />

        <Tabs defaultValue="personal">
          <TabsList>
            <TabsTrigger value="personal">Meu Aprendizado</TabsTrigger>
            {(isAdmin || isManager) && (
              <TabsTrigger value="org">Visão de Gestão</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="personal">
            <PersonalTab loading={data.loading} myItems={data.myItems} myAlerts={data.myAlerts} />
          </TabsContent>

          {(isAdmin || isManager) && (
            <TabsContent value="org">
              <OrgTab
                loading={data.loading}
                orgAlerts={data.orgAlerts}
                totalActiveEnrollments={data.totalActiveEnrollments}
                activeEnrollmentsByCourse={data.activeEnrollmentsByCourse}
                lowEngagement={data.lowEngagement}
              />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </AppLayout>
  );
}
