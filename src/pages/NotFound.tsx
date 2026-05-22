import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { MoveLeft, FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    // Log minimalista em produção
    if (import.meta.env.DEV) {
      console.error("404 Error: User attempted to access non-existent route:", location.pathname);
    }
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 bg-background text-center animate-in fade-in duration-500">
      <div className="relative mb-8">
        <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full scale-150 animate-pulse" />
        <div className="relative bg-card border shadow-2xl p-6 rounded-3xl">
          <FileQuestion className="h-20 w-20 text-primary" />
        </div>
      </div>
      
      <h1 className="text-6xl font-black tracking-tighter text-foreground mb-2">404</h1>
      <h2 className="text-2xl font-bold text-foreground mb-4">Página não encontrada</h2>
      <p className="max-w-md text-muted-foreground mb-8">
        O link que você seguiu pode estar quebrado ou a página foi movida.
        Estamos sempre evoluindo o <span className="font-bold text-primary">RH360</span>!
      </p>

      <Button asChild size="lg" className="gradient-primary shadow-glow h-12 px-8 rounded-xl group">
        <Link to="/">
          <MoveLeft className="h-5 w-5 mr-2 group-hover:-translate-x-1 transition-transform" />
          Voltar para o Dashboard
        </Link>
      </Button>
      
      <p className="mt-12 text-xs text-muted-foreground uppercase tracking-widest font-bold opacity-50">
        RH360 Enterprise · v2.7
      </p>
    </div>
  );
};

export default NotFound;
