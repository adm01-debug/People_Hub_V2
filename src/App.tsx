import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import Avaliacao from "./pages/Avaliacao";
import Metas from "./pages/Metas";
import PDI from "./pages/PDI";
import OneOnOne from "./pages/OneOnOne";
import Feedback from "./pages/Feedback";
import Clima from "./pages/Clima";
import Treinamentos from "./pages/Treinamentos";
import Configuracoes from "./pages/Configuracoes";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/avaliacao/*" element={<Avaliacao />} />
          <Route path="/metas/*" element={<Metas />} />
          <Route path="/pdi/*" element={<PDI />} />
          <Route path="/one-on-one/*" element={<OneOnOne />} />
          <Route path="/feedback/*" element={<Feedback />} />
          <Route path="/clima/*" element={<Clima />} />
          <Route path="/treinamentos/*" element={<Treinamentos />} />
          <Route path="/configuracoes/*" element={<Configuracoes />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
