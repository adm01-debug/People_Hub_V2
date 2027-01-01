import { Suspense, lazy, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Routes, Route } from "react-router-dom";
import { AppRouter } from "@/components/router/AppRouter";
import { MotionConfig } from "framer-motion";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "@/hooks/useTheme";
import { I18nProvider } from "@/hooks/useI18n";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppRole } from "@/hooks/useAuth";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import { PageLoader } from "@/components/layout/PageLoader";

// Lazy loading heavy routes
const Auth = lazy(() => import("./pages/Auth"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Dashboard = lazy(() => import("./pages/Dashboard").then(m => ({ default: m.Dashboard })));
const Avaliacao = lazy(() => import("./pages/Avaliacao"));
const Sucessao = lazy(() => import("./pages/Sucessao"));
const PeopleAnalytics = lazy(() => import("./pages/PeopleAnalytics"));
const Reconhecimento = lazy(() => import("./pages/Reconhecimento"));
const Metas = lazy(() => import("./pages/Metas").then(m => ({ default: m.Metas })));
const PDI = lazy(() => import("./pages/PDI").then(m => ({ default: m.PDI })));
const PDIEmployee = lazy(() => import("./pages/PDIEmployee"));
const OneOnOne = lazy(() => import("./pages/OneOnOne").then(m => ({ default: m.OneOnOne })));
const Feedback = lazy(() => import("./pages/Feedback").then(m => ({ default: m.Feedback })));
const Clima = lazy(() => import("./pages/Clima").then(m => ({ default: m.Clima })));
const Treinamentos = lazy(() => import("./pages/Treinamentos").then(m => ({ default: m.Treinamentos })));
const TreinamentosVisaoGeral = lazy(() => import("./pages/TreinamentosVisaoGeral"));
const Configuracoes = lazy(() => import("./pages/Configuracoes").then(m => ({ default: m.Configuracoes })));
const Notificacoes = lazy(() => import("./pages/Notificacoes"));
const NotificacoesHistorico = lazy(() => import("./pages/NotificacoesHistorico"));
const PinnedSearches = lazy(() => import("./pages/PinnedSearches"));
const Agenda = lazy(() => import("./pages/Agenda"));
const RelatorioDesenvolvimento = lazy(() => import("./pages/RelatorioDesenvolvimento"));
const Status = lazy(() => import("./pages/Status").then(m => ({ default: m.Status })));
const PlanoCarreira = lazy(() => import("./pages/PlanoCarreira").then(m => ({ default: m.PlanoCarreira })));
const AjudaRealtime = lazy(() => import("./pages/AjudaRealtime"));
const DemoFeedbackAnnounce = lazy(() => import("./pages/DemoFeedbackAnnounce"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Ponto = lazy(() => import("./pages/Ponto"));
const Organizacao = lazy(() => import("./pages/Organizacao"));
const AusenciasWorkflow = lazy(() => import("./pages/AusenciasWorkflow"));
const Atestados = lazy(() => import("./pages/Atestados"));
const MeuPerfil = lazy(() => import("./pages/MeuPerfil"));
const AdminIntegracoes = lazy(() => import("./pages/AdminIntegracoes"));
const AdminFeatureFlags = lazy(() => import("./pages/AdminFeatureFlags"));
const ReportRunner = lazy(() => import("./pages/ReportRunner"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 5, // 5 minutes
    },
  },
});

// Custom PageLoader is now in its own component for better reusability and design.

const Protected = ({ children, role }: { children: React.ReactNode; role?: AppRole }) => (
  <ProtectedRoute requiredRole={role}>
    <ErrorBoundary>{children}</ErrorBoundary>
  </ProtectedRoute>
);

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <AppRouter>
          <AuthProvider>
            <TooltipProvider delayDuration={200} skipDelayDuration={300}>
              <I18nProvider>
              <LiveAnnouncer>
                <Toaster />
                <Sonner />
                <Suspense fallback={<PageLoader />}>
                  <ScrollToTop />
                  <Routes>
                    <Route path="/auth" element={<Auth />} />
                    <Route path="/reset-password" element={<ResetPassword />} />
                    <Route path="/" element={<Protected><Dashboard /></Protected>} />
                    <Route path="/meu-perfil" element={<Protected><MeuPerfil /></Protected>} />
                    <Route path="/ausencias" element={<Protected><AusenciasWorkflow /></Protected>} />
                    <Route path="/atestados" element={<Protected><Atestados /></Protected>} />
                    <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
                    <Route path="/avaliacao/*" element={<Protected><Avaliacao /></Protected>} />
                    <Route path="/sucessao" element={<Protected><Sucessao /></Protected>} />
                    <Route path="/analytics" element={<Protected><PeopleAnalytics /></Protected>} />
                    <Route path="/reconhecimento" element={<Protected><Reconhecimento /></Protected>} />
                    <Route path="/metas/*" element={<Protected><Metas /></Protected>} />
                    <Route path="/pdi" element={<Protected><PDI /></Protected>} />
                    <Route path="/pdi/employee/:employeeId" element={<Protected><PDIEmployee /></Protected>} />
                    <Route path="/one-on-one/*" element={<Protected><OneOnOne /></Protected>} />
                    <Route path="/feedback/*" element={<Protected><Feedback /></Protected>} />
                    <Route path="/clima/*" element={<Protected><Clima /></Protected>} />
                    <Route path="/treinamentos/visao-geral" element={<Protected><TreinamentosVisaoGeral /></Protected>} />
                    <Route path="/treinamentos/*" element={<Protected><Treinamentos /></Protected>} />
                    <Route path="/agenda" element={<Protected><Agenda /></Protected>} />
                    <Route path="/relatorios/desenvolvimento" element={<Protected><RelatorioDesenvolvimento /></Protected>} />
                    <Route path="/configuracoes/*" element={<Protected><Configuracoes /></Protected>} />
                    <Route path="/notificacoes" element={<Protected><Notificacoes /></Protected>} />
                    <Route path="/notificacoes/historico" element={<Protected><NotificacoesHistorico /></Protected>} />
                    <Route path="/configuracoes/favoritos" element={<Protected><PinnedSearches /></Protected>} />
                     <Route path="/status" element={<Protected role="admin"><Status /></Protected>} />
                    <Route path="/plano-carreira" element={<Protected><PlanoCarreira /></Protected>} />
                    <Route path="/realtime-status" element={<Protected role="admin"><Status /></Protected>} />
                    <Route path="/ajuda/realtime" element={<Protected><AjudaRealtime /></Protected>} />
                    {import.meta.env.DEV && (
                      <Route path="/demo/feedback-announce" element={<Protected><DemoFeedbackAnnounce /></Protected>} />
                    )}
                    <Route path="/ponto" element={<Protected><Ponto /></Protected>} />
                   <Route path="/configuracoes/organizacao" element={<Protected><Organizacao /></Protected>} />
                   <Route path="/admin/integracoes" element={<Protected role="admin"><AdminIntegracoes /></Protected>} />
                   <Route path="/admin/feature-flags" element={<Protected role="admin"><AdminFeatureFlags /></Protected>} />
                   <Route path="/admin/relatorios/:code" element={<Protected role="admin"><ReportRunner /></Protected>} />
                   <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </LiveAnnouncer>
              </I18nProvider>
            </TooltipProvider>
          </AuthProvider>
        </AppRouter>
      </MotionConfig>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
