import { AppLayout } from "@/components/layout/AppLayout";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { usePonto } from "@/hooks/ponto/usePonto";
import { useTimeAdjustments } from "@/hooks/ponto/useTimeAdjustments";
import { useAuth } from "@/hooks/useAuth";
import { useGeolocation } from "@/hooks/useGeolocation";
import { usePerimeterConfig } from "@/hooks/ponto/usePerimeterConfig";
import { todaysWorkedMinutes } from "@/lib/ponto/workedMinutes";
import { PontoHeader } from "./ponto/PontoHeader";
import { PontoTabsBar } from "./ponto/PontoTabsBar";
import { RegisterTab } from "./ponto/RegisterTab";
import { HistoryTab } from "./ponto/HistoryTab";
import { AdjustmentsTab } from "./ponto/AdjustmentsTab";
import { ManagerTab } from "./ponto/ManagerTab";
import { SettingsTab } from "./ponto/SettingsTab";
import { useCurrentTime } from "./ponto/useCurrentTime";
import { useGuardedPontoAction } from "./ponto/useGuardedPontoAction";

const Ponto = () => {
  const currentTime = useCurrentTime();
  const {
    status,
    lastEntry,
    handleAction,
    entries,
    loading: loadingEntries,
    loadError,
    refresh: refreshEntries,
  } = usePonto();
  const geo = useGeolocation(true);
  const { adjustments, isLoading: loadingAdjustments } = useTimeAdjustments();
  const { user, hasRole } = useAuth();
  const canReview = hasRole("admin") || hasRole("gestor");
  const { config: perimeterConfig } = usePerimeterConfig(user?.id);

  const { guardedHandleAction } = useGuardedPontoAction({
    perimeterConfig,
    geo,
    handleAction,
  });

  const workedMin = todaysWorkedMinutes(entries, currentTime);

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-8 pb-20">
        <PontoHeader currentTime={currentTime} />

        <Tabs defaultValue="register" className="w-full">
          <PontoTabsBar canReview={canReview} geoStatus={geo.status} />

          <TabsContent value="register" className="mt-0 outline-none">
            <RegisterTab
              status={status}
              geo={geo}
              onAction={guardedHandleAction}
              workedMin={workedMin}
              entries={entries}
              loadingEntries={loadingEntries}
              lastEntry={lastEntry}
            />
          </TabsContent>

          <TabsContent value="history">
            <HistoryTab
              entries={entries}
              loadingEntries={loadingEntries}
              adjustments={adjustments}
              loadError={loadError}
              onRetry={refreshEntries}
            />
          </TabsContent>

          <TabsContent value="adjustments">
            <AdjustmentsTab
              adjustments={adjustments}
              loadingAdjustments={loadingAdjustments}
            />
          </TabsContent>

          {canReview && (
            <TabsContent value="manager">
              <ManagerTab />
            </TabsContent>
          )}

          <TabsContent value="settings">
            <SettingsTab />
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
};

export default Ponto;
