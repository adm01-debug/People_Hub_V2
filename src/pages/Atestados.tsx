import { AppLayout } from "@/components/layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { MyCertificatesTab } from "./atestados/MyCertificatesTab";
import { ReviewQueue } from "./atestados/ReviewQueue";

export default function Atestados() {
  const { roles } = useAuth();
  const canReview = roles.includes("admin") || roles.includes("gestor");

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold">Atestados</h1>
          <p className="text-muted-foreground">
            Envie o atestado pelo celular e acompanhe o aval do DP. O documento fica guardado em
            local privado.
          </p>
        </div>

        <Tabs defaultValue="meus" className="w-full">
          <TabsList>
            <TabsTrigger value="meus">Meus atestados</TabsTrigger>
            {canReview && <TabsTrigger value="fila">Fila do DP</TabsTrigger>}
          </TabsList>
          <TabsContent value="meus" className="mt-4">
            <MyCertificatesTab />
          </TabsContent>
          {canReview && (
            <TabsContent value="fila" className="mt-4">
              <ReviewQueue />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </AppLayout>
  );
}
