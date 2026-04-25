import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Routes, Route } from "react-router-dom";
import { AppRouter } from "@/components/router/AppRouter";
import { MotionConfig } from "framer-motion";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "@/hooks/useTheme";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import Avaliacao from "./pages/Avaliacao";
import Metas from "./pages/Metas";
import PDI from "./pages/PDI";
import PDIEmployee from "./pages/PDIEmployee";
import OneOnOne from "./pages/OneOnOne";
import Feedback from "./pages/Feedback";
import Clima from "./pages/Clima";
import Treinamentos from "./pages/Treinamentos";
import TreinamentosVisaoGeral from "./pages/TreinamentosVisaoGeral";
import Configuracoes from "./pages/Configuracoes";
import Notificacoes from "./pages/Notificacoes";
import NotificacoesHistorico from "./pages/NotificacoesHistorico";
import PinnedSearches from "./pages/PinnedSearches";
import Agenda from "./pages/Agenda";
import RelatorioDesenvolvimento from "./pages/RelatorioDesenvolvimento";
import Status from "./pages/Status";
import AjudaRealtime from "./pages/AjudaRealtime";
import DemoFeedbackAnnounce from "./pages/DemoFeedbackAnnounce";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const Protected = ({ children }: { children: React.ReactNode }) => (
  <ProtectedRoute>
    <ErrorBoundary>{children}</ErrorBoundary>
  </ProtectedRoute>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <AppRouter>
          <AuthProvider>
            <TooltipProvider delayDuration={200} skipDelayDuration={300}>
              <LiveAnnouncer>
              <Toaster />
              <Sonner />
              <Routes>
                <Route path="/auth" element={<Auth />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/" element={<Protected><Dashboard /></Protected>} />
                <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
                <Route path="/avaliacao/*" element={<Protected><Avaliacao /></Protected>} />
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
                <Route path="/status" element={<Protected><Status /></Protected>} />
                <Route path="/realtime-status" element={<Protected><Status /></Protected>} />
                <Route path="/ajuda/realtime" element={<Protected><AjudaRealtime /></Protected>} />
                <Route path="/demo/feedback-announce" element={<Protected><DemoFeedbackAnnounce /></Protected>} />
                <Route path="*" element={<NotFound />} />
              </Routes>
              </LiveAnnouncer>
            </TooltipProvider>
          </AuthProvider>
        </AppRouter>
      </MotionConfig>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
