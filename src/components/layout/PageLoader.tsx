import { Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export function PageLoader() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background/80 backdrop-blur-md">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ 
          duration: 0.5,
          repeat: Infinity,
          repeatType: "reverse"
        }}
        className="relative flex items-center justify-center mb-6"
      >
        <div className="absolute w-20 h-20 rounded-2xl bg-primary/20 animate-pulse" />
        <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center shadow-glow">
          <span className="text-2xl font-bold text-primary-foreground">R</span>
        </div>
      </motion.div>
      
      <div className="flex flex-col items-center gap-2">
        <h2 className="text-xl font-bold tracking-tight text-foreground">RH360</h2>
        <div className="flex items-center gap-2 text-muted-foreground text-sm">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Carregando ambiente...</span>
        </div>
      </div>
      
      {/* Subtle background text */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 opacity-10 pointer-events-none select-none text-[10vw] font-black uppercase">
        RH360
      </div>
    </div>
  );
}
